// UC02 Gérer les universités · UC03 Paramétrer l'université · UC04 Gérer les comptes du personnel
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db, mentions, parcours, universites, utilisateurs, concours } from "../../db/index.js";
import { envoyerSansAttendre, gabarit } from "../../lib/brevo.js";
import { unlink } from "node:fs/promises";
import { Conflit, estDoublon, Introuvable, RegleMetier } from "../../lib/erreurs.js";
import { enregistrerImagePublique, supprimerImagePublique } from "../../lib/images.js";
import { secretAleatoire } from "../../lib/securite.js";
import { hacher, profilPublic } from "../auth/auth.service.js";
import { env } from "../../config/env.js";

// ---------- UC02 (SUPER_ADMIN) ----------
export async function listerUniversites() {
  return db
    .select({
      id: universites.id, nom: universites.nom, sigle: universites.sigle, slug: universites.slug,
      type: universites.type, statut: universites.statut, creeLe: universites.creeLe,
      nbUtilisateurs: sql<number>`(select count(*)::int from utilisateur u where u.universite_id = "universite"."universite_id")`,
    })
    .from(universites)
    .orderBy(asc(universites.nom));
}

export type NouvelleUniversite = {
  nom: string; sigle: string; slug: string; type: "PUBLIQUE" | "PRIVEE"; emailContact?: string;
  admin: { nom: string; prenom: string; email: string };
};

export async function creerUniversite(d: NouvelleUniversite) {
  const motDePasse = secretAleatoire(9);
  try {
    const res = await db.transaction(async (tx) => {
      const [u] = await tx.insert(universites).values({
        nom: d.nom, sigle: d.sigle.toUpperCase(), slug: d.slug.toLowerCase(), type: d.type, emailContact: d.emailContact,
      }).returning();
      await tx.insert(utilisateurs).values({
        universiteId: u.id, nom: d.admin.nom, prenom: d.admin.prenom, email: d.admin.email.toLowerCase(),
        motDePasseHash: await hacher(motDePasse), role: "ADMIN_UNIV",
      });
      return u;
    });
    envoyerSansAttendre({
      to: d.admin.email, objet: `Votre espace ${res.sigle} sur UniMada`,
      html: gabarit("Bienvenue sur UniMada", `<p>Votre université <b>${res.nom}</b> est créée.</p>
        <p>Connexion : <a href="${env.FRONT_URL}/connexion">${env.FRONT_URL}/connexion</a><br>
        Email : ${d.admin.email}<br>Mot de passe provisoire : <b>${motDePasse}</b></p>`),
    });
    return { universite: res, motDePasseProvisoire: motDePasse };
  } catch (err) {
    if (estDoublon(err)) throw Conflit("Ce slug ou cet email est déjà utilisé");
    throw err;
  }
}

export async function changerStatutUniversite(id: string, statut: "ACTIVE" | "SUSPENDUE") {
  const [u] = await db.update(universites).set({ statut }).where(eq(universites.id, id)).returning();
  if (!u) throw Introuvable("Université introuvable");
  return u;
}

// ---------- UC03 (ADMIN_UNIV) ----------
export async function structure(universiteId: string) {
  const univ = await db.query.universites.findFirst({ where: eq(universites.id, universiteId) });
  const ms = await db.select().from(mentions).where(eq(mentions.universiteId, universiteId)).orderBy(asc(mentions.code));
  const ps = ms.length
    ? await db.select().from(parcours).where(inArray(parcours.mentionId, ms.map((m) => m.id))).orderBy(asc(parcours.code))
    : [];
  return { universite: univ, mentions: ms.map((m) => ({ ...m, parcours: ps.filter((p) => p.mentionId === m.id) })) };
}

export async function modifierUniversite(universiteId: string, d: Partial<typeof universites.$inferInsert>) {
  const { nom, presentation, emailContact, telephoneContact, logoUrl, historique, anneeFondation, adresse, siteWeb } = d;
  const [u] = await db.update(universites)
    .set({ nom, presentation, emailContact, telephoneContact, logoUrl, historique, anneeFondation, adresse, siteWeb })
    .where(eq(universites.id, universiteId)).returning();
  return u;
}

export async function creerMention(universiteId: string, d: { code: string; nom: string; description?: string }) {
  try {
    const [m] = await db.insert(mentions).values({ universiteId, code: d.code.toUpperCase(), nom: d.nom, description: d.description ?? "" }).returning();
    return m;
  } catch (err) {
    if (estDoublon(err)) throw Conflit("Ce code de mention existe déjà"); // RG04
    throw err;
  }
}

export type InfosParcours = { description?: string; debouches?: string; conditionsAdmission?: string };
export async function creerParcours(universiteId: string, d: { mentionId: string; code: string; nom: string } & InfosParcours) {
  const m = await db.query.mentions.findFirst({ where: and(eq(mentions.id, d.mentionId), eq(mentions.universiteId, universiteId)) });
  if (!m) throw Introuvable("Mention introuvable");
  try {
    const [p] = await db.insert(parcours).values({ mentionId: m.id, code: d.code.toUpperCase(), nom: d.nom,
      description: d.description ?? "", debouches: d.debouches ?? "", conditionsAdmission: d.conditionsAdmission ?? "" }).returning();
    return p;
  } catch (err) {
    if (estDoublon(err)) throw Conflit("Ce code de parcours existe déjà dans la mention"); // RG04
    throw err;
  }
}

export async function modifierMention(universiteId: string, id: string, d: { nom?: string; description?: string }) {
  const [m] = await db.update(mentions).set(d).where(and(eq(mentions.id, id), eq(mentions.universiteId, universiteId))).returning();
  if (!m) throw Introuvable("Mention introuvable");
  return m;
}

export async function modifierParcours(universiteId: string, id: string, d: { nom?: string } & InfosParcours) {
  const p = await parcoursDeLUniversite(universiteId, id);
  const [m] = await db.update(parcours).set(d).where(eq(parcours.id, p.id)).returning();
  return m;
}

export async function supprimerParcours(universiteId: string, id: string) {
  const p = await parcoursDeLUniversite(universiteId, id);
  const [utilise] = await db.select({ n: sql<number>`count(*)::int` }).from(concours).where(eq(concours.parcoursId, p.id));
  if (utilise.n > 0) throw RegleMetier("Ce parcours est utilisé par un concours : suppression impossible");
  await db.delete(parcours).where(eq(parcours.id, p.id));
  await supprimerImagePublique(p.imageUrl);
}

// Photo d'un parcours (vitrine) : WebP redimensionné ; l'ancienne photo est supprimée.
// La mise à jour filtre AUSSI par université (niveau 1) : le parcours doit appartenir à une mention de l'université.
const duParcoursDeLUniversite = (universiteId: string, id: string) => and(eq(parcours.id, id),
  inArray(parcours.mentionId, db.select({ id: mentions.id }).from(mentions).where(eq(mentions.universiteId, universiteId))));

export async function definirImageParcours(universiteId: string, id: string, f: { path: string; mimetype: string; size: number }) {
  let p;
  try {
    p = await parcoursDeLUniversite(universiteId, id);
  } catch (err) {
    await unlink(f.path).catch(() => undefined); // le fichier temporaire ne doit jamais rester
    throw err;
  }
  const url = await enregistrerImagePublique(universiteId, f);
  const [m] = await db.update(parcours).set({ imageUrl: url }).where(duParcoursDeLUniversite(universiteId, p.id)).returning();
  await supprimerImagePublique(p.imageUrl);
  return m;
}

export async function retirerImageParcours(universiteId: string, id: string) {
  const p = await parcoursDeLUniversite(universiteId, id);
  const [m] = await db.update(parcours).set({ imageUrl: null }).where(duParcoursDeLUniversite(universiteId, p.id)).returning();
  await supprimerImagePublique(p.imageUrl);
  return m;
}

// Vérifie qu'un parcours appartient bien à l'université (isolation RG01)
export async function parcoursDeLUniversite(universiteId: string, parcoursId: string) {
  const [p] = await db.select({ id: parcours.id, code: parcours.code, nom: parcours.nom, imageUrl: parcours.imageUrl })
    .from(parcours).innerJoin(mentions, eq(parcours.mentionId, mentions.id))
    .where(and(eq(parcours.id, parcoursId), eq(mentions.universiteId, universiteId)));
  if (!p) throw Introuvable("Parcours introuvable");
  return p;
}

// ---------- UC04 (ADMIN_UNIV) ----------
export async function listerPersonnel(universiteId: string) {
  const us = await db.select().from(utilisateurs).where(and(
    eq(utilisateurs.universiteId, universiteId),
    inArray(utilisateurs.role, ["ADMIN_UNIV", "SCOLARITE", "COMMUNICATION"]),
  )).orderBy(asc(utilisateurs.nom));
  return us.map(profilPublic);
}

export async function creerPersonnel(universiteId: string,
  d: { nom: string; prenom: string; email: string; role: "SCOLARITE" | "COMMUNICATION" }) {
  const motDePasse = secretAleatoire(9);
  try {
    const [u] = await db.insert(utilisateurs).values({
      universiteId, nom: d.nom, prenom: d.prenom, email: d.email.toLowerCase(), role: d.role,
      motDePasseHash: await hacher(motDePasse),
    }).returning();
    envoyerSansAttendre({
      to: u.email, objet: "Votre compte UniMada",
      html: gabarit("Votre compte a été créé", `<p>Email : ${u.email}<br>Mot de passe provisoire : <b>${motDePasse}</b></p>
        <p><a href="${env.FRONT_URL}/connexion">Se connecter</a></p>`),
    });
    return { utilisateur: profilPublic(u), motDePasseProvisoire: motDePasse };
  } catch (err) {
    if (estDoublon(err)) throw Conflit("Cet email est déjà utilisé");
    throw err;
  }
}

export async function changerActivation(universiteId: string, id: string, actif: boolean) {
  const [u] = await db.update(utilisateurs).set({ actif })
    .where(and(eq(utilisateurs.id, id), eq(utilisateurs.universiteId, universiteId))).returning();
  if (!u) throw Introuvable("Compte introuvable");
  return profilPublic(u);
}

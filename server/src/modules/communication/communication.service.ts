// UC16 Publications · UC17 Emails groupés · UC18 FAQ · UC20 Réponses aux visiteurs
import { unlink } from "node:fs/promises";
import { and, asc, desc, eq } from "drizzle-orm";
import {
  campagnesEmail, candidatures, concours, db, faqs, inscriptions, publications, questionsVisiteurs, universites, utilisateurs,
} from "../../db/index.js";
import { envoyerEmail, envoyerSansAttendre, gabarit } from "../../lib/brevo.js";
import { Introuvable, RegleMetier } from "../../lib/erreurs.js";
import { enregistrerImagePublique, supprimerImagePublique } from "../../lib/images.js";
import { parcoursDeLUniversite } from "../administration/administration.service.js";

type Niveau = "L1" | "L2" | "L3" | "M1" | "M2";

// ---------- UC16 ----------
export type DonneesPublication = {
  titre: string; contenu: string; imageUrl?: string; type: "ACTUALITE" | "EVENEMENT" | "ANNONCE";
  audience: "PUBLIC" | "ETUDIANTS" | "CANDIDATS"; parcoursId?: string; niveau?: Niveau; concoursId?: string;
};

async function verifierCible(universiteId: string, d: DonneesPublication | { concoursId?: string; parcoursId?: string }) {
  if (d.parcoursId) await parcoursDeLUniversite(universiteId, d.parcoursId); // UC16 2a
  if (d.concoursId) {
    const c = await db.query.concours.findFirst({ where: and(eq(concours.id, d.concoursId), eq(concours.universiteId, universiteId)) });
    if (!c) throw Introuvable("Concours introuvable");
  }
}

export const listerPublications = (universiteId: string) =>
  db.select().from(publications).where(eq(publications.universiteId, universiteId))
    .orderBy(desc(publications.epinglee), desc(publications.creeLe));

export async function creerPublication(universiteId: string, auteurId: string, d: DonneesPublication) {
  if (d.audience === "CANDIDATS" && !d.concoursId) throw RegleMetier("Choisissez le concours ciblé");
  await verifierCible(universiteId, d);
  const [p] = await db.insert(publications).values({
    ...d, imageUrl: d.imageUrl || null, universiteId, auteurId,
    parcoursId: d.audience === "ETUDIANTS" ? d.parcoursId ?? null : null,
    niveau: d.audience === "ETUDIANTS" ? d.niveau ?? null : null,
    concoursId: d.audience === "CANDIDATS" ? d.concoursId ?? null : null,
  }).returning();
  return p;
}

export async function changerPublication(universiteId: string, id: string, action: "publier" | "depublier", epinglee = false) {
  const [p] = await db.update(publications)
    .set(action === "publier" ? { statut: "PUBLIEE", publieeLe: new Date(), epinglee } : { statut: "BROUILLON", epinglee: false })
    .where(and(eq(publications.id, id), eq(publications.universiteId, universiteId))).returning();
  if (!p) throw Introuvable("Publication introuvable");
  return p;
}

export async function supprimerPublication(universiteId: string, id: string) {
  const [p] = await db.delete(publications).where(and(eq(publications.id, id), eq(publications.universiteId, universiteId))).returning();
  await supprimerImagePublique(p?.imageUrl); // le fichier de la photo part avec la publication
}

// Photo d'une publication : téléversée, convertie en WebP ; remplace (et supprime) l'éventuelle photo précédente.
async function publicationDe(universiteId: string, id: string) {
  const p = await db.query.publications.findFirst({ where: and(eq(publications.id, id), eq(publications.universiteId, universiteId)) });
  if (!p) throw Introuvable("Publication introuvable");
  return p;
}

export async function definirImagePublication(universiteId: string, id: string, f: { path: string; mimetype: string; size: number }) {
  let p;
  try {
    p = await publicationDe(universiteId, id);
  } catch (err) {
    await unlink(f.path).catch(() => undefined); // le fichier temporaire ne doit jamais rester
    throw err;
  }
  const url = await enregistrerImagePublique(universiteId, f);
  const [m] = await db.update(publications).set({ imageUrl: url })
    .where(and(eq(publications.id, p.id), eq(publications.universiteId, universiteId))).returning();
  await supprimerImagePublique(p.imageUrl);
  return m;
}

export async function retirerImagePublication(universiteId: string, id: string) {
  const p = await publicationDe(universiteId, id);
  const [m] = await db.update(publications).set({ imageUrl: null })
    .where(and(eq(publications.id, p.id), eq(publications.universiteId, universiteId))).returning();
  await supprimerImagePublique(p.imageUrl);
  return m;
}

// ---------- UC18 ----------
export const listerFaq = (universiteId: string) =>
  db.select().from(faqs).where(eq(faqs.universiteId, universiteId)).orderBy(asc(faqs.ordre));

export async function creerFaq(universiteId: string, d: { question: string; reponse: string; ordre?: number; publiee?: boolean }) {
  const [f] = await db.insert(faqs).values({ ...d, universiteId }).returning();
  return f;
}

export async function modifierFaq(universiteId: string, id: string,
  d: Partial<{ question: string; reponse: string; ordre: number; publiee: boolean }>) {
  const [f] = await db.update(faqs).set(d).where(and(eq(faqs.id, id), eq(faqs.universiteId, universiteId))).returning();
  if (!f) throw Introuvable("Entrée de FAQ introuvable");
  return f;
}

export async function supprimerFaq(universiteId: string, id: string) {
  await db.delete(faqs).where(and(eq(faqs.id, id), eq(faqs.universiteId, universiteId)));
}

// ---------- UC20 ----------
export const listerQuestions = (universiteId: string, statut?: string) =>
  db.select().from(questionsVisiteurs).where(and(
    eq(questionsVisiteurs.universiteId, universiteId),
    statut ? eq(questionsVisiteurs.statut, statut as "NOUVELLE" | "REPONDUE" | "ARCHIVEE") : undefined,
  )).orderBy(asc(questionsVisiteurs.statut), desc(questionsVisiteurs.poseeLe));

export async function repondre(universiteId: string, repondantId: string, id: string, reponse: string) {
  // RG24 : écriture conditionnelle — une question déjà répondue ne change plus et la réponse n'est envoyée qu'une fois
  const [q] = await db.update(questionsVisiteurs).set({ reponse, statut: "REPONDUE", repondantId, reponduLe: new Date() })
    .where(and(eq(questionsVisiteurs.id, id), eq(questionsVisiteurs.universiteId, universiteId), eq(questionsVisiteurs.statut, "NOUVELLE")))
    .returning();
  if (!q) throw RegleMetier("Cette question a déjà été traitée");
  const univ = await db.query.universites.findFirst({ where: eq(universites.id, universiteId) });
  envoyerSansAttendre({
    to: q.email, nom: q.nom, objet: `Réponse à votre question : ${q.sujet}`,
    html: gabarit("Réponse à votre question", `<p><i>${q.message}</i></p><hr><p>${reponse.replace(/\n/g, "<br>")}</p>`, univ?.nom),
  });
  return q;
}

export async function archiver(universiteId: string, id: string) {
  const [q] = await db.update(questionsVisiteurs).set({ statut: "ARCHIVEE" })
    .where(and(eq(questionsVisiteurs.id, id), eq(questionsVisiteurs.universiteId, universiteId))).returning();
  if (!q) throw Introuvable("Question introuvable");
  return q;
}

export async function versFaq(universiteId: string, id: string) {
  const q = await db.query.questionsVisiteurs.findFirst({ where: and(eq(questionsVisiteurs.id, id), eq(questionsVisiteurs.universiteId, universiteId)) });
  if (!q?.reponse) throw RegleMetier("Répondez d'abord à la question");
  return creerFaq(universiteId, { question: q.sujet, reponse: q.reponse, ordre: 100, publiee: true });
}

// ---------- UC17 ----------
export type Cible = { cible: "ETUDIANTS" | "CANDIDATS_CONCOURS" | "ADMIS_CONCOURS"; concoursId?: string; parcoursId?: string; niveau?: Niveau };

export async function destinataires(universiteId: string, c: Cible) {
  await verifierCible(universiteId, c);
  let lignes: { email: string; nom: string; prenom: string }[];
  const champs = { email: utilisateurs.email, nom: utilisateurs.nom, prenom: utilisateurs.prenom };
  if (c.cible === "ETUDIANTS") {
    lignes = await db.select(champs).from(inscriptions).innerJoin(utilisateurs, eq(inscriptions.etudiantId, utilisateurs.id))
      .where(and(eq(inscriptions.universiteId, universiteId), eq(inscriptions.statut, "VALIDEE"), eq(utilisateurs.actif, true),
        c.parcoursId ? eq(inscriptions.parcoursId, c.parcoursId) : undefined, c.niveau ? eq(inscriptions.niveau, c.niveau) : undefined));
  } else {
    if (!c.concoursId) throw RegleMetier("Choisissez le concours ciblé");
    lignes = await db.select(champs).from(candidatures).innerJoin(utilisateurs, eq(candidatures.candidatId, utilisateurs.id))
      .where(and(eq(candidatures.concoursId, c.concoursId), eq(utilisateurs.actif, true),
        c.cible === "ADMIS_CONCOURS" ? eq(candidatures.statut, "ADMIS") : undefined));
  }
  // RG23 : une seule adresse par personne
  return [...new Map(lignes.map((l) => [l.email, l])).values()];
}

export const listerCampagnes = (universiteId: string) =>
  db.select().from(campagnesEmail).where(eq(campagnesEmail.universiteId, universiteId)).orderBy(desc(campagnesEmail.envoyeeLe));

export async function envoyerCampagne(universiteId: string, auteurId: string, d: Cible & { objet: string; message: string }) {
  const dest = await destinataires(universiteId, d);
  if (dest.length === 0) throw RegleMetier("Aucun destinataire pour cette cible");
  const [camp] = await db.insert(campagnesEmail).values({
    universiteId, auteurId, objet: d.objet, message: d.message, cible: d.cible, concoursId: d.concoursId ?? null,
    parcoursId: d.parcoursId ?? null, niveau: d.niveau ?? null, nbDestinataires: dest.length,
  }).returning();
  const univ = await db.query.universites.findFirst({ where: eq(universites.id, universiteId) });
  let envoyes = 0, echecs = 0;
  for (let i = 0; i < dest.length; i += 50) { // RG23 : par lots de 50
    const lot = dest.slice(i, i + 50);
    const res = await Promise.all(lot.map((x) => envoyerEmail({
      to: x.email, nom: `${x.prenom} ${x.nom}`, objet: d.objet,
      html: gabarit(d.objet, `<p>Bonjour ${x.prenom},</p><p>${d.message.replace(/\n/g, "<br>")}</p>`, univ?.nom),
    })));
    envoyes += res.filter(Boolean).length;
    echecs += res.filter((r) => !r).length;
  }
  const [fin] = await db.update(campagnesEmail)
    .set({ nbEnvoyes: envoyes, nbEchecs: echecs, statut: echecs ? "TERMINEE_AVEC_ERREURS" : "TERMINEE" })
    .where(eq(campagnesEmail.id, camp.id)).returning();
  return fin;
}


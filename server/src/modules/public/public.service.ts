// Espace public (sans connexion) : UC06 vitrine · UC07 candidature · UC13 vérification · UC19 question
import { and, asc, desc, eq, sql } from "drizzle-orm";
import {
  candidatures, concours, db, documents, faqs, mentions, parcours, publications, questionsVisiteurs, universites, utilisateurs,
} from "../../db/index.js";
import { envoyerSansAttendre, gabarit } from "../../lib/brevo.js";
import { AppError, Conflit, estDoublon, Introuvable, RegleMetier } from "../../lib/erreurs.js";
import { ouvrirSession, hacher } from "../auth/auth.service.js";
import bcrypt from "bcryptjs";
import { env } from "../../config/env.js";

// L'université (tenant) est résolue par le middleware tenantDuSlug : toutes les requêtes ci-dessous
// s'exécutent déjà dans son contexte RLS. On filtre QUAND MÊME par universiteId (niveau 1).
export type UnivRef = { id: string; nom: string; sigle: string; slug: string };

const aujourdhui = () => new Date().toISOString().slice(0, 10);

// ---------- Annuaire des universités (page d'accueil) ----------
export type FiltresAnnuaire = { q?: string; type?: "PUBLIQUE" | "PRIVEE"; statut?: "ouverts"; page: number };
export const PAR_PAGE = 6;

// Recherche insensible à la casse et aux accents (« genie » trouve « Génie civil »)
const normaliser = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Universités ACTIVES avec leurs concours ouverts (nombre, frais le plus bas, prochaine clôture) et leurs mentions.
 * Lecture seule en contexte système. Le nombre d'universités clientes reste faible (quelques dizaines) :
 * les agrégats sont calculés en SQL, le filtrage texte et la pagination en mémoire.
 */
export async function annuaire(f: FiltresAnnuaire) {
  const jour = aujourdhui();
  const univs = await db.select({
    id: universites.id, slug: universites.slug, sigle: universites.sigle, nom: universites.nom, type: universites.type,
    adresse: universites.adresse, logoUrl: universites.logoUrl, presentation: universites.presentation,
  }).from(universites).where(eq(universites.statut, "ACTIVE")).orderBy(asc(universites.nom));
  const ouverts = await db.select({
    universiteId: concours.universiteId,
    nombre: sql<number>`count(*)::int`,
    fraisMin: sql<number>`min(${concours.fraisConcours})::int`,
    prochaineCloture: sql<string>`min(${concours.dateCloture})::text`,
  }).from(concours)
    .where(and(eq(concours.statut, "OUVERT"), sql`${concours.dateCloture} >= ${jour}`))
    .groupBy(concours.universiteId);
  const ments = await db.select({ universiteId: mentions.universiteId, nom: mentions.nom }).from(mentions).orderBy(asc(mentions.nom));

  const fiches = univs.map(({ id, ...u }) => {
    const o = ouverts.find((x) => x.universiteId === id);
    return {
      ...u,
      concoursOuverts: o?.nombre ?? 0, fraisMin: o?.fraisMin ?? null, prochaineCloture: o?.prochaineCloture ?? null,
      mentions: ments.filter((m) => m.universiteId === id).map((m) => m.nom),
    };
  });

  const q = f.q ? normaliser(f.q.trim()) : "";
  const filtrees = fiches.filter((u) =>
    (!f.type || u.type === f.type)
    && (f.statut !== "ouverts" || u.concoursOuverts > 0)
    && (!q || [u.nom, u.sigle, ...u.mentions].some((t) => normaliser(t).includes(q))));
  const pages = Math.max(1, Math.ceil(filtrees.length / PAR_PAGE));
  const page = Math.min(Math.max(1, f.page), pages);

  return {
    universites: filtrees.slice((page - 1) * PAR_PAGE, page * PAR_PAGE),
    total: filtrees.length, page, pages, parPage: PAR_PAGE,
    // Indicateurs et filtres calculés sur toutes les universités actives (pas seulement la page affichée)
    indicateurs: {
      universites: fiches.length,
      publiques: fiches.filter((u) => u.type === "PUBLIQUE").length,
      privees: fiches.filter((u) => u.type === "PRIVEE").length,
      concoursOuverts: fiches.reduce((n, u) => n + u.concoursOuverts, 0),
    },
    mentions: [...new Set(ments.map((m) => m.nom))].sort((a, b) => a.localeCompare(b, "fr")),
  };
}

// ---------- UC06 ----------
export async function vitrine(ref: UnivRef) {
  const u = (await db.query.universites.findFirst({ where: eq(universites.id, ref.id) }))!;
  const ms = await db.select({ mention: mentions.nom, mentionDescription: mentions.description, code: parcours.code,
    parcours: parcours.nom, id: parcours.id, description: parcours.description, imageUrl: parcours.imageUrl })
    .from(parcours).innerJoin(mentions, eq(parcours.mentionId, mentions.id))
    .where(eq(mentions.universiteId, u.id)).orderBy(asc(mentions.nom), asc(parcours.nom));
  const ouverts = await db.select({
    id: concours.id, titre: concours.titre, niveau: concours.niveau, anneeUniversitaire: concours.anneeUniversitaire,
    nbPlaces: concours.nbPlaces, dateOuverture: concours.dateOuverture, dateCloture: concours.dateCloture,
    dateEpreuve: concours.dateEpreuve, fraisConcours: concours.fraisConcours, parcours: parcours.nom,
  }).from(concours).innerJoin(parcours, eq(concours.parcoursId, parcours.id))
    .where(and(eq(concours.universiteId, u.id), eq(concours.statut, "OUVERT")))
    .orderBy(asc(concours.dateCloture));
  // RG21 : publiques et publiées, épinglées d'abord, puis les plus récentes
  const pubs = await db.select().from(publications)
    .where(and(eq(publications.universiteId, u.id), eq(publications.statut, "PUBLIEE"), eq(publications.audience, "PUBLIC")))
    .orderBy(desc(publications.epinglee), desc(publications.publieeLe)).limit(20);
  const faq = await db.select().from(faqs).where(and(eq(faqs.universiteId, u.id), eq(faqs.publiee, true))).orderBy(asc(faqs.ordre)); // RG25
  return {
    universite: { id: u.id, nom: u.nom, sigle: u.sigle, slug: u.slug, type: u.type, presentation: u.presentation,
      emailContact: u.emailContact, telephoneContact: u.telephoneContact, logoUrl: u.logoUrl,
      historique: u.historique, anneeFondation: u.anneeFondation, adresse: u.adresse, siteWeb: u.siteWeb },
    formations: ms, concours: ouverts, publications: pubs, faq,
  };
}

export async function concoursPublic(u: UnivRef, id: string) {
  const [c] = await db.select({ c: concours, parcours: parcours.nom, mention: mentions.nom })
    .from(concours).innerJoin(parcours, eq(concours.parcoursId, parcours.id)).innerJoin(mentions, eq(parcours.mentionId, mentions.id))
    .where(and(eq(concours.id, id), eq(concours.universiteId, u.id)));
  if (!c || c.c.statut === "BROUILLON") throw Introuvable("Concours introuvable");
  const d = aujourdhui();
  return { ...c.c, parcours: c.parcours, mention: c.mention,
    inscriptionsOuvertes: c.c.statut === "OUVERT" && c.c.dateOuverture <= d && d <= c.c.dateCloture };
}

export async function publicationPublique(u: UnivRef, id: string) {
  const p = await db.query.publications.findFirst({ where: and(eq(publications.id, id), eq(publications.universiteId, u.id),
    eq(publications.statut, "PUBLIEE"), eq(publications.audience, "PUBLIC")) });
  if (!p) throw Introuvable("Publication introuvable");
  return p;
}

// ---------- UC07 ----------
export type DossierCandidature = {
  nom: string; prenom: string; dateNaissance: string; email: string; telephone: string; motDePasse: string;
  serieBac: string; anneeBac: number;
};

export async function deposerCandidature(u: UnivRef, concoursId: string, d: DossierCandidature) {
  const c = await db.query.concours.findFirst({ where: and(eq(concours.id, concoursId), eq(concours.universiteId, u.id)) });
  if (!c) throw Introuvable("Concours introuvable");
  const jour = aujourdhui();
  if (c.statut !== "OUVERT" || jour < c.dateOuverture || jour > c.dateCloture )
    throw RegleMetier("Les inscriptions à ce concours sont fermées"); // UC07 2b
  const email = d.email.toLowerCase().trim();

  try {
    const { candidature, candidat } = await db.transaction(async (tx) => {
      let candidat = await tx.query.utilisateurs.findFirst({ where: eq(utilisateurs.email, email) });
      if (candidat) {
        // Compte existant : il doit être un candidat/étudiant de la même université, avec le bon mot de passe
        const ok = ["CANDIDAT", "ETUDIANT"].includes(candidat.role) && candidat.universiteId === c.universiteId
          && (await bcrypt.compare(d.motDePasse, candidat.motDePasseHash));
        if (!ok) throw new AppError(409, "COMPTE_EXISTANT", "Un compte existe déjà avec cet email : connectez-vous pour reprendre votre dossier");
      } else {
        [candidat] = await tx.insert(utilisateurs).values({
          universiteId: c.universiteId, nom: d.nom.toUpperCase(), prenom: d.prenom, email, telephone: d.telephone,
          dateNaissance: d.dateNaissance, motDePasseHash: await hacher(d.motDePasse), role: "CANDIDAT",
        }).returning();
      }
      // RG07 : numéro de dossier SIGLE-ANNÉE-000123 (séquence par concours)
      const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(candidatures).where(eq(candidatures.concoursId, c.id));
      const annee = c.anneeUniversitaire.slice(0, 4);
      const numero = `${u.sigle}-${annee}-${String(n + 1).padStart(6, "0")}-${c.id.slice(0, 4).toUpperCase()}`;
      const [candidature] = await tx.insert(candidatures).values({
        concoursId: c.id, candidatId: candidat.id, numeroDossier: numero, serieBac: d.serieBac, anneeBac: d.anneeBac,
      }).returning();
      return { candidature, candidat };
    });
    envoyerSansAttendre({
      to: candidat.email, nom: `${candidat.prenom} ${candidat.nom}`, objet: `Candidature enregistrée — ${c.titre}`,
      html: gabarit("Candidature enregistrée", `<p>Votre dossier <b>${candidature.numeroDossier}</b> est enregistré.</p>
        <p>Il sera étudié après le paiement des frais de concours (<b>${c.fraisConcours.toLocaleString("fr-FR")} Ar</b>).</p>
        <p><a href="${env.FRONT_URL}/espace">Mon espace</a></p>`, u.nom),
    });
    return { candidature, ...ouvrirSession(candidat, { universiteId: c.universiteId, role: candidat.role }) }; // role : ancienne colonne, remplacée en #5
  } catch (err) {
    if (estDoublon(err)) throw Conflit("Cet email est déjà utilisé, ou vous avez déjà une candidature à ce concours : connectez-vous");
    throw err;
  }
}

// ---------- UC13 ----------
export async function verifierDocument(code: string) {
  const [r] = await db.select({
    type: documents.type, numero: documents.numero, emisLe: documents.emisLe,
    nom: utilisateurs.nom, prenom: utilisateurs.prenom, universite: universites.nom, sigle: universites.sigle,
  }).from(documents)
    .innerJoin(utilisateurs, eq(documents.titulaireId, utilisateurs.id))
    .innerJoin(universites, eq(documents.universiteId, universites.id))
    .where(eq(documents.codeVerification, code.toUpperCase().trim()));
  if (!r) throw Introuvable("Document introuvable : il n'a pas été émis par UniMada");
  return r;
}

// ---------- UC19 ----------
export async function poserQuestion(u: UnivRef, d: { nom: string; email: string; sujet: string; message: string }) {
  const [q] = await db.insert(questionsVisiteurs).values({ ...d, universiteId: u.id }).returning({ id: questionsVisiteurs.id });
  return q;
}

// Page publique d'un parcours : présentation, débouchés, conditions d'admission, concours ouverts
export async function parcoursPublic(u: UnivRef, id: string) {
  const [p] = await db.select({ p: parcours, mention: mentions.nom, mentionDescription: mentions.description })
    .from(parcours).innerJoin(mentions, eq(parcours.mentionId, mentions.id))
    .where(and(eq(parcours.id, id), eq(mentions.universiteId, u.id)));
  if (!p) throw Introuvable("Parcours introuvable");
  const ouverts = await db.select().from(concours)
    .where(and(eq(concours.parcoursId, id), eq(concours.universiteId, u.id), eq(concours.statut, "OUVERT")));
  return { ...p.p, mention: p.mention, mentionDescription: p.mentionDescription, concours: ouverts };
}

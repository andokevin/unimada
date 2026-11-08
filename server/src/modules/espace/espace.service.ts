// UC11 S'inscrire administrativement · UC12 Consulter son dossier et ses paiements
import { and, desc, eq, inArray, isNull, or } from "drizzle-orm";
import {
  candidatures, concours, db, documents, inscriptions, paiements, parcours, publications, universites, utilisateurs,
} from "../../db/index.js";
import { Introuvable, RegleMetier } from "../../lib/erreurs.js";
import { profilPublic } from "../auth/auth.service.js";
import { mesPieces } from "../pieces/pieces.service.js";
import type { Session } from "../../lib/securite.js";

export type FicheInscription = {
  candidatureId: string; sexe: "M" | "F"; lieuNaissance: string; nationalite: string; nomPere?: string; nomMere?: string;
  etablissementOrigine: string; adresse: string; contactUrgence: string;
};

export async function creerInscription(session: Session, d: FicheInscription) {
  const [r] = await db.select({ c: candidatures, co: concours }).from(candidatures)
    .innerJoin(concours, eq(candidatures.concoursId, concours.id))
    .where(and(eq(candidatures.id, d.candidatureId), eq(candidatures.candidatId, session.id)));
  if (!r) throw Introuvable("Candidature introuvable");
  // RG10 : seul un candidat ADMIS, après publication des résultats, peut s'inscrire
  if (r.c.statut !== "ADMIS" || r.co.statut !== "RESULTATS_PUBLIES") throw RegleMetier("Vous n'êtes pas admis à ce concours");
  const existante = await db.query.inscriptions.findFirst({ where: eq(inscriptions.candidatureId, r.c.id) });
  if (existante) return existante; // UC11 1a : reprise de l'inscription existante
  const [i] = await db.insert(inscriptions).values({
    universiteId: r.co.universiteId, candidatureId: r.c.id, etudiantId: session.id, parcoursId: r.co.parcoursId,
    niveau: r.co.niveau, anneeUniversitaire: r.co.anneeUniversitaire, sexe: d.sexe, lieuNaissance: d.lieuNaissance,
    nationalite: d.nationalite, nomPere: d.nomPere, nomMere: d.nomMere, etablissementOrigine: d.etablissementOrigine,
    adresse: d.adresse, contactUrgence: d.contactUrgence,
  }).returning();
  return i;
}

export async function dossier(session: Session) {
  const u = await db.query.utilisateurs.findFirst({ where: eq(utilisateurs.id, session.id) });
  if (!u) throw Introuvable();
  const univ = await db.query.universites.findFirst({ where: eq(universites.id, u.universiteId!) });
  const mesCandidatures = await db.select({
    id: candidatures.id, numeroDossier: candidatures.numeroDossier, statut: candidatures.statut, rang: candidatures.rang,
    motifRejet: candidatures.motifRejet, deposeLe: candidatures.deposeLe,
    concoursId: concours.id, concours: concours.titre, statutConcours: concours.statut,
    fraisConcours: concours.fraisConcours, fraisInscription: concours.fraisInscription, dateEpreuve: concours.dateEpreuve,
  }).from(candidatures).innerJoin(concours, eq(candidatures.concoursId, concours.id))
    .where(eq(candidatures.candidatId, u.id)).orderBy(desc(candidatures.deposeLe));
  const mesInscriptions = await db.select({ i: inscriptions, parcours: parcours.nom }).from(inscriptions)
    .innerJoin(parcours, eq(inscriptions.parcoursId, parcours.id)).where(eq(inscriptions.etudiantId, u.id));
  const mesPaiements = await db.select({
    id: paiements.id, objet: paiements.objet, montant: paiements.montant, statut: paiements.statut,
    methode: paiements.methode, creeLe: paiements.creeLe, confirmeLe: paiements.confirmeLe,
  }).from(paiements).where(eq(paiements.utilisateurId, u.id)).orderBy(desc(paiements.creeLe));
  const mesDocuments = await db.select().from(documents).where(eq(documents.titulaireId, u.id)).orderBy(desc(documents.emisLe));
  return {
    utilisateur: profilPublic(u), universite: univ ? { nom: univ.nom, sigle: univ.sigle, slug: univ.slug } : null,
    candidatures: mesCandidatures, inscriptions: mesInscriptions.map((x) => ({ ...x.i, parcours: x.parcours })),
    paiements: mesPaiements, documents: mesDocuments, pieces: await mesPieces(session), publications: await publicationsPour(u, mesCandidatures, mesInscriptions.map((x) => x.i)),
  };
}

// RG21 : publications ciblées visibles par l'utilisateur connecté (ETUDIANTS d'un parcours / niveau, CANDIDATS d'un concours)
async function publicationsPour(
  u: typeof utilisateurs.$inferSelect,
  cands: { concoursId: string }[],
  inscs: (typeof inscriptions.$inferSelect)[],
) {
  const valides = inscs.filter((i) => i.statut === "VALIDEE");
  const conditions = [eq(publications.audience, "PUBLIC")];
  if (cands.length) conditions.push(and(eq(publications.audience, "CANDIDATS"),
    inArray(publications.concoursId, cands.map((c) => c.concoursId)))!);
  for (const i of valides) {
    conditions.push(and(eq(publications.audience, "ETUDIANTS"),
      or(isNull(publications.parcoursId), eq(publications.parcoursId, i.parcoursId)),
      or(isNull(publications.niveau), eq(publications.niveau, i.niveau)))!);
  }
  return db.select().from(publications)
    .where(and(eq(publications.universiteId, u.universiteId!), eq(publications.statut, "PUBLIEE"), or(...conditions)))
    .orderBy(desc(publications.epinglee), desc(publications.publieeLe)).limit(20);
}

export async function document(session: Session, id: string) {
  const [r] = await db.select({ d: documents, nom: utilisateurs.nom, prenom: utilisateurs.prenom, dateNaissance: utilisateurs.dateNaissance,
    universite: universites.nom, sigle: universites.sigle })
    .from(documents).innerJoin(utilisateurs, eq(documents.titulaireId, utilisateurs.id))
    .innerJoin(universites, eq(documents.universiteId, universites.id))
    .where(and(eq(documents.id, id), eq(documents.titulaireId, session.id)));
  if (!r) throw Introuvable("Document introuvable");
  const p = r.d.paiementId ? await db.query.paiements.findFirst({ where: eq(paiements.id, r.d.paiementId) }) : null;
  const ins = r.d.inscriptionId
    ? (await db.select({ i: inscriptions, parcours: parcours.nom }).from(inscriptions)
      .innerJoin(parcours, eq(inscriptions.parcoursId, parcours.id)).where(eq(inscriptions.id, r.d.inscriptionId)))[0]
    : null;
  return { ...r.d, titulaire: { nom: r.nom, prenom: r.prenom, dateNaissance: r.dateNaissance }, universite: r.universite,
    sigle: r.sigle, paiement: p ? { montant: p.montant, objet: p.objet, methode: p.methode, confirmeLe: p.confirmeLe, reference: p.referenceExterne } : null,
    inscription: ins ? { matricule: ins.i.matricule, niveau: ins.i.niveau, anneeUniversitaire: ins.i.anneeUniversitaire, parcours: ins.parcours } : null };
}

// Fiche d'inscription imprimable (à signer puis à déposer comme pièce FICHE_INSCRIPTION_SIGNEE)
export async function ficheInscription(session: Session, id: string) {
  const [r] = await db.select({ i: inscriptions, parcours: parcours.nom, u: utilisateurs, universite: universites.nom, sigle: universites.sigle })
    .from(inscriptions).innerJoin(parcours, eq(inscriptions.parcoursId, parcours.id))
    .innerJoin(utilisateurs, eq(inscriptions.etudiantId, utilisateurs.id)).innerJoin(universites, eq(inscriptions.universiteId, universites.id))
    .where(and(eq(inscriptions.id, id), eq(inscriptions.etudiantId, session.id)));
  if (!r) throw Introuvable("Inscription introuvable");
  return { ...r.i, parcours: r.parcours, universite: r.universite, sigle: r.sigle, etudiant: profilPublic(r.u) };
}

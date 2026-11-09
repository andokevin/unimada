// UC22 — Consulter la fiche complète d'un candidat / d'un étudiant (scolarité).
// Tout est filtré par l'université du jeton (niveau 1) en plus de la RLS (niveau 2), et chaque consultation
// est journalisée (journal_consultation) : traçabilité des accès aux données personnelles.
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import {
  candidatures, concours, db, documents, inscriptions, journalConsultations, paiements, parcours, piecesJustificatives, utilisateurs,
} from "../../db/index.js";
import { Introuvable } from "../../lib/erreurs.js";
import { profilPublic } from "../auth/auth.service.js";
import { sansChemin } from "../pieces/pieces.service.js";

const INTROUVABLE = "Personne introuvable";

export async function fichePersonne(universiteId: string, consultantId: string, personneId: string) {
  // Même réponse 404 si la personne n'existe pas, appartient à une autre université ou n'est pas candidat / étudiant
  const u = await db.query.utilisateurs.findFirst({
    where: and(eq(utilisateurs.id, personneId), eq(utilisateurs.universiteId, universiteId),
      inArray(utilisateurs.role, ["CANDIDAT", "ETUDIANT"])),
  });
  if (!u) throw Introuvable(INTROUVABLE);

  const [mesCandidatures, mesPieces, mesInscriptions, mesPaiements, mesDocuments] = await Promise.all([
    db.select({
      id: candidatures.id, numeroDossier: candidatures.numeroDossier, statut: candidatures.statut, note: candidatures.note,
      rang: candidatures.rang, motifRejet: candidatures.motifRejet, deposeLe: candidatures.deposeLe,
      serieBac: candidatures.serieBac, anneeBac: candidatures.anneeBac,
      concoursId: concours.id, concours: concours.titre, statutConcours: concours.statut,
    }).from(candidatures).innerJoin(concours, eq(candidatures.concoursId, concours.id))
      .where(and(eq(candidatures.candidatId, u.id), eq(concours.universiteId, universiteId)))
      .orderBy(desc(candidatures.deposeLe)),
    db.select().from(piecesJustificatives)
      .where(and(eq(piecesJustificatives.proprietaireId, u.id), eq(piecesJustificatives.universiteId, universiteId)))
      .orderBy(asc(piecesJustificatives.type)),
    db.select({ i: inscriptions, parcours: parcours.nom }).from(inscriptions)
      .innerJoin(parcours, eq(inscriptions.parcoursId, parcours.id))
      .where(and(eq(inscriptions.etudiantId, u.id), eq(inscriptions.universiteId, universiteId)))
      .orderBy(desc(inscriptions.creeLe)),
    db.select({
      id: paiements.id, objet: paiements.objet, montant: paiements.montant, montantRecu: paiements.montantRecu,
      statut: paiements.statut, methode: paiements.methode, referenceExterne: paiements.referenceExterne, erreur: paiements.erreur,
      candidatureId: paiements.candidatureId, inscriptionId: paiements.inscriptionId,
      creeLe: paiements.creeLe, confirmeLe: paiements.confirmeLe,
    }).from(paiements).where(and(eq(paiements.utilisateurId, u.id), eq(paiements.universiteId, universiteId)))
      .orderBy(desc(paiements.creeLe)),
    db.select({
      id: documents.id, type: documents.type, numero: documents.numero, codeVerification: documents.codeVerification,
      emisLe: documents.emisLe, paiementId: documents.paiementId, inscriptionId: documents.inscriptionId,
    }).from(documents).where(and(eq(documents.titulaireId, u.id), eq(documents.universiteId, universiteId)))
      .orderBy(desc(documents.emisLe)),
  ]);

  // Pièces de chaque dossier, sans le chemin disque, avec le lien de consultation réservé à la scolarité
  const pieces = mesPieces.map((p) => ({ ...sansChemin(p), fichier: `/api/pieces/${p.id}/fichier` }));

  await db.insert(journalConsultations).values({ universiteId, utilisateurId: consultantId, personneId: u.id });

  return {
    personne: profilPublic(u), // identité, rôle, date de création du compte — jamais le mot de passe
    candidatures: mesCandidatures.map((c) => ({ ...c, pieces: pieces.filter((p) => p.candidatureId === c.id) })),
    inscriptions: mesInscriptions.map(({ i, parcours: nomParcours }) => ({
      ...i, parcours: nomParcours, pieces: pieces.filter((p) => p.inscriptionId === i.id),
    })),
    paiements: mesPaiements,
    documents: mesDocuments,
  };
}

import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import type { Inscription, PieceJustificative, StatutCandidature, StatutConcours, StatutPaiement, Utilisateur } from "./types";

// UC22 — fiche complète d'un candidat / étudiant (scolarité). Chaque consultation est journalisée côté serveur.
export type PieceFiche = Omit<PieceJustificative, "chemin"> & { fichier: string };

export interface FichePersonne {
  personne: Utilisateur;
  candidatures: {
    id: string; numeroDossier: string; statut: StatutCandidature; note: string | null; rang: number | null;
    motifRejet: string | null; deposeLe: string; serieBac: string; anneeBac: number;
    concoursId: string; concours: string; statutConcours: StatutConcours; pieces: PieceFiche[];
  }[];
  inscriptions: (Inscription & { parcours: string; pieces: PieceFiche[] })[];
  paiements: {
    id: string; objet: "FRAIS_CONCOURS" | "FRAIS_INSCRIPTION"; montant: number; montantRecu: number | null;
    statut: StatutPaiement; methode: string | null; referenceExterne: string | null; erreur: string | null;
    candidatureId: string | null; inscriptionId: string | null; creeLe: string; confirmeLe: string | null;
  }[];
  documents: { id: string; type: "RECU" | "CERTIFICAT_SCOLARITE"; numero: string; codeVerification: string; emisLe: string }[];
}

export const useFichePersonne = (id: string) =>
  useQuery({
    queryKey: ["gestion", "personne", id],
    queryFn: () => api.get<FichePersonne>(`/gestion/personnes/${id}`),
    staleTime: 0, // données personnelles : toujours relues (et la consultation journalisée)
  });

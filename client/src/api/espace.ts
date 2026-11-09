import { useQuery } from "@tanstack/react-query";
import { api } from "./client";
import { PIECES_INSCRIPTION } from "./pieces";
import type { DocumentDetail, Dossier, FicheInscriptionDonnees, Inscription, PieceJustificative, SaisieFicheInscription } from "./types";

// UC11, UC12 — espace candidat / étudiant
export const CLE_DOSSIER = ["moi", "dossier"] as const;

export const useDossier = () => useQuery({ queryKey: CLE_DOSSIER, queryFn: () => api.get<Dossier>("/moi/dossier") });

export const useDocument = (id: string) =>
  useQuery({ queryKey: ["moi", "document", id], queryFn: () => api.get<DocumentDetail>(`/moi/documents/${id}`), staleTime: Infinity });

export const useFicheInscription = (id: string) =>
  useQuery({ queryKey: ["moi", "fiche", id], queryFn: () => api.get<FicheInscriptionDonnees>(`/moi/inscriptions/${id}/fiche`) });

export const creerInscription = (d: SaisieFicheInscription) => api.post<Inscription>("/moi/inscriptions", d);

/** RG26 : pièces d'inscription encore manquantes ou refusées. */
export function piecesInscriptionManquantes(pieces: PieceJustificative[] | undefined, inscriptionId: string) {
  return PIECES_INSCRIPTION.filter(
    (t) => !pieces?.some((p) => p.inscriptionId === inscriptionId && p.type === t && p.statut !== "REFUSEE"),
  );
}

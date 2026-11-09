import { useQuery } from "@tanstack/react-query";
import { api, qs } from "./client";
import type { Niveau, PieceJustificative, StatutCandidature, StatutConcours, StatutPaiement, TypePiece } from "./types";

// ---------- Types (UC05, UC10, UC14, UC15) ----------
export interface ConcoursGestion {
  id: string;
  titre: string;
  description: string;
  niveau: Niveau;
  anneeUniversitaire: string;
  nbPlaces: number;
  dateOuverture: string;
  dateCloture: string;
  dateEpreuve: string;
  fraisConcours: number;
  fraisInscription: number;
  statut: StatutConcours;
  parcoursId: string;
  parcours: string;
  mention: string;
  nbCandidatures: number;
  nbPayees: number;
}

export type SaisieConcours = Pick<ConcoursGestion,
  "titre" | "description" | "parcoursId" | "anneeUniversitaire" | "nbPlaces" | "dateOuverture" | "dateCloture" | "dateEpreuve" | "fraisConcours" | "fraisInscription"
> & { niveau: "L1" | "L3" | "M1" };

export interface CandidatureGestion {
  id: string;
  numeroDossier: string;
  statut: StatutCandidature;
  note: string | null;
  rang: number | null;
  motifRejet: string | null;
  serieBac: string;
  anneeBac: number;
  deposeLe: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
}

export interface TableauDeBord {
  concoursOuverts: number;
  candidatures: number;
  candidaturesPayees: number;
  admis: number;
  etudiantsInscrits: number;
  questionsNouvelles: number;
  totalEncaisse: number;
  parConcours: { concours: string; statut: StatutConcours; candidats: number; encaisse: number }[];
}

export interface LignePaiement {
  id: string;
  creeLe: string;
  objet: "FRAIS_CONCOURS" | "FRAIS_INSCRIPTION";
  montant: number;
  statut: StatutPaiement;
  methode: string | null;
  referenceExterne: string | null;
  erreur: string | null;
  montantRecu: number | null;
  nom: string;
  prenom: string;
  email: string;
}

export interface LigneCandidat {
  id: string; utilisateurId: string; numeroDossier: string; nom: string; prenom: string; email: string; telephone: string | null;
  serieBac: string; anneeBac: number; concours: string; statut: StatutCandidature; note: string | null; rang: number | null;
}

export interface LigneEtudiant {
  id: string; utilisateurId: string; matricule: string | null; nom: string; prenom: string; email: string; telephone: string | null;
  parcours: string; niveau: Niveau; anneeUniversitaire: string; valideeLe: string;
}

export interface ParcoursStructure {
  id: string;
  mentionId: string;
  code: string;
  nom: string;
  description: string;
  debouches: string;
  conditionsAdmission: string;
  imageUrl: string | null;
}

export interface MentionStructure {
  id: string;
  code: string;
  nom: string;
  description: string;
  parcours: ParcoursStructure[];
}

export interface Structure {
  mentions: MentionStructure[];
}

export type Filtres = Record<string, string | undefined>;

// ---------- Requêtes ----------
export const useTableauDeBord = () => useQuery({ queryKey: ["gestion", "tdb"], queryFn: () => api.get<TableauDeBord>("/gestion/tableau-de-bord") });
export const useStructure = () => useQuery({ queryKey: ["admin", "structure"], queryFn: () => api.get<Structure>("/admin/structure"), staleTime: 5 * 60_000 });

export const useListeConcours = (actif = true) =>
  useQuery({ queryKey: ["concours"], queryFn: () => api.get<ConcoursGestion[]>("/concours"), enabled: actif });
export const useCandidaturesConcours = (id: string, statut?: string) =>
  useQuery({ queryKey: ["concours", id, "candidatures", statut ?? ""], queryFn: () => api.get<CandidatureGestion[]>(`/concours/${id}/candidatures${qs({ statut })}`) });
export const usePiecesCandidature = (cid: string | null) =>
  useQuery({
    queryKey: ["pieces", "candidature", cid],
    queryFn: () => api.get<{ pieces: PieceJustificative[]; manquantes: TypePiece[] }>(`/pieces/candidatures/${cid}`),
    enabled: !!cid,
  });

export const usePaiements = (f: Filtres) =>
  useQuery({ queryKey: ["gestion", "paiements", f], queryFn: () => api.get<{ lignes: LignePaiement[]; totalEncaisse: number }>(`/gestion/paiements${qs(f)}`) });
export const useListeCandidats = (f: Filtres) =>
  useQuery({ queryKey: ["gestion", "candidats", f], queryFn: () => api.get<LigneCandidat[]>(`/gestion/listes/candidats${qs(f)}`), placeholderData: (p) => p });
export const useListeEtudiants = (f: Filtres) =>
  useQuery({ queryKey: ["gestion", "etudiants", f], queryFn: () => api.get<LigneEtudiant[]>(`/gestion/listes/etudiants${qs(f)}`), placeholderData: (p) => p });

// ---------- Actions ----------
export const creerConcours = (d: SaisieConcours) => api.post<ConcoursGestion>("/concours", d);
export const modifierConcours = (id: string, d: SaisieConcours) => api.put<ConcoursGestion>(`/concours/${id}`, d);
export const publierConcours = (id: string) => api.post(`/concours/${id}/publier`);
export const cloturerConcours = (id: string) => api.post(`/concours/${id}/cloturer`);
export const deciderPiece = (id: string, statut: "VALIDEE" | "REFUSEE", motif?: string) => api.post(`/pieces/${id}/decision`, { statut, motif });
export const deciderDossier = (cid: string, decision: "VALIDEE" | "REJETEE", motif?: string) =>
  api.post(`/concours/candidatures/${cid}/decision`, { decision, motif });
export const saisirNotes = (id: string, notes: { candidatureId: string; note: number | null }[]) =>
  api.put<CandidatureGestion[]>(`/concours/${id}/notes`, { notes });
export const publierResultats = (id: string) => api.post<{ admis: number; listeAttente: number }>(`/concours/${id}/resultats`);
export const marquerRembourse = (id: string) => api.post(`/gestion/paiements/${id}/rembourse`);

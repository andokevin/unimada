import { useQuery } from "@tanstack/react-query";
import { api, qs } from "./client";
import { useVitrine } from "./public";
import { useListeConcours } from "./scolarite";
import type { Audience, EntreeFaq, Niveau, Publication } from "./types";
import { aUnRole, useAuth } from "../contexte/Auth";

// ---------- Types (UC16 à UC20) ----------
export interface SaisiePublication {
  titre: string;
  contenu: string;
  imageUrl?: string;
  type: "ACTUALITE" | "EVENEMENT" | "ANNONCE";
  audience: Audience;
  parcoursId?: string;
  niveau?: Niveau;
  concoursId?: string;
}

export interface QuestionVisiteur {
  id: string;
  nom: string;
  email: string;
  sujet: string;
  message: string;
  reponse: string | null;
  statut: "NOUVELLE" | "REPONDUE" | "ARCHIVEE";
  poseeLe: string;
  reponduLe: string | null;
}

export type CibleCampagne = "ETUDIANTS" | "CANDIDATS_CONCOURS" | "ADMIS_CONCOURS";
export interface SaisieCible { cible: CibleCampagne; concoursId?: string; parcoursId?: string; niveau?: Niveau }

export interface Campagne {
  id: string;
  objet: string;
  message: string;
  cible: CibleCampagne;
  concoursId: string | null;
  parcoursId: string | null;
  niveau: Niveau | null;
  nbDestinataires: number;
  nbEnvoyes: number;
  nbEchecs: number;
  statut: "EN_COURS" | "TERMINEE" | "TERMINEE_AVEC_ERREURS";
  envoyeeLe: string;
}

// ---------- Requêtes ----------
export const usePublications = () => useQuery({ queryKey: ["com", "publications"], queryFn: () => api.get<Publication[]>("/communication/publications") });
export const useFaq = () => useQuery({ queryKey: ["com", "faq"], queryFn: () => api.get<EntreeFaq[]>("/communication/faq") });
export const useQuestions = (statut?: string) =>
  useQuery({ queryKey: ["com", "questions", statut ?? ""], queryFn: () => api.get<QuestionVisiteur[]>(`/communication/questions${qs({ statut })}`) });
export const useCampagnes = () => useQuery({ queryKey: ["com", "campagnes"], queryFn: () => api.get<Campagne[]>("/communication/campagnes") });

/**
 * Concours que l'on peut cibler. GET /api/concours est réservé à la scolarité : pour le seul rôle COMMUNICATION,
 * on se replie sur les concours ouverts de la vitrine publique.
 */
export function useConcoursCiblables() {
  const { utilisateur, universite } = useAuth();
  const scolarite = aUnRole(utilisateur?.role, ["SCOLARITE"]);
  const complet = useListeConcours(scolarite);
  const vitrine = useVitrine(scolarite ? undefined : universite?.slug);
  const liste = scolarite ? complet.data?.map((c) => ({ id: c.id, titre: c.titre })) : vitrine.data?.concours.map((c) => ({ id: c.id, titre: c.titre }));
  return { options: (liste ?? []).map((c) => ({ valeur: c.id, libelle: c.titre })), partiel: !scolarite };
}

// ---------- Actions ----------
export const creerPublication = (d: SaisiePublication) => api.post<Publication>("/communication/publications", d);
export const publierPublication = (id: string, epinglee: boolean) => api.post<Publication>(`/communication/publications/${id}/publier`, { epinglee });
export const depublierPublication = (id: string) => api.post<Publication>(`/communication/publications/${id}/depublier`);
export const supprimerPublication = (id: string) => api.delete(`/communication/publications/${id}`);

export const creerFaq = (d: { question: string; reponse: string; ordre?: number; publiee?: boolean }) => api.post<EntreeFaq>("/communication/faq", d);
export const modifierFaq = (id: string, d: Partial<Pick<EntreeFaq, "question" | "reponse" | "ordre" | "publiee">>) => api.patch<EntreeFaq>(`/communication/faq/${id}`, d);
export const supprimerFaq = (id: string) => api.delete(`/communication/faq/${id}`);

export const repondreQuestion = (id: string, reponse: string) => api.post<QuestionVisiteur>(`/communication/questions/${id}/reponse`, { reponse });
export const archiverQuestion = (id: string) => api.post<QuestionVisiteur>(`/communication/questions/${id}/archiver`);
export const questionVersFaq = (id: string) => api.post<EntreeFaq>(`/communication/questions/${id}/faq`);

export const compterDestinataires = (c: SaisieCible) => api.post<{ nombre: number }>("/communication/campagnes/compter", c);
export const envoyerCampagne = (d: SaisieCible & { objet: string; message: string }) => api.post<Campagne>("/communication/campagnes", d);

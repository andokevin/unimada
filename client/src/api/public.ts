import { useQuery } from "@tanstack/react-query";
import { api, qs } from "./client";
import type {
  ConcoursPublic, DocumentVerifie, DossierCandidature, ParcoursPublic, Publication, ReponseCandidature, Vitrine,
} from "./types";

// Requêtes de la vitrine publique (UC06, UC13). Les données changent peu : cache de 5 minutes.
const CINQ_MINUTES = 5 * 60_000;

export interface UniversiteAnnuaire {
  slug: string;
  sigle: string;
  nom: string;
  type: "PUBLIQUE" | "PRIVEE";
  adresse: string | null;
  logoUrl: string | null;
  presentation: string;
  concoursOuverts: number;
  fraisMin: number | null;
  prochaineCloture: string | null;
  mentions: string[];
}

export interface Annuaire {
  universites: UniversiteAnnuaire[];
  total: number;
  page: number;
  pages: number;
  parPage: number;
  indicateurs: { universites: number; publiques: number; privees: number; concoursOuverts: number };
  mentions: string[];
}

export type FiltresAnnuaire = { q?: string; type?: string; statut?: string; page?: string };

export const useAnnuaire = (f: FiltresAnnuaire) =>
  useQuery({
    queryKey: ["annuaire", f],
    queryFn: () => api.get<Annuaire>(`/public/universites${qs(f)}`),
    placeholderData: (precedent) => precedent, // garde la page affichée pendant le chargement de la suivante
    staleTime: 60_000,
  });

export const useVitrine = (slug: string | undefined) =>
  useQuery({
    queryKey: ["vitrine", slug],
    queryFn: () => api.get<Vitrine>(`/public/u/${slug}`),
    enabled: !!slug,
    staleTime: CINQ_MINUTES,
  });

export const useConcoursPublic = (slug: string, id: string) =>
  useQuery({ queryKey: ["vitrine", slug, "concours", id], queryFn: () => api.get<ConcoursPublic>(`/public/u/${slug}/concours/${id}`) });

export const useParcoursPublic = (slug: string, id: string) =>
  useQuery({
    queryKey: ["vitrine", slug, "parcours", id],
    queryFn: () => api.get<ParcoursPublic>(`/public/u/${slug}/parcours/${id}`),
    staleTime: CINQ_MINUTES,
  });

export const usePublicationPublique = (slug: string, id: string) =>
  useQuery({
    queryKey: ["vitrine", slug, "publication", id],
    queryFn: () => api.get<Publication>(`/public/u/${slug}/publications/${id}`),
    staleTime: CINQ_MINUTES,
  });

export const useVerification = (code: string | undefined) =>
  useQuery({
    queryKey: ["verifier", code],
    queryFn: () => api.get<DocumentVerifie>(`/public/verifier/${encodeURIComponent(code!)}`),
    enabled: !!code,
  });

export const deposerCandidature = (slug: string, concoursId: string, d: DossierCandidature) =>
  api.post<ReponseCandidature>(`/public/u/${slug}/concours/${concoursId}/candidatures`, d);

export const poserQuestion =(slug: string, d: { nom: string; email: string; sujet: string; message: string }) =>
  api.post<{ id: string }>(`/public/u/${slug}/questions`, d);

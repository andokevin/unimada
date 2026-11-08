import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, EVENEMENT_SESSION_EXPIREE, jeton } from "../api/client";
import type { ReponseConnexion, ReponseMoi, Role, UniversiteCourte, Utilisateur } from "../api/types";

interface ValeurAuth {
  utilisateur: Utilisateur | null;
  universite: UniversiteCourte | null;
  chargement: boolean;
  connecter: (email: string, motDePasse: string) => Promise<Utilisateur>;
  /** Ouvre une session à partir d'un jeton déjà reçu (ex. dépôt de candidature). */
  ouvrirSession: (jeton: string) => Promise<Utilisateur>;
  deconnecter: () => void;
  rafraichir: () => Promise<unknown>;
}

const ContexteAuth = createContext<ValeurAuth | null>(null);
const CLE_MOI = ["auth", "moi"] as const;

export function FournisseurAuth({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const requeteMoi = useQuery({
    queryKey: CLE_MOI,
    queryFn: () => api.get<ReponseMoi>("/auth/moi"),
    enabled: jeton.lire() !== null,
    staleTime: 5 * 60_000,
    retry: false,
  });

  const deconnecter = useCallback(() => {
    jeton.effacer();
    client.setQueryData(CLE_MOI, null);
    client.removeQueries({ predicate: (q) => q.queryKey[0] !== "auth" });
  }, [client]);

  useEffect(() => {
    window.addEventListener(EVENEMENT_SESSION_EXPIREE, deconnecter);
    return () => window.removeEventListener(EVENEMENT_SESSION_EXPIREE, deconnecter);
  }, [deconnecter]);

  const ouvrirSession = useCallback(async (nouveau: string) => {
    jeton.ecrire(nouveau);
    const moi = await client.fetchQuery({ queryKey: CLE_MOI, queryFn: () => api.get<ReponseMoi>("/auth/moi"), staleTime: 0 });
    return moi.utilisateur;
  }, [client]);

  const connecter = useCallback(async (email: string, motDePasse: string) => {
    const rep = await api.post<ReponseConnexion>("/auth/connexion", { email, motDePasse });
    return ouvrirSession(rep.jeton);
  }, [ouvrirSession]);

  const donnees = jeton.lire() ? requeteMoi.data ?? null : null;
  const valeur = useMemo<ValeurAuth>(() => ({
    utilisateur: donnees?.utilisateur ?? null,
    universite: donnees?.universite ?? null,
    chargement: jeton.lire() !== null && requeteMoi.isPending && requeteMoi.fetchStatus !== "idle",
    connecter,
    ouvrirSession,
    deconnecter,
    rafraichir: () => client.invalidateQueries({ queryKey: CLE_MOI }),
  }), [donnees, requeteMoi.isPending, requeteMoi.fetchStatus, connecter, ouvrirSession, deconnecter, client]);

  return <ContexteAuth.Provider value={valeur}>{children}</ContexteAuth.Provider>;
}

export function useAuth(): ValeurAuth {
  const v = useContext(ContexteAuth);
  if (!v) throw new Error("useAuth doit être utilisé dans <FournisseurAuth>");
  return v;
}

/** ADMIN_UNIV hérite des droits de SCOLARITE et de COMMUNICATION. */
export function aUnRole(role: Role | undefined, autorises: Role[]): boolean {
  if (!role) return false;
  if (autorises.includes(role)) return true;
  return role === "ADMIN_UNIV" && (autorises.includes("SCOLARITE") || autorises.includes("COMMUNICATION"));
}

/** Page d'arrivée après connexion, selon le rôle. */
export function accueilDuRole(role: Role): string {
  switch (role) {
    case "SUPER_ADMIN": return "/admin/universites";
    case "ADMIN_UNIV":
    case "SCOLARITE": return "/admin";
    case "COMMUNICATION": return "/admin/publications";
    case "CANDIDAT":
    case "ETUDIANT": return "/espace";
  }
}

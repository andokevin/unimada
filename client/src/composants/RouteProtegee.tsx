import type { ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { Role } from "../api/types";
import { accueilDuRole, aUnRole, useAuth } from "../contexte/Auth";
import { Chargement } from "./Chargement";

/**
 * Protège un groupe de routes : non connecté → /connexion (puis retour à la page demandée) ;
 * rôle non autorisé → page d'accueil de son propre rôle.
 */
export function RouteProtegee({ roles, children }: { roles: Role[]; children?: ReactNode }) {
  const { utilisateur, chargement } = useAuth();
  const location = useLocation();
  if (chargement) return <Chargement pleinePage />;
  if (!utilisateur) return <Navigate to="/connexion" replace state={{ depuis: location.pathname + location.search }} />;
  if (!aUnRole(utilisateur.role, roles)) return <Navigate to={accueilDuRole(utilisateur.role)} replace />;
  return <>{children ?? <Outlet />}</>;
}

import type { NextFunction, Request, Response } from "express";
import { AppError, Interdit, NonAutorise } from "../lib/erreurs.js";
import { lireJeton, type Role, type Session } from "../lib/securite.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      session?: Session;
    }
  }
}

// Lit le JWT « Authorization: Bearer … ». Refuse la requête s'il est absent ou invalide.
export function authentifier(req: Request, _res: Response, next: NextFunction) {
  const entete = req.headers.authorization ?? "";
  const jeton = entete.startsWith("Bearer ") ? entete.slice(7) : "";
  if (!jeton) return next(NonAutorise());
  try {
    req.session = lireJeton(jeton);
    next();
  } catch {
    next(NonAutorise("Session expirée, reconnectez-vous"));
  }
}

// RBAC : n'autorise que les rôles listés. ADMIN_UNIV hérite de SCOLARITE et COMMUNICATION.
export const autoriser = (...roles: Role[]) => (req: Request, _res: Response, next: NextFunction) => {
  if (!req.session) return next(NonAutorise());
  const r = req.session.role;
  // Jeton valide mais aucun espace choisi : 403 (pas 401), le front redirigera vers « Mes espaces »
  if (!r) return next(new AppError(403, "ESPACE_REQUIS", "Choisissez d'abord un espace"));
  const ok = roles.includes(r) || (r === "ADMIN_UNIV" && roles.some((x) => x === "SCOLARITE" || x === "COMMUNICATION"));
  next(ok ? undefined : Interdit());
};

// RG01 : l'université vient TOUJOURS du jeton, jamais d'un paramètre de la requête.
export function universiteDe(req: Request): string {
  const u = req.session?.universiteId;
  if (!u) throw Interdit("Aucune université associée à ce compte");
  return u;
}

export function sessionDe(req: Request): Session {
  if (!req.session) throw NonAutorise();
  return req.session;
}

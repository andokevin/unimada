// Middleware multitenant : exécute toute la suite de la requête dans le contexte de l'université (RLS).
import type { NextFunction, Request, Response } from "express";
import { eq } from "drizzle-orm";
import { dansTenant, db, universites, type Tenant } from "../db/index.js";
import { Introuvable } from "../lib/erreurs.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      universite?: { id: string; nom: string; sigle: string; slug: string };
    }
  }
}

// Lance next() dans le contexte du tenant ; la connexion est rendue au pool à la fin de la réponse.
function executer(tenant: Tenant, res: Response, next: NextFunction) {
  dansTenant(tenant, () => new Promise<void>((resolve) => {
    res.once("finish", resolve);
    res.once("close", resolve);
    next();
  })).catch(next);
}

// Back-office et espace candidat : le tenant vient du JETON (à placer après « authentifier »).
export function tenantDuJeton(req: Request, res: Response, next: NextFunction) {
  const s = req.session;
  if (!s) return next(Introuvable());
  executer(s.role === "SUPER_ADMIN" ? "SYSTEME" : s.universiteId ?? "", res, next);
}

// Vitrine publique : le tenant vient du SLUG de l'URL (/api/public/u/:slug/...). La table « universite »
// est le registre des tenants : elle n'est pas soumise à la RLS, on peut donc y résoudre le slug.
export async function tenantDuSlug(req: Request, res: Response, next: NextFunction) {
  try {
    const u = await dansTenant("SYSTEME", () =>
      db.query.universites.findFirst({ where: eq(universites.slug, req.params.slug) }));
    if (!u || u.statut !== "ACTIVE") throw Introuvable("Université introuvable"); // RG03
    req.universite = { id: u.id, nom: u.nom, sigle: u.sigle, slug: u.slug };
    executer(u.id, res, next);
  } catch (err) {
    next(err);
  }
}

// Traitements transverses explicitement autorisés (connexion, webhook Papi, vérification d'un document).
export function tenantSysteme(_req: Request, res: Response, next: NextFunction) {
  executer("SYSTEME", res, next);
}

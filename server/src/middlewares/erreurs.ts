import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../lib/erreurs.js";

// Gestionnaire d'erreurs centralisé : toute erreur devient une réponse JSON { code, message }.
export function gererErreurs(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) return res.status(err.statut).json({ code: err.code, message: err.message });
  if (err instanceof ZodError) {
    const premiere = err.issues[0];
    return res.status(400).json({
      code: "VALIDATION",
      message: `${premiere.path.join(".") || "données"} : ${premiere.message}`,
      details: err.issues,
    });
  }
  console.error(err);
  res.status(500).json({ code: "ERREUR_INTERNE", message: "Erreur interne, réessayez plus tard" });
}

// Permet d'écrire des contrôleurs async sans try/catch : l'erreur part au gestionnaire.
export const asyncH =
  (fn: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) =>
    fn(req, res).catch(next);

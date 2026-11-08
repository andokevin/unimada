import { Router } from "express";
import { z } from "zod";
import { authentifier, autoriser, sessionDe } from "../../middlewares/auth.js";
import { tenantDuJeton } from "../../middlewares/tenant.js";
import { asyncH } from "../../middlewares/erreurs.js";
import * as s from "./espace.service.js";

// Espace candidat / étudiant (« /api/moi »)
export const espaceRouter = Router();
espaceRouter.use(authentifier, autoriser("CANDIDAT", "ETUDIANT"), tenantDuJeton);

espaceRouter.get("/dossier", asyncH(async (req, res) => res.json(await s.dossier(sessionDe(req)))));
espaceRouter.get("/documents/:id", asyncH(async (req, res) => res.json(await s.document(sessionDe(req), req.params.id))));
espaceRouter.post("/inscriptions", asyncH(async (req, res) => {
  const d = z.object({
    candidatureId: z.string().uuid(), sexe: z.enum(["M", "F"]), lieuNaissance: z.string().min(2), nationalite: z.string().min(2),
    nomPere: z.string().optional(), nomMere: z.string().optional(), etablissementOrigine: z.string().min(2),
    adresse: z.string().min(5), contactUrgence: z.string().min(5),
  }).parse(req.body);
  res.status(201).json(await s.creerInscription(sessionDe(req), d));
}));
espaceRouter.get("/inscriptions/:id/fiche", asyncH(async (req, res) => res.json(await s.ficheInscription(sessionDe(req), req.params.id))));

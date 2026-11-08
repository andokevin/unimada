import { Router, type Response } from "express";
import multer from "multer";
import os from "node:os";
import { z } from "zod";
import { authentifier, autoriser, sessionDe, universiteDe } from "../../middlewares/auth.js";
import { tenantDuJeton } from "../../middlewares/tenant.js";
import { asyncH } from "../../middlewares/erreurs.js";
import { AppError } from "../../lib/erreurs.js";
import * as s from "./pieces.service.js";

// Réception des fichiers dans un dossier temporaire, taille limitée (RG27)
const upload = multer({ dest: os.tmpdir(), limits: { fileSize: s.TAILLE_MAX, files: 1 } });
const envoyerFichier = (res: Response, p: { chemin: string; typeMime: string; nomFichier: string }) => {
  res.setHeader("Content-Type", p.typeMime);
  res.setHeader("Content-Disposition", `inline; filename="${encodeURIComponent(p.nomFichier)}"`);
  res.sendFile(p.chemin);
};

// Candidat / étudiant : « /api/moi/pieces »
export const mesPiecesRouter = Router();
mesPiecesRouter.use(authentifier, autoriser("CANDIDAT", "ETUDIANT"), tenantDuJeton);
const depotSchema = z.object({
  type: z.enum(["ACTE_NAISSANCE", "CIN", "RELEVE_NOTES_BAC", "DIPLOME_BAC", "PHOTO_IDENTITE", "FICHE_INSCRIPTION_SIGNEE"]),
  candidatureId: z.string().uuid().optional(), inscriptionId: z.string().uuid().optional(),
}).refine((d) => Boolean(d.candidatureId) !== Boolean(d.inscriptionId), "Indiquez la candidature OU l'inscription");

mesPiecesRouter.post("/", (req, res, next) => upload.single("fichier")(req, res, (err) =>
  next(err?.code === "LIMIT_FILE_SIZE" ? new AppError(413, "FICHIER_TROP_GROS", "Fichier trop gros (5 Mo maximum)") : err)),
asyncH(async (req, res) => {
  if (!req.file) throw new AppError(400, "FICHIER_MANQUANT", "Aucun fichier reçu (champ « fichier »)");
  const d = depotSchema.parse(req.body);
  res.status(201).json(await s.deposer(sessionDe(req), d, d.type, req.file));
}));
mesPiecesRouter.get("/", asyncH(async (req, res) => res.json(await s.mesPieces(sessionDe(req)))));
mesPiecesRouter.get("/:id/fichier", asyncH(async (req, res) => envoyerFichier(res, await s.fichier(sessionDe(req), req.params.id))));

// Scolarité : contrôle des pièces d'une candidature
export const controlePiecesRouter = Router();
controlePiecesRouter.use(authentifier, autoriser("SCOLARITE"), tenantDuJeton);
controlePiecesRouter.get("/candidatures/:cid", asyncH(async (req, res) =>
  res.json(await s.piecesDeLaCandidature(universiteDe(req), req.params.cid))));
controlePiecesRouter.get("/:id/fichier", asyncH(async (req, res) => envoyerFichier(res, await s.fichier(sessionDe(req), req.params.id))));
controlePiecesRouter.post("/:id/decision", asyncH(async (req, res) => {
  const d = z.object({ statut: z.enum(["VALIDEE", "REFUSEE"]), motif: z.string().optional() }).parse(req.body);
  res.json(await s.deciderPiece(universiteDe(req), req.params.id, d.statut, d.motif));
}));

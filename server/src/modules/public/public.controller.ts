import { Router, type Request } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { asyncH } from "../../middlewares/erreurs.js";
import { tenantDuSlug, tenantSysteme } from "../../middlewares/tenant.js";
import * as s from "./public.service.js";
import { cheminImagePublique } from "../../lib/images.js";

export const publicRouter = Router();
const univ = (req: Request) => req.universite!; // fixée par tenantDuSlug

// UC13 — un document se vérifie par son code secret, sans connaître l'université : contexte système
publicRouter.get("/verifier/:code", tenantSysteme, asyncH(async (req, res) => res.json(await s.verifierDocument(req.params.code))));

// Annuaire des universités actives (page d'accueil) : contexte système, lecture seule.
const annuaireSchema = z.object({
  q: z.string().max(100).optional(),
  type: z.enum(["PUBLIQUE", "PRIVEE"]).optional(),
  statut: z.enum(["ouverts"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
});
publicRouter.get("/universites", tenantSysteme, asyncH(async (req, res) => res.json(await s.annuaire(annuaireSchema.parse(req.query)))));

// Photos publiques (publications, parcours). Ne sert QUE {UPLOAD_DIR}/<universiteId>/public/<uuid>.webp :
// noms validés par regex (aucune traversée de répertoire), les pièces justificatives (dossier privé) sont inaccessibles.
publicRouter.get("/images/:universiteId/:fichier", (req, res) => {
  const chemin = cheminImagePublique(req.params.universiteId, req.params.fichier);
  const introuvable = () => res.status(404).json({ code: "INTROUVABLE", message: "Image introuvable" });
  if (!chemin) return introuvable();
  res.sendFile(chemin, {
    dotfiles: "deny",
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=31536000, immutable", // le nom (uuid) change à chaque nouvelle image
      "Cross-Origin-Resource-Policy": "cross-origin", // affichable même si le front est sur un autre domaine
    },
  }, (err) => { if (err && !res.headersSent) introuvable(); });
});

// Toutes les routes de la vitrine : le tenant est l'université du slug (multitenant)
publicRouter.use("/u/:slug", tenantDuSlug);

// UC06
publicRouter.get("/u/:slug", asyncH(async (req, res) => res.json(await s.vitrine(univ(req)))));
publicRouter.get("/u/:slug/concours/:id", asyncH(async (req, res) => res.json(await s.concoursPublic(univ(req), req.params.id))));
publicRouter.get("/u/:slug/parcours/:id", asyncH(async (req, res) => res.json(await s.parcoursPublic(univ(req), req.params.id))));
publicRouter.get("/u/:slug/publications/:id", asyncH(async (req, res) => res.json(await s.publicationPublique(univ(req), req.params.id))));

// UC07
const candidatureSchema = z.object({
  nom: z.string().min(1), prenom: z.string().min(1), dateNaissance: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  email: z.string().email(), telephone: z.string().regex(/^0(32|33|34|37|38)\d{7}$/, "numéro malgache 03X XX XXX XX"),
  motDePasse: z.string().min(8, "8 caractères minimum"), serieBac: z.string().min(1),
  anneeBac: z.coerce.number().int().min(1990).max(2100),
});
publicRouter.post("/u/:slug/concours/:id/candidatures", asyncH(async (req, res) =>
  res.status(201).json(await s.deposerCandidature(univ(req), req.params.id, candidatureSchema.parse(req.body)))));

// UC19 — RG24 : 5 questions par heure et par adresse IP
const limiteurQuestions = rateLimit({
  windowMs: 60 * 60_000, limit: 5, standardHeaders: true, legacyHeaders: false,
  message: { code: "TROP_DE_QUESTIONS", message: "Réessayez plus tard" },
});
publicRouter.post("/u/:slug/questions", limiteurQuestions, asyncH(async (req, res) => {
  const d = z.object({
    nom: z.string().min(2).max(100), email: z.string().email(), sujet: z.string().min(3).max(150),
    message: z.string().min(10).max(2000),
  }).parse(req.body);
  res.status(201).json(await s.poserQuestion(univ(req), d));
}));

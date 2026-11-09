import { Router } from "express";
import { z } from "zod";
import { authentifier, autoriser, universiteDe } from "../../middlewares/auth.js";
import { tenantDuJeton } from "../../middlewares/tenant.js";
import { asyncH } from "../../middlewares/erreurs.js";
import { fichierRecu, recevoirImage } from "../../lib/images.js";
import * as s from "./administration.service.js";

export const adminRouter = Router();
adminRouter.use(authentifier, tenantDuJeton); // multitenant : contexte RLS de l'université du jeton

// ---------- UC02 : SUPER_ADMIN ----------
const universiteSchema = z.object({
  nom: z.string().min(3), sigle: z.string().min(2).max(20),
  slug: z.string().regex(/^[a-z0-9-]{2,50}$/, "lettres minuscules, chiffres et tirets"),
  type: z.enum(["PUBLIQUE", "PRIVEE"]), emailContact: z.string().email().optional(),
  admin: z.object({ nom: z.string().min(1), prenom: z.string().min(1), email: z.string().email() }),
});
adminRouter.get("/universites", autoriser("SUPER_ADMIN"), asyncH(async (_req, res) => res.json(await s.listerUniversites())));
adminRouter.post("/universites", autoriser("SUPER_ADMIN"), asyncH(async (req, res) =>
  res.status(201).json(await s.creerUniversite(universiteSchema.parse(req.body)))));
adminRouter.patch("/universites/:id/statut", autoriser("SUPER_ADMIN"), asyncH(async (req, res) => {
  const { statut } = z.object({ statut: z.enum(["ACTIVE", "SUSPENDUE"]) }).parse(req.body);
  res.json(await s.changerStatutUniversite(req.params.id, statut));
}));

// ---------- UC03 : paramétrage (lecture ouverte au personnel, écriture ADMIN_UNIV) ----------
adminRouter.get("/structure", autoriser("SCOLARITE", "COMMUNICATION"), asyncH(async (req, res) =>
  res.json(await s.structure(universiteDe(req)))));
adminRouter.patch("/universite", autoriser("ADMIN_UNIV"), asyncH(async (req, res) => {
  const d = z.object({
    nom: z.string().min(3).optional(), presentation: z.string().optional(), emailContact: z.string().email().optional(),
    telephoneContact: z.string().optional(), logoUrl: z.string().url().optional().or(z.literal("")),
    historique: z.string().optional(), anneeFondation: z.coerce.number().int().min(1800).max(2100).optional(),
    adresse: z.string().optional(), siteWeb: z.string().url().optional().or(z.literal("")),
  }).parse(req.body);
  res.json(await s.modifierUniversite(universiteDe(req), d));
}));
adminRouter.post("/mentions", autoriser("ADMIN_UNIV"), asyncH(async (req, res) => {
  const d = z.object({ code: z.string().min(1).max(20), nom: z.string().min(2), description: z.string().optional() }).parse(req.body);
  res.status(201).json(await s.creerMention(universiteDe(req), d));
}));
const infosParcours = { description: z.string().optional(), debouches: z.string().optional(), conditionsAdmission: z.string().optional() };
adminRouter.patch("/mentions/:id", autoriser("ADMIN_UNIV"), asyncH(async (req, res) => {
  const d = z.object({ nom: z.string().min(2).optional(), description: z.string().optional() }).parse(req.body);
  res.json(await s.modifierMention(universiteDe(req), req.params.id, d));
}));
adminRouter.patch("/parcours/:id", autoriser("ADMIN_UNIV"), asyncH(async (req, res) => {
  const d = z.object({ nom: z.string().min(2).optional(), ...infosParcours }).parse(req.body);
  res.json(await s.modifierParcours(universiteDe(req), req.params.id, d));
}));
adminRouter.post("/parcours", autoriser("ADMIN_UNIV"), asyncH(async (req, res) => {
  const d = z.object({ mentionId: z.string().uuid(), code: z.string().min(1).max(20), nom: z.string().min(2), ...infosParcours }).parse(req.body);
  res.status(201).json(await s.creerParcours(universiteDe(req), d));
}));
adminRouter.delete("/parcours/:id", autoriser("ADMIN_UNIV"), asyncH(async (req, res) => {
  await s.supprimerParcours(universiteDe(req), req.params.id);
  res.status(204).end();
}));
// Photo du parcours (multipart, champ « image » : JPEG, PNG ou WebP ≤ 3 Mo → WebP 1200 px)
adminRouter.post("/parcours/:id/image", autoriser("ADMIN_UNIV"), recevoirImage, asyncH(async (req, res) =>
  res.json(await s.definirImageParcours(universiteDe(req), req.params.id, fichierRecu(req)))));
adminRouter.delete("/parcours/:id/image", autoriser("ADMIN_UNIV"), asyncH(async (req, res) =>
  res.json(await s.retirerImageParcours(universiteDe(req), req.params.id))));

// ---------- UC04 : personnel ----------
adminRouter.get("/personnel", autoriser("ADMIN_UNIV"), asyncH(async (req, res) => res.json(await s.listerPersonnel(universiteDe(req)))));
adminRouter.post("/personnel", autoriser("ADMIN_UNIV"), asyncH(async (req, res) => {
  const d = z.object({
    nom: z.string().min(1), prenom: z.string().min(1), email: z.string().email(), role: z.enum(["SCOLARITE", "COMMUNICATION"]),
  }).parse(req.body);
  res.status(201).json(await s.creerPersonnel(universiteDe(req), d));
}));
adminRouter.patch("/personnel/:id", autoriser("ADMIN_UNIV"), asyncH(async (req, res) => {
  const { actif } = z.object({ actif: z.boolean() }).parse(req.body);
  res.json(await s.changerActivation(universiteDe(req), req.params.id, actif));
}));

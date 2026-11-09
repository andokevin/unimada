import { Router } from "express";
import { z } from "zod";
import { authentifier, autoriser, sessionDe, universiteDe } from "../../middlewares/auth.js";
import { tenantDuJeton } from "../../middlewares/tenant.js";
import { asyncH } from "../../middlewares/erreurs.js";
import * as s from "./concours.service.js";

export const concoursRouter = Router();
// La liste des concours sert aussi à la communication (cibler les candidats / admis d'un concours, UC16 et UC17).
// Déclarée AVANT le filtre SCOLARITE ci-dessous, qui protège toutes les autres routes.
concoursRouter.get("/", authentifier, autoriser("SCOLARITE", "COMMUNICATION"), tenantDuJeton,
  asyncH(async (req, res) => res.json(await s.lister(universiteDe(req)))));
concoursRouter.use(authentifier, autoriser("SCOLARITE"), tenantDuJeton);

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "format AAAA-MM-JJ");
const concoursSchema = z.object({
  titre: z.string().min(3), description: z.string().optional(), parcoursId: z.string().uuid(),
  niveau: z.enum(["L1", "L3", "M1"]), anneeUniversitaire: z.string().regex(/^\d{4}-\d{4}$/, "format 2026-2027"),
  nbPlaces: z.coerce.number().int().positive(), dateOuverture: date, dateCloture: date, dateEpreuve: date,
  fraisConcours: z.coerce.number().int(), fraisInscription: z.coerce.number().int(),
});

concoursRouter.get("/:id", asyncH(async (req, res) => res.json(await s.obtenir(universiteDe(req), req.params.id))));
concoursRouter.post("/", asyncH(async (req, res) => res.status(201).json(await s.creer(universiteDe(req), concoursSchema.parse(req.body)))));
concoursRouter.put("/:id", asyncH(async (req, res) => res.json(await s.modifier(universiteDe(req), req.params.id, concoursSchema.parse(req.body)))));
concoursRouter.post("/:id/publier", asyncH(async (req, res) => res.json(await s.changerStatut(universiteDe(req), req.params.id, "publier"))));
concoursRouter.post("/:id/cloturer", asyncH(async (req, res) => res.json(await s.changerStatut(universiteDe(req), req.params.id, "cloturer"))));

// UC10
concoursRouter.get("/:id/candidatures", asyncH(async (req, res) =>
  res.json(await s.candidaturesDuConcours(universiteDe(req), req.params.id, req.query.statut as string | undefined))));
concoursRouter.post("/candidatures/:cid/decision", asyncH(async (req, res) => {
  const d = z.object({ decision: z.enum(["VALIDEE", "REJETEE"]), motif: z.string().optional() }).parse(req.body);
  res.json(await s.decider(universiteDe(req), req.params.cid, d.decision, d.motif));
}));
concoursRouter.put("/:id/notes", asyncH(async (req, res) => {
  const notes = z.array(z.object({
    candidatureId: z.string().uuid(), note: z.number().min(0).max(20).nullable(),
  })).parse(req.body.notes);
  res.json(await s.saisirNotes(universiteDe(req), req.params.id, notes));
}));
concoursRouter.post("/:id/resultats", asyncH(async (req, res) =>
  res.json(await s.publierResultats(universiteDe(req), sessionDe(req).id, req.params.id))));

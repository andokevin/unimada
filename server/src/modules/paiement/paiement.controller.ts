import { Router } from "express";
import { z } from "zod";
import { authentifier, autoriser, sessionDe } from "../../middlewares/auth.js";
import { tenantDuJeton, tenantSysteme } from "../../middlewares/tenant.js";
import { asyncH } from "../../middlewares/erreurs.js";
import * as s from "./paiement.service.js";

export const paiementRouter = Router();

// UC09 — route PUBLIQUE appelée par Papi. On répond 200 dès que la notification est authentifiée et traitée.
// Le paiement n'est connu que par son id : contexte système, mais la requête est authentifiée par 2 secrets.
paiementRouter.post("/notification", tenantSysteme, asyncH(async (req, res) => {
  await s.recevoirNotification(req.query, req.body);
  res.status(200).json({ recu: true });
}));

// UC08 — réservé au candidat / étudiant propriétaire
paiementRouter.use(authentifier, autoriser("CANDIDAT", "ETUDIANT"), tenantDuJeton);
const cibleSchema = z.union([
  z.object({ candidatureId: z.string().uuid() }),
  z.object({ inscriptionId: z.string().uuid() }),
]);
paiementRouter.post("/", asyncH(async (req, res) =>
  res.status(201).json(await s.demanderPaiement(sessionDe(req), cibleSchema.parse(req.body)))));
paiementRouter.post("/:id/retour", asyncH(async (req, res) => {
  await s.signalerRetour(sessionDe(req), req.params.id);
  res.status(204).end();
}));
paiementRouter.get("/:id", asyncH(async (req, res) => res.json(await s.statut(sessionDe(req), req.params.id))));

import { Router } from "express";
import { z } from "zod";
import { authentifier, autoriser, sessionDe, universiteDe } from "../../middlewares/auth.js";
import { tenantDuJeton } from "../../middlewares/tenant.js";
import { asyncH } from "../../middlewares/erreurs.js";
import * as s from "./gestion.service.js";
import * as personnes from "./personnes.service.js";
import { Introuvable } from "../../lib/erreurs.js";

export const gestionRouter = Router();
gestionRouter.use(authentifier, autoriser("SCOLARITE"), tenantDuJeton);

const filtres = z.object({
  concoursId: z.string().uuid().optional(), statut: z.string().optional(), parcoursId: z.string().uuid().optional(),
  niveau: z.string().optional(), annee: z.string().optional(), q: z.string().optional(),
});

// UC14
gestionRouter.get("/tableau-de-bord", asyncH(async (req, res) => res.json(await s.indicateurs(universiteDe(req)))));
gestionRouter.get("/paiements", asyncH(async (req, res) => {
  const f = z.object({ statut: z.string().optional(), objet: z.string().optional(), du: z.string().optional(), au: z.string().optional() })
    .parse(req.query);
  res.json(await s.listerPaiements(universiteDe(req), f));
}));
gestionRouter.post("/paiements/:id/rembourse", asyncH(async (req, res) => res.json(await s.marquerRembourse(universiteDe(req), req.params.id))));

// UC22 — fiche complète d'un candidat / étudiant (consultation journalisée)
gestionRouter.get("/personnes/:utilisateurId", asyncH(async (req, res) => {
  const id = z.string().uuid().safeParse(req.params.utilisateurId);
  if (!id.success) throw Introuvable("Personne introuvable"); // même message qu'une personne inexistante
  res.json(await personnes.fichePersonne(universiteDe(req), sessionDe(req).id, id.data));
}));

// UC15
gestionRouter.get("/listes/candidats", asyncH(async (req, res) => res.json(await s.listeCandidats(universiteDe(req), filtres.parse(req.query)))));
gestionRouter.get("/listes/etudiants", asyncH(async (req, res) => res.json(await s.listeEtudiants(universiteDe(req), filtres.parse(req.query)))));
gestionRouter.get("/listes/:liste/export", asyncH(async (req, res) => {
  const liste = z.enum(["candidats", "etudiants"]).parse(req.params.liste).toUpperCase() as "CANDIDATS" | "ETUDIANTS";
  const format = z.enum(["xlsx", "csv"]).parse(req.query.format ?? "xlsx").toUpperCase() as "XLSX" | "CSV";
  const { format: _, ...reste } = req.query;
  const f = await s.exporter(universiteDe(req), sessionDe(req).id, liste, format, filtres.parse(reste));
  res.setHeader("Content-Type", f.type);
  res.setHeader("Content-Disposition", `attachment; filename="${f.nom}"`);
  res.send(f.contenu);
}));

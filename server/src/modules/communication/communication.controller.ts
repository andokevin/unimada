import { Router } from "express";
import { z } from "zod";
import { authentifier, autoriser, sessionDe, universiteDe } from "../../middlewares/auth.js";
import { tenantDuJeton } from "../../middlewares/tenant.js";
import { asyncH } from "../../middlewares/erreurs.js";
import { fichierRecu, recevoirImage } from "../../lib/images.js";
import * as s from "./communication.service.js";

export const communicationRouter = Router();
communicationRouter.use(authentifier, tenantDuJeton);
const COM = autoriser("COMMUNICATION");
const niveau = z.enum(["L1", "L2", "L3", "M1", "M2"]);

// UC16 — publications
const publicationSchema = z.object({
  titre: z.string().min(3).max(200), contenu: z.string().min(1), imageUrl: z.string().url().optional().or(z.literal("")),
  type: z.enum(["ACTUALITE", "EVENEMENT", "ANNONCE"]), audience: z.enum(["PUBLIC", "ETUDIANTS", "CANDIDATS"]),
  parcoursId: z.string().uuid().optional(), niveau: niveau.optional(), concoursId: z.string().uuid().optional(),
});
communicationRouter.get("/publications", COM, asyncH(async (req, res) => res.json(await s.listerPublications(universiteDe(req)))));
communicationRouter.post("/publications", COM, asyncH(async (req, res) =>
  res.status(201).json(await s.creerPublication(universiteDe(req), sessionDe(req).id, publicationSchema.parse(req.body)))));
communicationRouter.post("/publications/:id/publier", COM, asyncH(async (req, res) =>
  res.json(await s.changerPublication(universiteDe(req), req.params.id, "publier", Boolean(req.body?.epinglee)))));
communicationRouter.post("/publications/:id/depublier", COM, asyncH(async (req, res) =>
  res.json(await s.changerPublication(universiteDe(req), req.params.id, "depublier"))));
communicationRouter.delete("/publications/:id", COM, asyncH(async (req, res) => {
  await s.supprimerPublication(universiteDe(req), req.params.id);
  res.status(204).end();
}));
// Photo de la publication (multipart, champ « image » : JPEG, PNG ou WebP ≤ 3 Mo → WebP 1200 px)
communicationRouter.post("/publications/:id/image", COM, recevoirImage, asyncH(async (req, res) =>
  res.json(await s.definirImagePublication(universiteDe(req), req.params.id, fichierRecu(req)))));
communicationRouter.delete("/publications/:id/image", COM, asyncH(async (req, res) =>
  res.json(await s.retirerImagePublication(universiteDe(req), req.params.id))));

// UC18 — FAQ
const faqSchema = z.object({ question: z.string().min(5).max(255), reponse: z.string().min(2), ordre: z.coerce.number().int().optional(), publiee: z.boolean().optional() });
communicationRouter.get("/faq", COM, asyncH(async (req, res) => res.json(await s.listerFaq(universiteDe(req)))));
communicationRouter.post("/faq", COM, asyncH(async (req, res) => res.status(201).json(await s.creerFaq(universiteDe(req), faqSchema.parse(req.body)))));
communicationRouter.patch("/faq/:id", COM, asyncH(async (req, res) => res.json(await s.modifierFaq(universiteDe(req), req.params.id, faqSchema.partial().parse(req.body)))));
communicationRouter.delete("/faq/:id", COM, asyncH(async (req, res) => {
  await s.supprimerFaq(universiteDe(req), req.params.id);
  res.status(204).end();
}));

// UC20 — questions des visiteurs
communicationRouter.get("/questions", COM, asyncH(async (req, res) => res.json(await s.listerQuestions(universiteDe(req), req.query.statut as string | undefined))));
communicationRouter.post("/questions/:id/reponse", COM, asyncH(async (req, res) => {
  const { reponse } = z.object({ reponse: z.string().min(2) }).parse(req.body);
  res.json(await s.repondre(universiteDe(req), sessionDe(req).id, req.params.id, reponse));
}));
communicationRouter.post("/questions/:id/archiver", COM, asyncH(async (req, res) => res.json(await s.archiver(universiteDe(req), req.params.id))));
communicationRouter.post("/questions/:id/faq", COM, asyncH(async (req, res) => res.status(201).json(await s.versFaq(universiteDe(req), req.params.id))));

// UC17 — emails groupés (communication ET scolarité)
const COM_SCO = autoriser("COMMUNICATION", "SCOLARITE");
const cibleSchema = z.object({
  cible: z.enum(["ETUDIANTS", "CANDIDATS_CONCOURS", "ADMIS_CONCOURS"]), concoursId: z.string().uuid().optional(),
  parcoursId: z.string().uuid().optional(), niveau: niveau.optional(),
});
communicationRouter.get("/campagnes", COM_SCO, asyncH(async (req, res) => res.json(await s.listerCampagnes(universiteDe(req)))));
communicationRouter.post("/campagnes/compter", COM_SCO, asyncH(async (req, res) =>
  res.json({ nombre: (await s.destinataires(universiteDe(req), cibleSchema.parse(req.body))).length })));
communicationRouter.post("/campagnes", COM_SCO, asyncH(async (req, res) => {
  const d = cibleSchema.extend({ objet: z.string().min(3).max(200), message: z.string().min(5) }).parse(req.body);
  res.status(201).json(await s.envoyerCampagne(universiteDe(req), sessionDe(req).id, d));
}));

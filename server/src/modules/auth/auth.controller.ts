import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { asyncH } from "../../middlewares/erreurs.js";
import { authentifier, sessionDe } from "../../middlewares/auth.js";
import { tenantDuJeton, tenantSysteme } from "../../middlewares/tenant.js";
import * as service from "./auth.service.js";

export const authRouter = Router();

// 5 échecs de connexion en 15 minutes par adresse IP → blocage temporaire (UC01, 3a)
const limiteur = rateLimit({
  windowMs: 15 * 60_000, limit: 5, skipSuccessfulRequests: true, standardHeaders: true, legacyHeaders: false,
  message: { code: "TROP_DE_TENTATIVES", message: "Trop de tentatives, réessayez dans 15 minutes" },
});

const connexionSchema = z.object({ email: z.string().email(), motDePasse: z.string().min(1) });

// La connexion cherche l'email dans toutes les universités : contexte système (lecture seule de l'utilisateur)
authRouter.post("/connexion", limiteur, tenantSysteme, asyncH(async (req, res) => {
  const { email, motDePasse } = connexionSchema.parse(req.body);
  res.json(await service.connecter(email, motDePasse));
}));

authRouter.get("/moi", authentifier, tenantDuJeton, asyncH(async (req, res) => {
  res.json(await service.moi(sessionDe(req).id));
}));

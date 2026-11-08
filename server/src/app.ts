// Application Express : middlewares globaux + montage des modules (architecture n-tiers, BCE).
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { gererErreurs } from "./middlewares/erreurs.js";
import { adminRouter } from "./modules/administration/administration.controller.js";
import { authRouter } from "./modules/auth/auth.controller.js";
import { communicationRouter } from "./modules/communication/communication.controller.js";
import { concoursRouter } from "./modules/concours/concours.controller.js";
import { espaceRouter } from "./modules/espace/espace.controller.js";
import { gestionRouter } from "./modules/gestion/gestion.controller.js";
import { paiementRouter } from "./modules/paiement/paiement.controller.js";
import { controlePiecesRouter, mesPiecesRouter } from "./modules/pieces/pieces.controller.js";
import { publicRouter } from "./modules/public/public.controller.js";

export const app = express();
app.set("trust proxy", 1); // derrière Nginx : la vraie IP du client sert au limiteur de requêtes
app.use(helmet());
app.use(cors({ origin: env.FRONT_URL }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/sante", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", authRouter);           // UC01
app.use("/api/public", publicRouter);       // UC06, UC07, UC13, UC19 (sans connexion)
app.use("/api/admin", adminRouter);         // UC02, UC03, UC04
app.use("/api/concours", concoursRouter);   // UC05, UC10
app.use("/api/paiements", paiementRouter);  // UC08, UC09
app.use("/api/moi/pieces", mesPiecesRouter); // UC21 (avant /api/moi)
app.use("/api/moi", espaceRouter);          // UC11, UC12
app.use("/api/pieces", controlePiecesRouter); // UC10 : contrôle des pièces par la scolarité
app.use("/api/gestion", gestionRouter);     // UC14, UC15
app.use("/api/communication", communicationRouter); // UC16, UC17, UC18, UC20

app.use((_req, res) => res.status(404).json({ code: "INTROUVABLE", message: "Route inconnue" }));
app.use(gererErreurs);

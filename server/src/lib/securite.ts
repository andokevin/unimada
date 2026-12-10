import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export type Role = "SUPER_ADMIN" | "ADMIN_UNIV" | "SCOLARITE" | "COMMUNICATION" | "CANDIDAT" | "ETUDIANT";
export type Session = { id: string; role: Role | null; universiteId: string | null };

export const signerJeton = (s: Session) => jwt.sign(s, env.JWT_SECRET, { expiresIn: "24h" });
export const lireJeton = (jeton: string) => jwt.verify(jeton, env.JWT_SECRET) as Session;

// RG19 : on ne stocke que l'empreinte des secrets
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const correspondAEmpreinte = (recu: string, empreinte: string) => {
  const a = Buffer.from(sha256(recu), "hex");
  const b = Buffer.from(empreinte, "hex");
  return a.length === b.length && timingSafeEqual(a, b); // comparaison à temps constant
};
export const secretAleatoire = (octets = 32) => randomBytes(octets).toString("base64url");

// Code de vérification public d'un document (RG17) : 10 caractères sans ambiguïté (pas de 0/O, 1/I)
export const codeVerification = () => {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from(randomBytes(10), (b) => alphabet[b % alphabet.length]).join("");
};

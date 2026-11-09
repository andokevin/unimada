// Images PUBLIQUES (photos des publications et des parcours) : redimensionnées et converties en WebP pour des
// pages légères en 3G. Rangées dans {UPLOAD_DIR}/<universiteId>/public/<uuid>.webp, séparées des pièces
// justificatives (dossier privé {UPLOAD_DIR}/<universiteId>/), qui ne sont JAMAIS servies publiquement.
import { randomUUID } from "node:crypto";
import { mkdir, unlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { NextFunction, Request, Response } from "express";
import multer from "multer";
import sharp from "sharp";
import { env } from "../config/env.js";
import { AppError, RegleMetier } from "./erreurs.js";

export const TYPES_IMAGE = ["image/jpeg", "image/png", "image/webp"];
export const TAILLE_MAX_IMAGE = 3 * 1024 * 1024; // à l'envoi
const LARGEUR_MAX = 1200;
const QUALITE_WEBP = 80;
export const PREFIXE_URL = "/api/public/images";

// Noms acceptés : uniquement des uuid (aucun « .. » ni « / » possible → pas de traversée de répertoire)
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export const NOM_IMAGE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$/;

type Fichier = { path: string; mimetype: string; size: number };

/** Dossier public d'une université (chemin absolu). */
export const dossierPublic = (universiteId: string) => path.resolve(env.UPLOAD_DIR, universiteId, "public");

/** Réception multipart du champ « image » (un seul fichier, 3 Mo max) avec une erreur 413 lisible. */
const multerImage = multer({ dest: os.tmpdir(), limits: { fileSize: TAILLE_MAX_IMAGE, files: 1 } });
export function recevoirImage(req: Request, res: Response, next: NextFunction) {
  multerImage.single("image")(req, res, (err: unknown) => {
    const code = (err as { code?: string } | undefined)?.code;
    next(code === "LIMIT_FILE_SIZE" ? new AppError(413, "IMAGE_TROP_GROSSE", "Image trop lourde (3 Mo maximum)") : err);
  });
}

export function fichierRecu(req: Request): Fichier {
  if (!req.file) throw new AppError(400, "IMAGE_MANQUANTE", "Aucune image reçue (champ « image »)");
  return req.file;
}

/**
 * Vérifie, redimensionne (1200 px de large au plus) et convertit en WebP qualité 80.
 * Le fichier temporaire est TOUJOURS supprimé. Renvoie l'URL publique relative.
 */
export async function enregistrerImagePublique(universiteId: string, f: Fichier): Promise<string> {
  try {
    if (!TYPES_IMAGE.includes(f.mimetype)) throw RegleMetier("Format refusé : JPEG, PNG ou WebP uniquement");
    if (f.size > TAILLE_MAX_IMAGE) throw new AppError(413, "IMAGE_TROP_GROSSE", "Image trop lourde (3 Mo maximum)");
    const dossier = dossierPublic(universiteId);
    await mkdir(dossier, { recursive: true });
    const nom = `${randomUUID()}.webp`;
    try {
      // sharp décode réellement le fichier : un faux « image/png » est refusé ici. rotate() applique l'orientation EXIF.
      await sharp(f.path).rotate()
        .resize({ width: LARGEUR_MAX, withoutEnlargement: true })
        .webp({ quality: QUALITE_WEBP })
        .toFile(path.join(dossier, nom));
    } catch {
      throw RegleMetier("Ce fichier n'est pas une image lisible");
    }
    return `${PREFIXE_URL}/${universiteId}/${nom}`;
  } finally {
    await unlink(f.path).catch(() => undefined);
  }
}

/** Supprime le fichier d'une image téléversée (une URL externe est simplement ignorée). */
export async function supprimerImagePublique(url: string | null | undefined): Promise<void> {
  const m = url ? new RegExp(`^${PREFIXE_URL}/([^/]+)/([^/]+)$`).exec(url) : null;
  if (!m || !UUID.test(m[1]) || !NOM_IMAGE.test(m[2])) return;
  await unlink(path.join(dossierPublic(m[1]), m[2])).catch(() => undefined);
}

/** Chemin absolu d'une image publique, ou null si le nom est invalide (aucun accès hors du dossier « public »). */
export function cheminImagePublique(universiteId: string, fichier: string): string | null {
  if (!UUID.test(universiteId) || !NOM_IMAGE.test(fichier)) return null;
  const base = dossierPublic(universiteId);
  const chemin = path.resolve(base, fichier);
  return chemin.startsWith(base + path.sep) ? chemin : null;
}

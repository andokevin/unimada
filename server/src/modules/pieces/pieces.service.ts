// UC21 Déposer des pièces justificatives (candidature et inscription) + contrôle par la scolarité (UC10)
import { copyFile, mkdir, rename, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { candidatures, concours, db, inscriptions, piecesJustificatives } from "../../db/index.js";
import { env } from "../../config/env.js";
import { Introuvable, RegleMetier } from "../../lib/erreurs.js";
import type { Session } from "../../lib/securite.js";

export type TypePiece = "ACTE_NAISSANCE" | "CIN" | "RELEVE_NOTES_BAC" | "DIPLOME_BAC" | "PHOTO_IDENTITE" | "FICHE_INSCRIPTION_SIGNEE";
// RG26 : pièces OBLIGATOIRES selon le dossier
export const PIECES_CANDIDATURE: TypePiece[] = ["ACTE_NAISSANCE", "CIN", "RELEVE_NOTES_BAC", "DIPLOME_BAC"];
export const PIECES_INSCRIPTION: TypePiece[] = ["PHOTO_IDENTITE", "FICHE_INSCRIPTION_SIGNEE"];
// RG27 : formats et taille acceptés
export const TYPES_MIME = ["application/pdf", "image/jpeg", "image/png"];
export const TAILLE_MAX = 5 * 1024 * 1024;

type Fichier = { path: string; originalname: string; mimetype: string; size: number };

// rename() échoue (EXDEV) quand le dossier temporaire et uploads/ sont sur des disques différents (ex. WSL) :
// on copie alors le fichier puis on supprime l'original.
async function deplacer(source: string, destination: string) {
  try {
    await rename(source, destination);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EXDEV") throw e;
    await copyFile(source, destination);
    await unlink(source);
  }
}

// Le dossier (candidature OU inscription) doit appartenir à l'utilisateur et être encore modifiable
async function dossierModifiable(session: Session, cible: { candidatureId?: string; inscriptionId?: string }, type: TypePiece) {
  if (cible.candidatureId) {
    if (!PIECES_CANDIDATURE.includes(type)) throw RegleMetier("Cette pièce ne concerne pas la candidature");
    const c = await db.query.candidatures.findFirst({
      where: and(eq(candidatures.id, cible.candidatureId), eq(candidatures.candidatId, session.id)) });
    if (!c) throw Introuvable("Candidature introuvable");
    if (!["EN_ATTENTE_PAIEMENT", "PAYEE"].includes(c.statut)) throw RegleMetier("Le dossier a déjà été examiné : dépôt impossible");
    return { candidatureId: c.id, inscriptionId: null };
  }
  if (!PIECES_INSCRIPTION.includes(type)) throw RegleMetier("Cette pièce ne concerne pas l'inscription");
  const i = await db.query.inscriptions.findFirst({
    where: and(eq(inscriptions.id, cible.inscriptionId!), eq(inscriptions.etudiantId, session.id)) });
  if (!i) throw Introuvable("Inscription introuvable");
  if (i.statut !== "EN_ATTENTE_PAIEMENT") throw RegleMetier("L'inscription est déjà validée : dépôt impossible");
  return { candidatureId: null, inscriptionId: i.id };
}

export async function deposer(session: Session, cible: { candidatureId?: string; inscriptionId?: string }, type: TypePiece, f: Fichier) {
  try {
    if (!TYPES_MIME.includes(f.mimetype)) throw RegleMetier("Format refusé : PDF, JPG ou PNG uniquement");
    const d = await dossierModifiable(session, cible, type);
    const universiteId = session.universiteId!;
    // Rangement par université (multitenant) : uploads/<universiteId>/<uuid>.<ext>
    const dossier = path.resolve(env.UPLOAD_DIR, universiteId);
    await mkdir(dossier, { recursive: true });
    const destination = path.join(dossier, `${randomUUID()}${path.extname(f.originalname).toLowerCase()}`);
    await deplacer(f.path, destination);
    // Une pièce du même type remplace l'ancienne (on garde un seul exemplaire par type et par dossier)
    const filtre = d.candidatureId ? eq(piecesJustificatives.candidatureId, d.candidatureId) : eq(piecesJustificatives.inscriptionId, d.inscriptionId!);
    const anciennes = await db.delete(piecesJustificatives).where(and(filtre, eq(piecesJustificatives.type, type))).returning();
    for (const a of anciennes) await unlink(a.chemin).catch(() => undefined);
    const [p] = await db.insert(piecesJustificatives).values({
      universiteId, proprietaireId: session.id, ...d, type, nomFichier: f.originalname.slice(0, 200),
      typeMime: f.mimetype, taille: f.size, chemin: destination,
    }).returning();
    return sansChemin(p);
  } catch (err) {
    await unlink(f.path).catch(() => undefined); // le fichier temporaire ne doit jamais rester
    throw err;
  }
}

export const sansChemin = (p: typeof piecesJustificatives.$inferSelect) => {
  const { chemin: _, ...reste } = p;
  return reste;
};

export async function mesPieces(session: Session) {
  const ps = await db.select().from(piecesJustificatives).where(eq(piecesJustificatives.proprietaireId, session.id))
    .orderBy(asc(piecesJustificatives.type));
  return ps.map(sansChemin);
}

// Téléchargement : le propriétaire, ou la scolarité de la même université (la RLS filtre déjà par université)
export async function fichier(session: Session, id: string) {
  const p = await db.query.piecesJustificatives.findFirst({ where: eq(piecesJustificatives.id, id) });
  const estPersonnel = session.role === "SCOLARITE" || session.role === "ADMIN_UNIV";
  if (!p || (!estPersonnel && p.proprietaireId !== session.id) || p.universiteId !== session.universiteId) throw Introuvable("Pièce introuvable");
  return p;
}

// ---------- Contrôle par la scolarité ----------
export async function piecesDeLaCandidature(universiteId: string, candidatureId: string) {
  const [c] = await db.select({ id: candidatures.id }).from(candidatures).innerJoin(concours, eq(candidatures.concoursId, concours.id))
    .where(and(eq(candidatures.id, candidatureId), eq(concours.universiteId, universiteId)));
  if (!c) throw Introuvable("Candidature introuvable");
  const ps = await db.select().from(piecesJustificatives).where(eq(piecesJustificatives.candidatureId, c.id)).orderBy(asc(piecesJustificatives.type));
  return { pieces: ps.map(sansChemin), manquantes: PIECES_CANDIDATURE.filter((t) => !ps.some((p) => p.type === t)) };
}

export async function deciderPiece(universiteId: string, id: string, statut: "VALIDEE" | "REFUSEE", motif?: string) {
  if (statut === "REFUSEE" && !motif) throw RegleMetier("Le motif du refus est obligatoire");
  const [p] = await db.update(piecesJustificatives).set({ statut, motifRefus: statut === "REFUSEE" ? motif : null })
    .where(and(eq(piecesJustificatives.id, id), eq(piecesJustificatives.universiteId, universiteId))).returning();
  if (!p) throw Introuvable("Pièce introuvable");
  return sansChemin(p);
}

// RG26 : un dossier n'est complet que si toutes les pièces obligatoires sont déposées et aucune n'est refusée
export async function verifierDossierComplet(candidatureId: string | null, inscriptionId: string | null) {
  const attendues = candidatureId ? PIECES_CANDIDATURE : PIECES_INSCRIPTION;
  const ps = await db.select().from(piecesJustificatives).where(candidatureId
    ? eq(piecesJustificatives.candidatureId, candidatureId) : eq(piecesJustificatives.inscriptionId, inscriptionId!));
  const manquantes = attendues.filter((t) => !ps.some((p) => p.type === t && p.statut !== "REFUSEE"));
  if (manquantes.length) throw RegleMetier(`Dossier incomplet : pièce(s) manquante(s) ou refusée(s) : ${manquantes.join(", ")}`);
}

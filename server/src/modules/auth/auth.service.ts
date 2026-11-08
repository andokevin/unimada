// UC01 — S'authentifier
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, universites, utilisateurs } from "../../db/index.js";
import { AppError, Interdit, Introuvable } from "../../lib/erreurs.js";
import { signerJeton, type Session } from "../../lib/securite.js";

export function profilPublic(u: typeof utilisateurs.$inferSelect) {
  const { motDePasseHash: _, ...reste } = u;
  return reste;
}

export async function connecter(email: string, motDePasse: string) {
  const [u] = await db.select().from(utilisateurs).where(eq(utilisateurs.email, email.toLowerCase().trim()));
  // Même message si l'email n'existe pas ou si le mot de passe est faux : on ne renseigne pas un attaquant.
  if (!u || !(await bcrypt.compare(motDePasse, u.motDePasseHash))) {
    throw new AppError(401, "IDENTIFIANTS", "Email ou mot de passe incorrect");
  }
  if (!u.actif) throw Interdit("Ce compte est désactivé");
  if (u.universiteId) {
    const [univ] = await db.select().from(universites).where(eq(universites.id, u.universiteId));
    if (univ?.statut !== "ACTIVE") throw Interdit("L'université de ce compte est suspendue"); // RG03
  }
  return ouvrirSession(u);
}

export function ouvrirSession(u: typeof utilisateurs.$inferSelect) {
  const session: Session = { id: u.id, role: u.role, universiteId: u.universiteId };
  return { jeton: signerJeton(session), utilisateur: profilPublic(u) };
}

export async function moi(id: string) {
  const u = await db.query.utilisateurs.findFirst({ where: eq(utilisateurs.id, id) });
  if (!u) throw Introuvable();
  const univ = u.universiteId
    ? await db.query.universites.findFirst({ where: eq(universites.id, u.universiteId) })
    : null;
  return { utilisateur: profilPublic(u), universite: univ ? { id: univ.id, nom: univ.nom, sigle: univ.sigle, slug: univ.slug } : null };
}

export const hacher = (mdp: string) => bcrypt.hash(mdp, 10);

// UC01 — S'authentifier (+ #4 : espaces = adhésions de l'utilisateur)
import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { db, membres, universites, utilisateurs } from "../../db/index.js";
import { AppError, Interdit, Introuvable } from "../../lib/erreurs.js";
import { signerJeton, type Role, type Session } from "../../lib/securite.js";

type Utilisateur = typeof utilisateurs.$inferSelect;
/** L'espace mis dans le jeton. universiteId est null pour le super-admin. */
export type EspaceSession = { universiteId: string | null; role: Role };

export function profilPublic(u: Utilisateur) {
  const { motDePasseHash: _, ...reste } = u;
  return reste;
}

// Adhésions utilisables : membre actif, dans une université ACTIVE (RG03)
async function espacesUtilisables(utilisateurId: string) {
  return db.select({ universiteId: membres.universiteId, role: membres.role })
    .from(membres)
    .innerJoin(universites, eq(membres.universiteId, universites.id))
    .where(and(eq(membres.utilisateurId, utilisateurId), eq(membres.actif, true), eq(universites.statut, "ACTIVE")));
}

export async function connecter(email: string, motDePasse: string) {
  const [u] = await db.select().from(utilisateurs).where(eq(utilisateurs.email, email.toLowerCase().trim()));
  // Même message si l'email n'existe pas ou si le mot de passe est faux : on ne renseigne pas un attaquant.
  if (!u || !(await bcrypt.compare(motDePasse, u.motDePasseHash))) {
    throw new AppError(401, "IDENTIFIANTS", "Email ou mot de passe incorrect");
  }
  if (!u.actif) throw Interdit("Ce compte est désactivé");
  if (u.superAdmin) return ouvrirSession(u, { universiteId: null, role: "SUPER_ADMIN" });

  // Une seule adhésion utilisable → on y entre directement. Zéro ou plusieurs → jeton sans espace (choix en #16).
  const espaces = await espacesUtilisables(u.id);
  return ouvrirSession(u, espaces.length === 1 ? espaces[0] : null);
}

export function ouvrirSession(u: Utilisateur, espace: EspaceSession | null) {
  const session: Session = { id: u.id, role: espace?.role ?? null, universiteId: espace?.universiteId ?? null };
  return { jeton: signerJeton(session), utilisateur: profilPublic(u), espace };
}

// GET /auth/espaces : mes adhésions actives, avec de quoi afficher une carte par université.
// Les universités suspendues sont listées (statutUniversite) pour que le front les grise.
export async function listerEspaces(utilisateurId: string) {
  return db.select({
    universiteId: universites.id, nom: universites.nom, sigle: universites.sigle, slug: universites.slug,
    logoUrl: universites.logoUrl, statutUniversite: universites.statut, role: membres.role,
  }).from(membres)
    .innerJoin(universites, eq(membres.universiteId, universites.id))
    .where(and(eq(membres.utilisateurId, utilisateurId), eq(membres.actif, true)));
}

// POST /auth/espace : universiteId vient du navigateur, mais on VÉRIFIE l'adhésion avant de signer
// le jeton ; ensuite l'université revient du jeton, comme le veut RG01.
export async function choisirEspace(utilisateurId: string, universiteId: string) {
  const u = await db.query.utilisateurs.findFirst({ where: eq(utilisateurs.id, utilisateurId) });
  if (!u || !u.actif) throw Interdit("Ce compte est désactivé");
  const espace = (await espacesUtilisables(utilisateurId)).find((e) => e.universiteId === universiteId);
  // Même réponse pour « pas membre » et « université suspendue » : 403 dans les deux cas
  if (!espace) throw Interdit("Vous n'avez pas accès à cet espace");
  return ouvrirSession(u, espace);
}

export async function moi(session: Session) {
  const u = await db.query.utilisateurs.findFirst({ where: eq(utilisateurs.id, session.id) });
  if (!u) throw Introuvable();
  const univ = session.universiteId
    ? await db.query.universites.findFirst({ where: eq(universites.id, session.universiteId) })
    : null;
  return {
    // Compatibilité front jusqu'à #16 : le front route selon utilisateur.role → on y met le rôle de l'espace actif
    utilisateur: { ...profilPublic(u), role: session.role ?? u.role },
    universite: univ ? { id: univ.id, nom: univ.nom, sigle: univ.sigle, slug: univ.slug } : null,
    espace: session.role ? { universiteId: session.universiteId, role: session.role } : null,
  };
}

export const hacher = (mdp: string) => bcrypt.hash(mdp, 10);

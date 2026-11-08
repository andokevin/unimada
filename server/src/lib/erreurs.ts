// Erreur métier : convertie en réponse JSON { code, message } par le gestionnaire d'erreurs.
export class AppError extends Error {
  constructor(public statut: number, public code: string, message: string) {
    super(message);
  }
}

export const NonAutorise = (m = "Authentification requise") => new AppError(401, "NON_AUTORISE", m);
export const Interdit = (m = "Accès refusé") => new AppError(403, "INTERDIT", m);
export const Introuvable = (m = "Ressource introuvable") => new AppError(404, "INTROUVABLE", m);
export const Conflit = (m: string) => new AppError(409, "CONFLIT", m);
export const RegleMetier = (m: string) => new AppError(422, "REGLE_METIER", m);

// Code PostgreSQL 23505 = violation d'unicité
export const estDoublon = (err: unknown) =>
  typeof err === "object" && err !== null && (err as { code?: string }).code === "23505";

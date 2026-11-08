// Types partagés du contrat API (docs/API.md). Complétés au fil des issues.
export type Role = "SUPER_ADMIN" | "ADMIN_UNIV" | "SCOLARITE" | "COMMUNICATION" | "CANDIDAT" | "ETUDIANT";

export interface Utilisateur {
  id: string;
  universiteId: string | null;
  nom: string;
  prenom: string;
  email: string;
  telephone: string | null;
  dateNaissance: string | null;
  role: Role;
  actif: boolean;
  creeLe: string;
}

export interface UniversiteCourte {
  id: string;
  nom: string;
  sigle: string;
  slug: string;
}

export interface ReponseMoi {
  utilisateur: Utilisateur;
  universite: UniversiteCourte | null;
}

export interface ReponseConnexion {
  jeton: string;
  utilisateur: Utilisateur;
}

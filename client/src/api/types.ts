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

// ---------- Public (vitrine) ----------
export type Niveau = "L1" | "L2" | "L3" | "M1" | "M2";
export type StatutConcours = "BROUILLON" | "OUVERT" | "CLOS" | "RESULTATS_PUBLIES";
export type TypePublication = "ACTUALITE" | "EVENEMENT" | "ANNONCE" | "RESULTAT_CONCOURS";
export type Audience = "PUBLIC" | "ETUDIANTS" | "CANDIDATS";

export interface UniversitePublique {
  id: string;
  nom: string;
  sigle: string;
  slug: string;
  type: "PUBLIQUE" | "PRIVEE";
  presentation: string;
  emailContact: string | null;
  telephoneContact: string | null;
  logoUrl: string | null;
  historique?: string;
  anneeFondation?: number | null;
  adresse?: string | null;
  siteWeb?: string | null;
}

export interface FormationVitrine {
  id: string; // id du parcours
  code: string;
  parcours: string;
  description?: string;
  mention: string;
  mentionDescription?: string;
}

/** Concours tel que listé (vitrine ou page parcours). */
export interface ConcoursResume {
  id: string;
  titre: string;
  niveau: Niveau;
  anneeUniversitaire: string;
  nbPlaces: number;
  dateOuverture: string;
  dateCloture: string;
  dateEpreuve: string;
  fraisConcours: number;
  parcours?: string;
  description?: string;
}

export interface ConcoursPublic extends ConcoursResume {
  parcoursId: string;
  fraisInscription: number;
  statut: StatutConcours;
  mention: string;
  parcours: string;
  description: string;
  inscriptionsOuvertes: boolean;
}

export interface Publication {
  id: string;
  titre: string;
  contenu: string;
  imageUrl: string | null;
  type: TypePublication;
  audience: Audience;
  concoursId: string | null;
  parcoursId: string | null;
  niveau: Niveau | null;
  epinglee: boolean;
  statut: "BROUILLON" | "PUBLIEE";
  publieeLe: string | null;
  creeLe: string;
}

export interface EntreeFaq {
  id: string;
  question: string;
  reponse: string;
  ordre: number;
  publiee: boolean;
}

export interface Vitrine {
  universite: UniversitePublique;
  formations: FormationVitrine[];
  concours: ConcoursResume[];
  publications: Publication[];
  faq: EntreeFaq[];
}

export interface ParcoursPublic {
  id: string;
  mentionId: string;
  code: string;
  nom: string;
  description: string;
  debouches: string;
  conditionsAdmission: string;
  mention: string;
  mentionDescription: string;
  concours: ConcoursResume[];
}

export interface DocumentVerifie {
  type: "RECU" | "CERTIFICAT_SCOLARITE";
  numero: string;
  emisLe: string;
  nom: string;
  prenom: string;
  universite: string;
  sigle: string;
}

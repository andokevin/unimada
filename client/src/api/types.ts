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
  imageUrl?: string | null;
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
  imageUrl?: string | null;
  mention: string;
  mentionDescription: string;
  concours: ConcoursResume[];
}

// ---------- Candidature, pièces, paiement ----------
export type StatutCandidature = "EN_ATTENTE_PAIEMENT" | "PAYEE" | "VALIDEE" | "REJETEE" | "ADMIS" | "LISTE_ATTENTE" | "NON_ADMIS";

export interface Candidature {
  id: string;
  concoursId: string;
  candidatId: string;
  numeroDossier: string;
  serieBac: string;
  anneeBac: number;
  note: string | null;
  rang: number | null;
  motifRejet: string | null;
  statut: StatutCandidature;
  deposeLe: string;
}

export interface DossierCandidature {
  nom: string;
  prenom: string;
  dateNaissance: string;
  email: string;
  telephone: string;
  motDePasse: string;
  serieBac: string;
  anneeBac: number;
}

export interface ReponseCandidature {
  candidature: Candidature;
  jeton: string;
  utilisateur: Utilisateur;
}

export type TypePiece = "ACTE_NAISSANCE" | "CIN" | "RELEVE_NOTES_BAC" | "DIPLOME_BAC" | "PHOTO_IDENTITE" | "FICHE_INSCRIPTION_SIGNEE";
export type StatutPiece = "DEPOSEE" | "VALIDEE" | "REFUSEE";

export interface PieceJustificative {
  id: string;
  universiteId: string;
  proprietaireId: string;
  candidatureId: string | null;
  inscriptionId: string | null;
  type: TypePiece;
  nomFichier: string;
  typeMime: string;
  taille: number;
  statut: StatutPiece;
  motifRefus: string | null;
  deposeLe: string;
}

/** Le dossier auquel se rattache un paiement ou une pièce : candidature OU inscription. */
export type CibleDossier = { candidatureId: string } | { inscriptionId: string };

export type StatutPaiement = "EN_ATTENTE" | "REUSSI" | "ECHOUE" | "ANOMALIE" | "REMBOURSE";

export interface DemandePaiement {
  paiementId: string;
  url: string;
  montant: number;
}

export interface EtatPaiement {
  id: string;
  statut: StatutPaiement;
  objet: "FRAIS_CONCOURS" | "FRAIS_INSCRIPTION";
  montant: number;
  methode: string | null;
  erreur: string | null;
  recuId: string | null;
  candidatureId: string | null;
  inscriptionId: string | null;
}

// ---------- Espace candidat / étudiant ----------
export interface CandidatureEspace {
  id: string;
  numeroDossier: string;
  statut: StatutCandidature;
  rang: number | null;
  motifRejet: string | null;
  deposeLe: string;
  concoursId: string;
  concours: string;
  statutConcours: StatutConcours;
  fraisConcours: number;
  fraisInscription: number;
  dateEpreuve: string;
}

export interface Inscription {
  id: string;
  universiteId: string;
  candidatureId: string;
  etudiantId: string;
  parcoursId: string;
  niveau: Niveau;
  anneeUniversitaire: string;
  matricule: string | null;
  sexe: "M" | "F";
  lieuNaissance: string;
  nationalite: string;
  nomPere: string | null;
  nomMere: string | null;
  etablissementOrigine: string;
  adresse: string;
  contactUrgence: string;
  statut: "EN_ATTENTE_PAIEMENT" | "VALIDEE" | "ANNULEE";
  creeLe: string;
  valideeLe: string | null;
}

export interface InscriptionEspace extends Inscription {
  parcours: string;
}

export interface PaiementEspace {
  id: string;
  objet: "FRAIS_CONCOURS" | "FRAIS_INSCRIPTION";
  montant: number;
  statut: StatutPaiement;
  methode: string | null;
  creeLe: string;
  confirmeLe: string | null;
}

export interface DocumentEspace {
  id: string;
  type: "RECU" | "CERTIFICAT_SCOLARITE";
  numero: string;
  codeVerification: string;
  paiementId: string | null;
  inscriptionId: string | null;
  emisLe: string;
}

export interface Dossier {
  utilisateur: Utilisateur;
  universite: { nom: string; sigle: string; slug: string } | null;
  candidatures: CandidatureEspace[];
  inscriptions: InscriptionEspace[];
  paiements: PaiementEspace[];
  documents: DocumentEspace[];
  pieces: PieceJustificative[];
  publications: Publication[];
}

export interface DocumentDetail extends DocumentEspace {
  titulaire: { nom: string; prenom: string; dateNaissance: string | null };
  universite: string;
  sigle: string;
  paiement: { montant: number; objet: PaiementEspace["objet"]; methode: string | null; confirmeLe: string | null; reference: string | null } | null;
  inscription: { matricule: string | null; niveau: Niveau; anneeUniversitaire: string; parcours: string } | null;
}

export interface FicheInscriptionDonnees extends Inscription {
  parcours: string;
  universite: string;
  sigle: string;
  etudiant: Utilisateur;
}

export interface SaisieFicheInscription {
  candidatureId: string;
  sexe: "M" | "F";
  lieuNaissance: string;
  nationalite: string;
  nomPere?: string;
  nomMere?: string;
  etablissementOrigine: string;
  adresse: string;
  contactUrgence: string;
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

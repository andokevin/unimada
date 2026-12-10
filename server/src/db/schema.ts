// UniMada — schéma de données Drizzle ORM (voir diagramme 06-classes-conception-globale).
// RG01 : chaque table métier porte universiteId (isolation entre universités).
import { sql } from "drizzle-orm";
import {
  pgTable, pgEnum, uuid, text, integer, boolean, timestamp, date, numeric, jsonb, uniqueIndex, index,
} from "drizzle-orm/pg-core";

export const typeUniversite = pgEnum("type_universite", ["PUBLIQUE", "PRIVEE"]);
export const statutUniversite = pgEnum("statut_universite", ["ACTIVE", "SUSPENDUE"]);
export const role = pgEnum("role", ["SUPER_ADMIN", "ADMIN_UNIV", "SCOLARITE", "COMMUNICATION", "CANDIDAT", "ETUDIANT"]);
export const niveau = pgEnum("niveau", ["L1", "L2", "L3", "M1", "M2"]);
export const statutConcours = pgEnum("statut_concours", ["BROUILLON", "OUVERT", "CLOS", "RESULTATS_PUBLIES"]);
export const statutCandidature = pgEnum("statut_candidature",
  ["EN_ATTENTE_PAIEMENT", "PAYEE", "VALIDEE", "REJETEE", "ADMIS", "LISTE_ATTENTE", "NON_ADMIS"]);
export const statutInscription = pgEnum("statut_inscription", ["EN_ATTENTE_PAIEMENT", "VALIDEE", "ANNULEE"]);
export const objetPaiement = pgEnum("objet_paiement", ["FRAIS_CONCOURS", "FRAIS_INSCRIPTION"]);
export const statutPaiement = pgEnum("statut_paiement", ["EN_ATTENTE", "REUSSI", "ECHOUE", "ANOMALIE", "REMBOURSE"]);
export const methodePaiement = pgEnum("methode_paiement", ["MVOLA", "ORANGE_MONEY", "AIRTEL_MONEY", "CARTE"]);
export const typeDocument = pgEnum("type_document", ["RECU", "CERTIFICAT_SCOLARITE"]);
export const typePublication = pgEnum("type_publication", ["ACTUALITE", "EVENEMENT", "ANNONCE", "RESULTAT_CONCOURS"]);
export const audience = pgEnum("audience", ["PUBLIC", "ETUDIANTS", "CANDIDATS"]);
export const statutPublication = pgEnum("statut_publication", ["BROUILLON", "PUBLIEE"]);
export const statutQuestion = pgEnum("statut_question", ["NOUVELLE", "REPONDUE", "ARCHIVEE"]);
export const cibleCampagne = pgEnum("cible_campagne", ["ETUDIANTS", "CANDIDATS_CONCOURS", "ADMIS_CONCOURS"]);
export const statutCampagne = pgEnum("statut_campagne", ["EN_COURS", "TERMINEE", "TERMINEE_AVEC_ERREURS"]);
export const typeListe = pgEnum("type_liste", ["CANDIDATS", "ETUDIANTS"]);
export const formatExport = pgEnum("format_export", ["XLSX", "CSV"]);
export const typePiece = pgEnum("type_piece",
  ["ACTE_NAISSANCE", "CIN", "RELEVE_NOTES_BAC", "DIPLOME_BAC", "PHOTO_IDENTITE", "FICHE_INSCRIPTION_SIGNEE"]);
export const statutPiece = pgEnum("statut_piece", ["DEPOSEE", "VALIDEE", "REFUSEE"]);

const id = (table: string) => uuid(`${table}_id`).primaryKey().defaultRandom();
const creeLe = (colonne: string) => timestamp(colonne, { withTimezone: true }).notNull().defaultNow();

export const universites = pgTable("universite", {
  id: id("universite"),
  nom: text("universite_nom").notNull(),
  sigle: text("universite_sigle").notNull(),
  slug: text("universite_slug").notNull().unique(),
  type: typeUniversite("universite_type").notNull().default("PRIVEE"),
  presentation: text("universite_presentation").notNull().default(""),
  emailContact: text("universite_email_contact"),
  telephoneContact: text("universite_telephone_contact"),
  logoUrl: text("universite_logo_url"),
  historique: text("universite_historique").notNull().default(""),
  anneeFondation: integer("universite_annee_fondation"),
  adresse: text("universite_adresse"),
  siteWeb: text("universite_site_web"),
  statut: statutUniversite("universite_statut").notNull().default("ACTIVE"),
  creeLe: creeLe("universite_cree_le"),
});


export const utilisateurs = pgTable("utilisateur", {
  id: id("utilisateur"),
  universiteId: uuid("universite_id").references(() => universites.id), // null pour le SUPER_ADMIN
  superAdmin : boolean ("utilisateur_super_admin").notNull().default(false),
  nom: text("utilisateur_nom").notNull(),
  prenom: text("utilisateur_prenom").notNull(),
  email: text("utilisateur_email").notNull().unique(),
  telephone: text("utilisateur_telephone"),
  dateNaissance: date("utilisateur_date_naissance"),
  motDePasseHash: text("utilisateur_mot_de_passe_hash").notNull(),
  role: role("utilisateur_role").notNull(),
  actif: boolean("utilisateur_actif").notNull().default(true),
  creeLe: creeLe("utilisateur_cree_le"),
}, (t) => [index("utilisateur_univ_role").on(t.universiteId, t.role)]);

export const membres = pgTable("membre",  {
  id: id("membre"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  utilisateurId: uuid("utilisateur_id").notNull().references(() => utilisateurs.id),
  role: role("membre_role").notNull(),
  actif: boolean("membre_actif").notNull().default(true),
  creeLe: creeLe("membre_cree_le"),
},(t) => [
  uniqueIndex("membre_utilisateur_universite").on(t.utilisateurId, t.universiteId), // un seul rôle par université + RLS (#2)
  index("membre_univ_role").on(t.universiteId, t.role),
]);

export const mentions = pgTable("mention", {
  id: id("mention"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id, { onDelete: "cascade" }),
  code: text("mention_code").notNull(),
  nom: text("mention_nom").notNull(),
  description: text("mention_description").notNull().default(""),
}, (t) => [uniqueIndex("mention_univ_code").on(t.universiteId, t.code)]);

export const parcours = pgTable("parcours", {
  id: id("parcours"),
  mentionId: uuid("mention_id").notNull().references(() => mentions.id, { onDelete: "cascade" }),
  code: text("parcours_code").notNull(),
  nom: text("parcours_nom").notNull(),
  description: text("parcours_description").notNull().default(""),
  debouches: text("parcours_debouches").notNull().default(""),
  conditionsAdmission: text("parcours_conditions_admission").notNull().default(""),
  imageUrl: text("parcours_image_url"), // photo téléversée (WebP), servie par /api/public/images
}, (t) => [uniqueIndex("parcours_mention_code").on(t.mentionId, t.code)]);

export const concours = pgTable("concours", {
  id: id("concours"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  parcoursId: uuid("parcours_id").notNull().references(() => parcours.id),
  titre: text("concours_titre").notNull(),
  description: text("concours_description").notNull().default(""),
  niveau: niveau("concours_niveau").notNull(),
  anneeUniversitaire: text("concours_annee_universitaire").notNull(),
  nbPlaces: integer("concours_nb_places").notNull(),
  dateOuverture: date("concours_date_ouverture").notNull(),
  dateCloture: date("concours_date_cloture").notNull(),
  dateEpreuve: date("concours_date_epreuve").notNull(),
  fraisConcours: integer("concours_frais_concours").notNull(),
  fraisInscription: integer("concours_frais_inscription").notNull(),
  statut: statutConcours("concours_statut").notNull().default("BROUILLON"),
  creeLe: creeLe("concours_cree_le"),
}, (t) => [index("concours_univ_statut").on(t.universiteId, t.statut)]);

export const candidatures = pgTable("candidature", {
  id: id("candidature"),
  concoursId: uuid("concours_id").notNull().references(() => concours.id),
  candidatId: uuid("candidat_id").notNull().references(() => utilisateurs.id),
  numeroDossier: text("candidature_numero_dossier").notNull().unique(),
  serieBac: text("candidature_serie_bac").notNull(),
  anneeBac: integer("candidature_annee_bac").notNull(),
  note: numeric("candidature_note", { precision: 4, scale: 2 }),
  rang: integer("candidature_rang"),
  motifRejet: text("candidature_motif_rejet"),
  statut: statutCandidature("candidature_statut").notNull().default("EN_ATTENTE_PAIEMENT"),
  deposeLe: creeLe("candidature_depose_le"),
}, (t) => [uniqueIndex("candidature_unique").on(t.concoursId, t.candidatId)]); // RG07

export const inscriptions = pgTable("inscription", {
  id: id("inscription"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  candidatureId: uuid("candidature_id").notNull().unique().references(() => candidatures.id), // RG10
  etudiantId: uuid("etudiant_id").notNull().references(() => utilisateurs.id),
  parcoursId: uuid("parcours_id").notNull().references(() => parcours.id),
  niveau: niveau("inscription_niveau").notNull(),
  anneeUniversitaire: text("inscription_annee_universitaire").notNull(),
  matricule: text("inscription_matricule"),
  sexe: text("inscription_sexe").notNull(),
  lieuNaissance: text("inscription_lieu_naissance").notNull(),
  nationalite: text("inscription_nationalite").notNull(),
  nomPere: text("inscription_nom_pere"),
  nomMere: text("inscription_nom_mere"),
  etablissementOrigine: text("inscription_etablissement_origine").notNull(),
  adresse: text("inscription_adresse").notNull(),
  contactUrgence: text("inscription_contact_urgence").notNull(),
  statut: statutInscription("inscription_statut").notNull().default("EN_ATTENTE_PAIEMENT"),
  creeLe: creeLe("inscription_cree_le"),
  valideeLe: timestamp("inscription_validee_le", { withTimezone: true }),
}, (t) => [uniqueIndex("inscription_matricule").on(t.universiteId, t.matricule)]); // RG11

export const paiements = pgTable("paiement", {
  id: id("paiement"), // = reference envoyée à Papi
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  utilisateurId: uuid("utilisateur_id").notNull().references(() => utilisateurs.id),
  objet: objetPaiement("paiement_objet").notNull(),
  candidatureId: uuid("candidature_id").references(() => candidatures.id),
  inscriptionId: uuid("inscription_id").references(() => inscriptions.id),
  montant: integer("paiement_montant").notNull(), // Ariary, calculé par le serveur (RG12)
  statut: statutPaiement("paiement_statut").notNull().default("EN_ATTENTE"),
  jetonHash: text("paiement_jeton_hash").notNull(), // SHA-256 du jeton de l'URL de notification (RG19)
  notificationTokenHash: text("paiement_notification_token_hash"),
  urlPaiement: text("paiement_url"),
  visiteLe: timestamp("paiement_visite_le", { withTimezone: true }),
  referenceExterne: text("paiement_reference_externe").unique(), // paymentReference de Papi (RG14)
  methode: methodePaiement("paiement_methode"),
  montantRecu: integer("paiement_montant_recu"),
  erreur: text("paiement_erreur"),
  creeLe: creeLe("paiement_cree_le"),
  confirmeLe: timestamp("paiement_confirme_le", { withTimezone: true }),
}, (t) => [
  index("paiement_univ_statut").on(t.universiteId, t.statut),
  // RG14 : un seul paiement EN_ATTENTE par candidature / par inscription (deux clics simultanés → un seul lien)
  uniqueIndex("paiement_un_en_attente_candidature").on(t.candidatureId).where(sql`paiement_statut = 'EN_ATTENTE'`),
  uniqueIndex("paiement_un_en_attente_inscription").on(t.inscriptionId).where(sql`paiement_statut = 'EN_ATTENTE'`),
]);

export const documents = pgTable("document", {
  id: id("document"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  titulaireId: uuid("titulaire_id").notNull().references(() => utilisateurs.id),
  type: typeDocument("document_type").notNull(),
  numero: text("document_numero").notNull(),
  codeVerification: text("document_code_verification").notNull().unique(),
  paiementId: uuid("paiement_id").references(() => paiements.id),
  inscriptionId: uuid("inscription_id").references(() => inscriptions.id),
  emisLe: creeLe("document_emis_le"),
});

export const publications = pgTable("publication", {
  id: id("publication"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  auteurId: uuid("auteur_id").notNull().references(() => utilisateurs.id),
  titre: text("publication_titre").notNull(),
  contenu: text("publication_contenu").notNull(),
  imageUrl: text("publication_image_url"),
  type: typePublication("publication_type").notNull().default("ACTUALITE"),
  audience: audience("publication_audience").notNull().default("PUBLIC"),
  concoursId: uuid("concours_id").references(() => concours.id),
  parcoursId: uuid("parcours_id").references(() => parcours.id),
  niveau: niveau("publication_niveau"),
  epinglee: boolean("publication_epinglee").notNull().default(false),
  statut: statutPublication("publication_statut").notNull().default("BROUILLON"),
  publieeLe: timestamp("publication_publiee_le", { withTimezone: true }),
  creeLe: creeLe("publication_cree_le"),
}, (t) => [index("publication_univ").on(t.universiteId, t.statut, t.audience)]);

export const faqs = pgTable("faq", {
  id: id("faq"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id, { onDelete: "cascade" }),
  question: text("faq_question").notNull(),
  reponse: text("faq_reponse").notNull(),
  ordre: integer("faq_ordre").notNull().default(0),
  publiee: boolean("faq_publiee").notNull().default(true),
});

export const questionsVisiteurs = pgTable("question_visiteur", {
  id: id("question_visiteur"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  nom: text("question_visiteur_nom").notNull(),
  email: text("question_visiteur_email").notNull(),
  sujet: text("question_visiteur_sujet").notNull(),
  message: text("question_visiteur_message").notNull(),
  reponse: text("question_visiteur_reponse"),
  statut: statutQuestion("question_visiteur_statut").notNull().default("NOUVELLE"),
  repondantId: uuid("repondant_id").references(() => utilisateurs.id),
  poseeLe: creeLe("question_visiteur_posee_le"),
  reponduLe: timestamp("question_visiteur_repondu_le", { withTimezone: true }),
});

export const campagnesEmail = pgTable("campagne_email", {
  id: id("campagne_email"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  auteurId: uuid("auteur_id").notNull().references(() => utilisateurs.id),
  objet: text("campagne_email_objet").notNull(),
  message: text("campagne_email_message").notNull(),
  cible: cibleCampagne("campagne_email_cible").notNull(),
  concoursId: uuid("concours_id").references(() => concours.id),
  parcoursId: uuid("parcours_id").references(() => parcours.id),
  niveau: niveau("campagne_email_niveau"),
  nbDestinataires: integer("campagne_email_nb_destinataires").notNull().default(0),
  nbEnvoyes: integer("campagne_email_nb_envoyes").notNull().default(0),
  nbEchecs: integer("campagne_email_nb_echecs").notNull().default(0),
  statut: statutCampagne("campagne_email_statut").notNull().default("EN_COURS"),
  envoyeeLe: creeLe("campagne_email_envoyee_le"),
});

export const journalExports = pgTable("journal_export", {
  id: id("journal_export"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  utilisateurId: uuid("utilisateur_id").notNull().references(() => utilisateurs.id),
  liste: typeListe("journal_export_liste").notNull(),
  format: formatExport("journal_export_format").notNull(),
  filtres: jsonb("journal_export_filtres").notNull(),
  nbLignes: integer("journal_export_nb_lignes").notNull(),
  creeLe: creeLe("journal_export_cree_le"),
});

// Pièces justificatives déposées par le candidat / l'étudiant (UC21). Fichiers rangés par université (multitenant).
export const piecesJustificatives = pgTable("piece_justificative", {
  id: id("piece_justificative"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  proprietaireId: uuid("proprietaire_id").notNull().references(() => utilisateurs.id),
  candidatureId: uuid("candidature_id").references(() => candidatures.id),
  inscriptionId: uuid("inscription_id").references(() => inscriptions.id),
  type: typePiece("piece_justificative_type").notNull(),
  nomFichier: text("piece_justificative_nom_fichier").notNull(),
  typeMime: text("piece_justificative_type_mime").notNull(),
  taille: integer("piece_justificative_taille").notNull(),
  chemin: text("piece_justificative_chemin").notNull(),
  statut: statutPiece("piece_justificative_statut").notNull().default("DEPOSEE"),
  motifRefus: text("piece_justificative_motif_refus"),
  deposeLe: creeLe("piece_justificative_depose_le"),
}, (t) => [index("piece_dossier").on(t.candidatureId, t.inscriptionId)]);

// UC22 — traçabilité des accès aux données personnelles : qui (utilisateur) a consulté la fiche de qui (personne), quand.
export const journalConsultations = pgTable("journal_consultation", {
  id: id("journal_consultation"),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  utilisateurId: uuid("utilisateur_id").notNull().references(() => utilisateurs.id),
  personneId: uuid("personne_id").notNull().references(() => utilisateurs.id),
  creeLe: creeLe("journal_consultation_cree_le"),
}, (t) => [index("journal_consultation_personne").on(t.universiteId, t.personneId)]);

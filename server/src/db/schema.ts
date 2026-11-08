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

const id = () => uuid("id").primaryKey().defaultRandom();
const creeLe = () => timestamp("cree_le", { withTimezone: true }).notNull().defaultNow();

export const universites = pgTable("universite", {
  id: id(),
  nom: text("nom").notNull(),
  sigle: text("sigle").notNull(),
  slug: text("slug").notNull().unique(),
  type: typeUniversite("type").notNull().default("PRIVEE"),
  presentation: text("presentation").notNull().default(""),
  emailContact: text("email_contact"),
  telephoneContact: text("telephone_contact"),
  logoUrl: text("logo_url"),
  statut: statutUniversite("statut").notNull().default("ACTIVE"),
  creeLe: creeLe(),
});

export const utilisateurs = pgTable("utilisateur", {
  id: id(),
  universiteId: uuid("universite_id").references(() => universites.id), // null pour le SUPER_ADMIN
  nom: text("nom").notNull(),
  prenom: text("prenom").notNull(),
  email: text("email").notNull().unique(),
  telephone: text("telephone"),
  dateNaissance: date("date_naissance"),
  motDePasseHash: text("mot_de_passe_hash").notNull(),
  role: role("role").notNull(),
  actif: boolean("actif").notNull().default(true),
  creeLe: creeLe(),
}, (t) => [index("utilisateur_univ_role").on(t.universiteId, t.role)]);

export const mentions = pgTable("mention", {
  id: id(),
  universiteId: uuid("universite_id").notNull().references(() => universites.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  nom: text("nom").notNull(),
}, (t) => [uniqueIndex("mention_univ_code").on(t.universiteId, t.code)]);

export const parcours = pgTable("parcours", {
  id: id(),
  mentionId: uuid("mention_id").notNull().references(() => mentions.id, { onDelete: "cascade" }),
  code: text("code").notNull(),
  nom: text("nom").notNull(),
}, (t) => [uniqueIndex("parcours_mention_code").on(t.mentionId, t.code)]);

export const concours = pgTable("concours", {
  id: id(),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  parcoursId: uuid("parcours_id").notNull().references(() => parcours.id),
  titre: text("titre").notNull(),
  description: text("description").notNull().default(""),
  niveau: niveau("niveau").notNull(),
  anneeUniversitaire: text("annee_universitaire").notNull(),
  nbPlaces: integer("nb_places").notNull(),
  dateOuverture: date("date_ouverture").notNull(),
  dateCloture: date("date_cloture").notNull(),
  dateEpreuve: date("date_epreuve").notNull(),
  fraisConcours: integer("frais_concours").notNull(),
  fraisInscription: integer("frais_inscription").notNull(),
  statut: statutConcours("statut").notNull().default("BROUILLON"),
  creeLe: creeLe(),
}, (t) => [index("concours_univ_statut").on(t.universiteId, t.statut)]);

export const candidatures = pgTable("candidature", {
  id: id(),
  concoursId: uuid("concours_id").notNull().references(() => concours.id),
  candidatId: uuid("candidat_id").notNull().references(() => utilisateurs.id),
  numeroDossier: text("numero_dossier").notNull().unique(),
  serieBac: text("serie_bac").notNull(),
  anneeBac: integer("annee_bac").notNull(),
  note: numeric("note", { precision: 4, scale: 2 }),
  rang: integer("rang"),
  motifRejet: text("motif_rejet"),
  statut: statutCandidature("statut").notNull().default("EN_ATTENTE_PAIEMENT"),
  deposeLe: creeLe(),
}, (t) => [uniqueIndex("candidature_unique").on(t.concoursId, t.candidatId)]); // RG07

export const inscriptions = pgTable("inscription", {
  id: id(),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  candidatureId: uuid("candidature_id").notNull().unique().references(() => candidatures.id), // RG10
  etudiantId: uuid("etudiant_id").notNull().references(() => utilisateurs.id),
  parcoursId: uuid("parcours_id").notNull().references(() => parcours.id),
  niveau: niveau("niveau").notNull(),
  anneeUniversitaire: text("annee_universitaire").notNull(),
  matricule: text("matricule"),
  adresse: text("adresse").notNull(),
  contactUrgence: text("contact_urgence").notNull(),
  statut: statutInscription("statut").notNull().default("EN_ATTENTE_PAIEMENT"),
  creeLe: creeLe(),
  valideeLe: timestamp("validee_le", { withTimezone: true }),
}, (t) => [uniqueIndex("inscription_matricule").on(t.universiteId, t.matricule)]); // RG11

export const paiements = pgTable("paiement", {
  id: id(), // = reference envoyée à Papi
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  utilisateurId: uuid("utilisateur_id").notNull().references(() => utilisateurs.id),
  objet: objetPaiement("objet").notNull(),
  candidatureId: uuid("candidature_id").references(() => candidatures.id),
  inscriptionId: uuid("inscription_id").references(() => inscriptions.id),
  montant: integer("montant").notNull(), // Ariary, calculé par le serveur (RG12)
  statut: statutPaiement("statut").notNull().default("EN_ATTENTE"),
  jetonHash: text("jeton_hash").notNull(), // SHA-256 du jeton de l'URL de notification (RG19)
  notificationTokenHash: text("notification_token_hash"),
  urlPaiement: text("url_paiement"),
  visiteLe: timestamp("visite_le", { withTimezone: true }),
  referenceExterne: text("reference_externe").unique(), // paymentReference de Papi (RG14)
  methode: methodePaiement("methode"),
  montantRecu: integer("montant_recu"),
  erreur: text("erreur"),
  creeLe: creeLe(),
  confirmeLe: timestamp("confirme_le", { withTimezone: true }),
}, (t) => [
  index("paiement_univ_statut").on(t.universiteId, t.statut),
  // RG14 : un seul paiement EN_ATTENTE par candidature / par inscription (deux clics simultanés → un seul lien)
  uniqueIndex("paiement_un_en_attente_candidature").on(t.candidatureId).where(sql`statut = 'EN_ATTENTE'`),
  uniqueIndex("paiement_un_en_attente_inscription").on(t.inscriptionId).where(sql`statut = 'EN_ATTENTE'`),
]);

export const documents = pgTable("document", {
  id: id(),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  titulaireId: uuid("titulaire_id").notNull().references(() => utilisateurs.id),
  type: typeDocument("type").notNull(),
  numero: text("numero").notNull(),
  codeVerification: text("code_verification").notNull().unique(),
  paiementId: uuid("paiement_id").references(() => paiements.id),
  inscriptionId: uuid("inscription_id").references(() => inscriptions.id),
  emisLe: creeLe(),
});

export const publications = pgTable("publication", {
  id: id(),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  auteurId: uuid("auteur_id").notNull().references(() => utilisateurs.id),
  titre: text("titre").notNull(),
  contenu: text("contenu").notNull(),
  imageUrl: text("image_url"),
  type: typePublication("type").notNull().default("ACTUALITE"),
  audience: audience("audience").notNull().default("PUBLIC"),
  concoursId: uuid("concours_id").references(() => concours.id),
  parcoursId: uuid("parcours_id").references(() => parcours.id),
  niveau: niveau("niveau"),
  epinglee: boolean("epinglee").notNull().default(false),
  statut: statutPublication("statut").notNull().default("BROUILLON"),
  publieeLe: timestamp("publiee_le", { withTimezone: true }),
  creeLe: creeLe(),
}, (t) => [index("publication_univ").on(t.universiteId, t.statut, t.audience)]);

export const faqs = pgTable("faq", {
  id: id(),
  universiteId: uuid("universite_id").notNull().references(() => universites.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  reponse: text("reponse").notNull(),
  ordre: integer("ordre").notNull().default(0),
  publiee: boolean("publiee").notNull().default(true),
});

export const questionsVisiteurs = pgTable("question_visiteur", {
  id: id(),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  nom: text("nom").notNull(),
  email: text("email").notNull(),
  sujet: text("sujet").notNull(),
  message: text("message").notNull(),
  reponse: text("reponse"),
  statut: statutQuestion("statut").notNull().default("NOUVELLE"),
  repondantId: uuid("repondant_id").references(() => utilisateurs.id),
  poseeLe: creeLe(),
  reponduLe: timestamp("repondu_le", { withTimezone: true }),
});

export const campagnesEmail = pgTable("campagne_email", {
  id: id(),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  auteurId: uuid("auteur_id").notNull().references(() => utilisateurs.id),
  objet: text("objet").notNull(),
  message: text("message").notNull(),
  cible: cibleCampagne("cible").notNull(),
  concoursId: uuid("concours_id").references(() => concours.id),
  parcoursId: uuid("parcours_id").references(() => parcours.id),
  niveau: niveau("niveau"),
  nbDestinataires: integer("nb_destinataires").notNull().default(0),
  nbEnvoyes: integer("nb_envoyes").notNull().default(0),
  nbEchecs: integer("nb_echecs").notNull().default(0),
  statut: statutCampagne("statut").notNull().default("EN_COURS"),
  envoyeeLe: creeLe(),
});

export const journalExports = pgTable("journal_export", {
  id: id(),
  universiteId: uuid("universite_id").notNull().references(() => universites.id),
  utilisateurId: uuid("utilisateur_id").notNull().references(() => utilisateurs.id),
  liste: typeListe("liste").notNull(),
  format: formatExport("format").notNull(),
  filtres: jsonb("filtres").notNull(),
  nbLignes: integer("nb_lignes").notNull(),
  creeLe: creeLe(),
});

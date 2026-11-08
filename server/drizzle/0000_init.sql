CREATE TYPE "public"."audience" AS ENUM('PUBLIC', 'ETUDIANTS', 'CANDIDATS');--> statement-breakpoint
CREATE TYPE "public"."cible_campagne" AS ENUM('ETUDIANTS', 'CANDIDATS_CONCOURS', 'ADMIS_CONCOURS');--> statement-breakpoint
CREATE TYPE "public"."format_export" AS ENUM('XLSX', 'CSV');--> statement-breakpoint
CREATE TYPE "public"."methode_paiement" AS ENUM('MVOLA', 'ORANGE_MONEY', 'AIRTEL_MONEY', 'CARTE');--> statement-breakpoint
CREATE TYPE "public"."niveau" AS ENUM('L1', 'L2', 'L3', 'M1', 'M2');--> statement-breakpoint
CREATE TYPE "public"."objet_paiement" AS ENUM('FRAIS_CONCOURS', 'FRAIS_INSCRIPTION');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('SUPER_ADMIN', 'ADMIN_UNIV', 'SCOLARITE', 'COMMUNICATION', 'CANDIDAT', 'ETUDIANT');--> statement-breakpoint
CREATE TYPE "public"."statut_campagne" AS ENUM('EN_COURS', 'TERMINEE', 'TERMINEE_AVEC_ERREURS');--> statement-breakpoint
CREATE TYPE "public"."statut_candidature" AS ENUM('EN_ATTENTE_PAIEMENT', 'PAYEE', 'VALIDEE', 'REJETEE', 'ADMIS', 'LISTE_ATTENTE', 'NON_ADMIS');--> statement-breakpoint
CREATE TYPE "public"."statut_concours" AS ENUM('BROUILLON', 'OUVERT', 'CLOS', 'RESULTATS_PUBLIES');--> statement-breakpoint
CREATE TYPE "public"."statut_inscription" AS ENUM('EN_ATTENTE_PAIEMENT', 'VALIDEE', 'ANNULEE');--> statement-breakpoint
CREATE TYPE "public"."statut_paiement" AS ENUM('EN_ATTENTE', 'REUSSI', 'ECHOUE', 'ANOMALIE', 'REMBOURSE');--> statement-breakpoint
CREATE TYPE "public"."statut_publication" AS ENUM('BROUILLON', 'PUBLIEE');--> statement-breakpoint
CREATE TYPE "public"."statut_question" AS ENUM('NOUVELLE', 'REPONDUE', 'ARCHIVEE');--> statement-breakpoint
CREATE TYPE "public"."statut_universite" AS ENUM('ACTIVE', 'SUSPENDUE');--> statement-breakpoint
CREATE TYPE "public"."type_document" AS ENUM('RECU', 'CERTIFICAT_SCOLARITE');--> statement-breakpoint
CREATE TYPE "public"."type_liste" AS ENUM('CANDIDATS', 'ETUDIANTS');--> statement-breakpoint
CREATE TYPE "public"."type_publication" AS ENUM('ACTUALITE', 'EVENEMENT', 'ANNONCE', 'RESULTAT_CONCOURS');--> statement-breakpoint
CREATE TYPE "public"."type_universite" AS ENUM('PUBLIQUE', 'PRIVEE');--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "campagne_email" (
	"campagne_email_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"auteur_id" uuid NOT NULL,
	"campagne_email_objet" text NOT NULL,
	"campagne_email_message" text NOT NULL,
	"campagne_email_cible" "cible_campagne" NOT NULL,
	"concours_id" uuid,
	"parcours_id" uuid,
	"campagne_email_niveau" "niveau",
	"campagne_email_nb_destinataires" integer DEFAULT 0 NOT NULL,
	"campagne_email_nb_envoyes" integer DEFAULT 0 NOT NULL,
	"campagne_email_nb_echecs" integer DEFAULT 0 NOT NULL,
	"campagne_email_statut" "statut_campagne" DEFAULT 'EN_COURS' NOT NULL,
	"campagne_email_envoyee_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "candidature" (
	"candidature_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"concours_id" uuid NOT NULL,
	"candidat_id" uuid NOT NULL,
	"candidature_numero_dossier" text NOT NULL,
	"candidature_serie_bac" text NOT NULL,
	"candidature_annee_bac" integer NOT NULL,
	"candidature_note" numeric(4, 2),
	"candidature_rang" integer,
	"candidature_motif_rejet" text,
	"candidature_statut" "statut_candidature" DEFAULT 'EN_ATTENTE_PAIEMENT' NOT NULL,
	"candidature_depose_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "candidature_candidature_numero_dossier_unique" UNIQUE("candidature_numero_dossier")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "concours" (
	"concours_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"parcours_id" uuid NOT NULL,
	"concours_titre" text NOT NULL,
	"concours_description" text DEFAULT '' NOT NULL,
	"concours_niveau" "niveau" NOT NULL,
	"concours_annee_universitaire" text NOT NULL,
	"concours_nb_places" integer NOT NULL,
	"concours_date_ouverture" date NOT NULL,
	"concours_date_cloture" date NOT NULL,
	"concours_date_epreuve" date NOT NULL,
	"concours_frais_concours" integer NOT NULL,
	"concours_frais_inscription" integer NOT NULL,
	"concours_statut" "statut_concours" DEFAULT 'BROUILLON' NOT NULL,
	"concours_cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "document" (
	"document_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"titulaire_id" uuid NOT NULL,
	"document_type" "type_document" NOT NULL,
	"document_numero" text NOT NULL,
	"document_code_verification" text NOT NULL,
	"paiement_id" uuid,
	"inscription_id" uuid,
	"document_emis_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "document_document_code_verification_unique" UNIQUE("document_code_verification")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "faq" (
	"faq_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"faq_question" text NOT NULL,
	"faq_reponse" text NOT NULL,
	"faq_ordre" integer DEFAULT 0 NOT NULL,
	"faq_publiee" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "inscription" (
	"inscription_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"candidature_id" uuid NOT NULL,
	"etudiant_id" uuid NOT NULL,
	"parcours_id" uuid NOT NULL,
	"inscription_niveau" "niveau" NOT NULL,
	"inscription_annee_universitaire" text NOT NULL,
	"inscription_matricule" text,
	"inscription_adresse" text NOT NULL,
	"inscription_contact_urgence" text NOT NULL,
	"inscription_statut" "statut_inscription" DEFAULT 'EN_ATTENTE_PAIEMENT' NOT NULL,
	"inscription_cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"inscription_validee_le" timestamp with time zone,
	CONSTRAINT "inscription_candidature_id_unique" UNIQUE("candidature_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "journal_export" (
	"journal_export_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"journal_export_liste" "type_liste" NOT NULL,
	"journal_export_format" "format_export" NOT NULL,
	"journal_export_filtres" jsonb NOT NULL,
	"journal_export_nb_lignes" integer NOT NULL,
	"journal_export_cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "mention" (
	"mention_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"mention_code" text NOT NULL,
	"mention_nom" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "paiement" (
	"paiement_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"paiement_objet" "objet_paiement" NOT NULL,
	"candidature_id" uuid,
	"inscription_id" uuid,
	"paiement_montant" integer NOT NULL,
	"paiement_statut" "statut_paiement" DEFAULT 'EN_ATTENTE' NOT NULL,
	"paiement_jeton_hash" text NOT NULL,
	"paiement_notification_token_hash" text,
	"paiement_url" text,
	"paiement_visite_le" timestamp with time zone,
	"paiement_reference_externe" text,
	"paiement_methode" "methode_paiement",
	"paiement_montant_recu" integer,
	"paiement_erreur" text,
	"paiement_cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"paiement_confirme_le" timestamp with time zone,
	CONSTRAINT "paiement_paiement_reference_externe_unique" UNIQUE("paiement_reference_externe")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "parcours" (
	"parcours_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mention_id" uuid NOT NULL,
	"parcours_code" text NOT NULL,
	"parcours_nom" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "publication" (
	"publication_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"auteur_id" uuid NOT NULL,
	"publication_titre" text NOT NULL,
	"publication_contenu" text NOT NULL,
	"publication_image_url" text,
	"publication_type" "type_publication" DEFAULT 'ACTUALITE' NOT NULL,
	"publication_audience" "audience" DEFAULT 'PUBLIC' NOT NULL,
	"concours_id" uuid,
	"parcours_id" uuid,
	"publication_niveau" "niveau",
	"publication_epinglee" boolean DEFAULT false NOT NULL,
	"publication_statut" "statut_publication" DEFAULT 'BROUILLON' NOT NULL,
	"publication_publiee_le" timestamp with time zone,
	"publication_cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "question_visiteur" (
	"question_visiteur_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"question_visiteur_nom" text NOT NULL,
	"question_visiteur_email" text NOT NULL,
	"question_visiteur_sujet" text NOT NULL,
	"question_visiteur_message" text NOT NULL,
	"question_visiteur_reponse" text,
	"question_visiteur_statut" "statut_question" DEFAULT 'NOUVELLE' NOT NULL,
	"repondant_id" uuid,
	"question_visiteur_posee_le" timestamp with time zone DEFAULT now() NOT NULL,
	"question_visiteur_repondu_le" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "universite" (
	"universite_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_nom" text NOT NULL,
	"universite_sigle" text NOT NULL,
	"universite_slug" text NOT NULL,
	"universite_type" "type_universite" DEFAULT 'PRIVEE' NOT NULL,
	"universite_presentation" text DEFAULT '' NOT NULL,
	"universite_email_contact" text,
	"universite_telephone_contact" text,
	"universite_logo_url" text,
	"universite_statut" "statut_universite" DEFAULT 'ACTIVE' NOT NULL,
	"universite_cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "universite_universite_slug_unique" UNIQUE("universite_slug")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "utilisateur" (
	"utilisateur_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid,
	"utilisateur_nom" text NOT NULL,
	"utilisateur_prenom" text NOT NULL,
	"utilisateur_email" text NOT NULL,
	"utilisateur_telephone" text,
	"utilisateur_date_naissance" date,
	"utilisateur_mot_de_passe_hash" text NOT NULL,
	"utilisateur_role" "role" NOT NULL,
	"utilisateur_actif" boolean DEFAULT true NOT NULL,
	"utilisateur_cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "utilisateur_utilisateur_email_unique" UNIQUE("utilisateur_email")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "campagne_email" ADD CONSTRAINT "campagne_email_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "campagne_email" ADD CONSTRAINT "campagne_email_auteur_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "campagne_email" ADD CONSTRAINT "campagne_email_concours_id_concours_concours_id_fk" FOREIGN KEY ("concours_id") REFERENCES "public"."concours"("concours_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "campagne_email" ADD CONSTRAINT "campagne_email_parcours_id_parcours_parcours_id_fk" FOREIGN KEY ("parcours_id") REFERENCES "public"."parcours"("parcours_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "candidature" ADD CONSTRAINT "candidature_concours_id_concours_concours_id_fk" FOREIGN KEY ("concours_id") REFERENCES "public"."concours"("concours_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "candidature" ADD CONSTRAINT "candidature_candidat_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("candidat_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "concours" ADD CONSTRAINT "concours_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "concours" ADD CONSTRAINT "concours_parcours_id_parcours_parcours_id_fk" FOREIGN KEY ("parcours_id") REFERENCES "public"."parcours"("parcours_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "document" ADD CONSTRAINT "document_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "document" ADD CONSTRAINT "document_titulaire_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("titulaire_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "document" ADD CONSTRAINT "document_paiement_id_paiement_paiement_id_fk" FOREIGN KEY ("paiement_id") REFERENCES "public"."paiement"("paiement_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "document" ADD CONSTRAINT "document_inscription_id_inscription_inscription_id_fk" FOREIGN KEY ("inscription_id") REFERENCES "public"."inscription"("inscription_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "faq" ADD CONSTRAINT "faq_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "inscription" ADD CONSTRAINT "inscription_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "inscription" ADD CONSTRAINT "inscription_candidature_id_candidature_candidature_id_fk" FOREIGN KEY ("candidature_id") REFERENCES "public"."candidature"("candidature_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "inscription" ADD CONSTRAINT "inscription_etudiant_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("etudiant_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "inscription" ADD CONSTRAINT "inscription_parcours_id_parcours_parcours_id_fk" FOREIGN KEY ("parcours_id") REFERENCES "public"."parcours"("parcours_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "journal_export" ADD CONSTRAINT "journal_export_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "journal_export" ADD CONSTRAINT "journal_export_utilisateur_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mention" ADD CONSTRAINT "mention_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "paiement" ADD CONSTRAINT "paiement_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "paiement" ADD CONSTRAINT "paiement_utilisateur_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "paiement" ADD CONSTRAINT "paiement_candidature_id_candidature_candidature_id_fk" FOREIGN KEY ("candidature_id") REFERENCES "public"."candidature"("candidature_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "paiement" ADD CONSTRAINT "paiement_inscription_id_inscription_inscription_id_fk" FOREIGN KEY ("inscription_id") REFERENCES "public"."inscription"("inscription_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "parcours" ADD CONSTRAINT "parcours_mention_id_mention_mention_id_fk" FOREIGN KEY ("mention_id") REFERENCES "public"."mention"("mention_id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "publication" ADD CONSTRAINT "publication_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "publication" ADD CONSTRAINT "publication_auteur_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "publication" ADD CONSTRAINT "publication_concours_id_concours_concours_id_fk" FOREIGN KEY ("concours_id") REFERENCES "public"."concours"("concours_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "publication" ADD CONSTRAINT "publication_parcours_id_parcours_parcours_id_fk" FOREIGN KEY ("parcours_id") REFERENCES "public"."parcours"("parcours_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "question_visiteur" ADD CONSTRAINT "question_visiteur_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "question_visiteur" ADD CONSTRAINT "question_visiteur_repondant_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("repondant_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "utilisateur" ADD CONSTRAINT "utilisateur_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "candidature_unique" ON "candidature" USING btree ("concours_id","candidat_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "concours_univ_statut" ON "concours" USING btree ("universite_id","concours_statut");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "inscription_matricule" ON "inscription" USING btree ("universite_id","inscription_matricule");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "mention_univ_code" ON "mention" USING btree ("universite_id","mention_code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "paiement_univ_statut" ON "paiement" USING btree ("universite_id","paiement_statut");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "paiement_un_en_attente_candidature" ON "paiement" USING btree ("candidature_id") WHERE paiement_statut = 'EN_ATTENTE';--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "paiement_un_en_attente_inscription" ON "paiement" USING btree ("inscription_id") WHERE paiement_statut = 'EN_ATTENTE';--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "parcours_mention_code" ON "parcours" USING btree ("mention_id","parcours_code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "publication_univ" ON "publication" USING btree ("universite_id","publication_statut","publication_audience");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "utilisateur_univ_role" ON "utilisateur" USING btree ("universite_id","utilisateur_role");
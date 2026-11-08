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
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"auteur_id" uuid NOT NULL,
	"objet" text NOT NULL,
	"message" text NOT NULL,
	"cible" "cible_campagne" NOT NULL,
	"concours_id" uuid,
	"parcours_id" uuid,
	"niveau" "niveau",
	"nb_destinataires" integer DEFAULT 0 NOT NULL,
	"nb_envoyes" integer DEFAULT 0 NOT NULL,
	"nb_echecs" integer DEFAULT 0 NOT NULL,
	"statut" "statut_campagne" DEFAULT 'EN_COURS' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "candidature" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"concours_id" uuid NOT NULL,
	"candidat_id" uuid NOT NULL,
	"numero_dossier" text NOT NULL,
	"serie_bac" text NOT NULL,
	"annee_bac" integer NOT NULL,
	"note" numeric(4, 2),
	"rang" integer,
	"motif_rejet" text,
	"statut" "statut_candidature" DEFAULT 'EN_ATTENTE_PAIEMENT' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "candidature_numero_dossier_unique" UNIQUE("numero_dossier")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "concours" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"parcours_id" uuid NOT NULL,
	"titre" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"niveau" "niveau" NOT NULL,
	"annee_universitaire" text NOT NULL,
	"nb_places" integer NOT NULL,
	"date_ouverture" date NOT NULL,
	"date_cloture" date NOT NULL,
	"date_epreuve" date NOT NULL,
	"frais_concours" integer NOT NULL,
	"frais_inscription" integer NOT NULL,
	"statut" "statut_concours" DEFAULT 'BROUILLON' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "document" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"titulaire_id" uuid NOT NULL,
	"type" "type_document" NOT NULL,
	"numero" text NOT NULL,
	"code_verification" text NOT NULL,
	"paiement_id" uuid,
	"inscription_id" uuid,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "document_code_verification_unique" UNIQUE("code_verification")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "faq" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"question" text NOT NULL,
	"reponse" text NOT NULL,
	"ordre" integer DEFAULT 0 NOT NULL,
	"publiee" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "inscription" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"candidature_id" uuid NOT NULL,
	"etudiant_id" uuid NOT NULL,
	"parcours_id" uuid NOT NULL,
	"niveau" "niveau" NOT NULL,
	"annee_universitaire" text NOT NULL,
	"matricule" text,
	"adresse" text NOT NULL,
	"contact_urgence" text NOT NULL,
	"statut" "statut_inscription" DEFAULT 'EN_ATTENTE_PAIEMENT' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"validee_le" timestamp with time zone,
	CONSTRAINT "inscription_candidature_id_unique" UNIQUE("candidature_id")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "journal_export" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"liste" "type_liste" NOT NULL,
	"format" "format_export" NOT NULL,
	"filtres" jsonb NOT NULL,
	"nb_lignes" integer NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "mention" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"code" text NOT NULL,
	"nom" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "paiement" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"objet" "objet_paiement" NOT NULL,
	"candidature_id" uuid,
	"inscription_id" uuid,
	"montant" integer NOT NULL,
	"statut" "statut_paiement" DEFAULT 'EN_ATTENTE' NOT NULL,
	"jeton_hash" text NOT NULL,
	"notification_token_hash" text,
	"url_paiement" text,
	"visite_le" timestamp with time zone,
	"reference_externe" text,
	"methode" "methode_paiement",
	"montant_recu" integer,
	"erreur" text,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"confirme_le" timestamp with time zone,
	CONSTRAINT "paiement_reference_externe_unique" UNIQUE("reference_externe")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "parcours" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"mention_id" uuid NOT NULL,
	"code" text NOT NULL,
	"nom" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "publication" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"auteur_id" uuid NOT NULL,
	"titre" text NOT NULL,
	"contenu" text NOT NULL,
	"image_url" text,
	"type" "type_publication" DEFAULT 'ACTUALITE' NOT NULL,
	"audience" "audience" DEFAULT 'PUBLIC' NOT NULL,
	"concours_id" uuid,
	"parcours_id" uuid,
	"niveau" "niveau",
	"epinglee" boolean DEFAULT false NOT NULL,
	"statut" "statut_publication" DEFAULT 'BROUILLON' NOT NULL,
	"publiee_le" timestamp with time zone,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "question_visiteur" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"nom" text NOT NULL,
	"email" text NOT NULL,
	"sujet" text NOT NULL,
	"message" text NOT NULL,
	"reponse" text,
	"statut" "statut_question" DEFAULT 'NOUVELLE' NOT NULL,
	"repondant_id" uuid,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"repondu_le" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "universite" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nom" text NOT NULL,
	"sigle" text NOT NULL,
	"slug" text NOT NULL,
	"type" "type_universite" DEFAULT 'PRIVEE' NOT NULL,
	"presentation" text DEFAULT '' NOT NULL,
	"email_contact" text,
	"telephone_contact" text,
	"logo_url" text,
	"statut" "statut_universite" DEFAULT 'ACTIVE' NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "universite_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "utilisateur" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid,
	"nom" text NOT NULL,
	"prenom" text NOT NULL,
	"email" text NOT NULL,
	"telephone" text,
	"date_naissance" date,
	"mot_de_passe_hash" text NOT NULL,
	"role" "role" NOT NULL,
	"actif" boolean DEFAULT true NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "utilisateur_email_unique" UNIQUE("email")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "campagne_email" ADD CONSTRAINT "campagne_email_universite_id_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "campagne_email" ADD CONSTRAINT "campagne_email_auteur_id_utilisateur_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."utilisateur"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "campagne_email" ADD CONSTRAINT "campagne_email_concours_id_concours_id_fk" FOREIGN KEY ("concours_id") REFERENCES "public"."concours"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "campagne_email" ADD CONSTRAINT "campagne_email_parcours_id_parcours_id_fk" FOREIGN KEY ("parcours_id") REFERENCES "public"."parcours"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "candidature" ADD CONSTRAINT "candidature_concours_id_concours_id_fk" FOREIGN KEY ("concours_id") REFERENCES "public"."concours"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "candidature" ADD CONSTRAINT "candidature_candidat_id_utilisateur_id_fk" FOREIGN KEY ("candidat_id") REFERENCES "public"."utilisateur"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "concours" ADD CONSTRAINT "concours_universite_id_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "concours" ADD CONSTRAINT "concours_parcours_id_parcours_id_fk" FOREIGN KEY ("parcours_id") REFERENCES "public"."parcours"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "document" ADD CONSTRAINT "document_universite_id_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "document" ADD CONSTRAINT "document_titulaire_id_utilisateur_id_fk" FOREIGN KEY ("titulaire_id") REFERENCES "public"."utilisateur"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "document" ADD CONSTRAINT "document_paiement_id_paiement_id_fk" FOREIGN KEY ("paiement_id") REFERENCES "public"."paiement"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "document" ADD CONSTRAINT "document_inscription_id_inscription_id_fk" FOREIGN KEY ("inscription_id") REFERENCES "public"."inscription"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "faq" ADD CONSTRAINT "faq_universite_id_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "inscription" ADD CONSTRAINT "inscription_universite_id_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "inscription" ADD CONSTRAINT "inscription_candidature_id_candidature_id_fk" FOREIGN KEY ("candidature_id") REFERENCES "public"."candidature"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "inscription" ADD CONSTRAINT "inscription_etudiant_id_utilisateur_id_fk" FOREIGN KEY ("etudiant_id") REFERENCES "public"."utilisateur"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "inscription" ADD CONSTRAINT "inscription_parcours_id_parcours_id_fk" FOREIGN KEY ("parcours_id") REFERENCES "public"."parcours"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "journal_export" ADD CONSTRAINT "journal_export_universite_id_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "journal_export" ADD CONSTRAINT "journal_export_utilisateur_id_utilisateur_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateur"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "mention" ADD CONSTRAINT "mention_universite_id_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "paiement" ADD CONSTRAINT "paiement_universite_id_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "paiement" ADD CONSTRAINT "paiement_utilisateur_id_utilisateur_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateur"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "paiement" ADD CONSTRAINT "paiement_candidature_id_candidature_id_fk" FOREIGN KEY ("candidature_id") REFERENCES "public"."candidature"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "paiement" ADD CONSTRAINT "paiement_inscription_id_inscription_id_fk" FOREIGN KEY ("inscription_id") REFERENCES "public"."inscription"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "parcours" ADD CONSTRAINT "parcours_mention_id_mention_id_fk" FOREIGN KEY ("mention_id") REFERENCES "public"."mention"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "publication" ADD CONSTRAINT "publication_universite_id_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "publication" ADD CONSTRAINT "publication_auteur_id_utilisateur_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."utilisateur"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "publication" ADD CONSTRAINT "publication_concours_id_concours_id_fk" FOREIGN KEY ("concours_id") REFERENCES "public"."concours"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "publication" ADD CONSTRAINT "publication_parcours_id_parcours_id_fk" FOREIGN KEY ("parcours_id") REFERENCES "public"."parcours"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "question_visiteur" ADD CONSTRAINT "question_visiteur_universite_id_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "question_visiteur" ADD CONSTRAINT "question_visiteur_repondant_id_utilisateur_id_fk" FOREIGN KEY ("repondant_id") REFERENCES "public"."utilisateur"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "utilisateur" ADD CONSTRAINT "utilisateur_universite_id_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "candidature_unique" ON "candidature" USING btree ("concours_id","candidat_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "concours_univ_statut" ON "concours" USING btree ("universite_id","statut");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "inscription_matricule" ON "inscription" USING btree ("universite_id","matricule");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "mention_univ_code" ON "mention" USING btree ("universite_id","code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "paiement_univ_statut" ON "paiement" USING btree ("universite_id","statut");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "paiement_un_en_attente_candidature" ON "paiement" USING btree ("candidature_id") WHERE statut = 'EN_ATTENTE';--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "paiement_un_en_attente_inscription" ON "paiement" USING btree ("inscription_id") WHERE statut = 'EN_ATTENTE';--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "parcours_mention_code" ON "parcours" USING btree ("mention_id","code");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "publication_univ" ON "publication" USING btree ("universite_id","statut","audience");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "utilisateur_univ_role" ON "utilisateur" USING btree ("universite_id","role");
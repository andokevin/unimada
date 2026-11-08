CREATE TYPE "public"."statut_piece" AS ENUM('DEPOSEE', 'VALIDEE', 'REFUSEE');--> statement-breakpoint
CREATE TYPE "public"."type_piece" AS ENUM('ACTE_NAISSANCE', 'CIN', 'RELEVE_NOTES_BAC', 'DIPLOME_BAC', 'PHOTO_IDENTITE', 'FICHE_INSCRIPTION_SIGNEE');--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "piece_justificative" (
	"piece_justificative_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"proprietaire_id" uuid NOT NULL,
	"candidature_id" uuid,
	"inscription_id" uuid,
	"piece_justificative_type" "type_piece" NOT NULL,
	"piece_justificative_nom_fichier" text NOT NULL,
	"piece_justificative_type_mime" text NOT NULL,
	"piece_justificative_taille" integer NOT NULL,
	"piece_justificative_chemin" text NOT NULL,
	"piece_justificative_statut" "statut_piece" DEFAULT 'DEPOSEE' NOT NULL,
	"piece_justificative_motif_refus" text,
	"piece_justificative_depose_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "inscription" ADD COLUMN "inscription_sexe" text NOT NULL;--> statement-breakpoint
ALTER TABLE "inscription" ADD COLUMN "inscription_lieu_naissance" text NOT NULL;--> statement-breakpoint
ALTER TABLE "inscription" ADD COLUMN "inscription_nationalite" text NOT NULL;--> statement-breakpoint
ALTER TABLE "inscription" ADD COLUMN "inscription_nom_pere" text;--> statement-breakpoint
ALTER TABLE "inscription" ADD COLUMN "inscription_nom_mere" text;--> statement-breakpoint
ALTER TABLE "inscription" ADD COLUMN "inscription_etablissement_origine" text NOT NULL;--> statement-breakpoint
ALTER TABLE "mention" ADD COLUMN "mention_description" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "parcours" ADD COLUMN "parcours_description" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "parcours" ADD COLUMN "parcours_debouches" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "parcours" ADD COLUMN "parcours_conditions_admission" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "universite" ADD COLUMN "universite_historique" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "universite" ADD COLUMN "universite_annee_fondation" integer;--> statement-breakpoint
ALTER TABLE "universite" ADD COLUMN "universite_adresse" text;--> statement-breakpoint
ALTER TABLE "universite" ADD COLUMN "universite_site_web" text;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "piece_justificative" ADD CONSTRAINT "piece_justificative_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "piece_justificative" ADD CONSTRAINT "piece_justificative_proprietaire_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("proprietaire_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "piece_justificative" ADD CONSTRAINT "piece_justificative_candidature_id_candidature_candidature_id_fk" FOREIGN KEY ("candidature_id") REFERENCES "public"."candidature"("candidature_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "piece_justificative" ADD CONSTRAINT "piece_justificative_inscription_id_inscription_inscription_id_fk" FOREIGN KEY ("inscription_id") REFERENCES "public"."inscription"("inscription_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "piece_dossier" ON "piece_justificative" USING btree ("candidature_id","inscription_id");--> statement-breakpoint
-- MULTITENANT : la nouvelle table est elle aussi isolée par université (RG01)
ALTER TABLE piece_justificative ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE piece_justificative FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY isolation_universite ON piece_justificative
  USING (app_systeme() OR universite_id = app_universite())
  WITH CHECK (app_systeme() OR universite_id = app_universite());

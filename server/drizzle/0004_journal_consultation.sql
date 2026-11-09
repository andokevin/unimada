CREATE TABLE IF NOT EXISTS "journal_consultation" (
	"journal_consultation_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"personne_id" uuid NOT NULL,
	"journal_consultation_cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "journal_consultation" ADD CONSTRAINT "journal_consultation_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "journal_consultation" ADD CONSTRAINT "journal_consultation_utilisateur_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "journal_consultation" ADD CONSTRAINT "journal_consultation_personne_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("personne_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "journal_consultation_personne" ON "journal_consultation" USING btree ("universite_id","personne_id");
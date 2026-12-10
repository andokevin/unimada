CREATE TABLE IF NOT EXISTS "membre" (
	"membre_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"universite_id" uuid NOT NULL,
	"utilisateur_id" uuid NOT NULL,
	"membre_role" "role" NOT NULL,
	"membre_actif" boolean DEFAULT true NOT NULL,
	"membre_cree_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "utilisateur" ADD COLUMN "utilisateur_super_admin" boolean DEFAULT false NOT NULL;--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "membre" ADD CONSTRAINT "membre_universite_id_universite_universite_id_fk" FOREIGN KEY ("universite_id") REFERENCES "public"."universite"("universite_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "membre" ADD CONSTRAINT "membre_utilisateur_id_utilisateur_utilisateur_id_fk" FOREIGN KEY ("utilisateur_id") REFERENCES "public"."utilisateur"("utilisateur_id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "membre_utilisateur_universite" ON "membre" USING btree ("utilisateur_id","universite_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "membre_univ_role" ON "membre" USING btree ("universite_id","membre_role");

-- Reprise des données : la RLS masque tout sans contexte, on passe donc en contexte système le temps de la copie.
SELECT set_config('app.systeme', 'on', false);--> statement-breakpoint
INSERT INTO "membre" ("utilisateur_id", "universite_id", "membre_role", "membre_actif", "membre_cree_le")
  SELECT "utilisateur_id", "universite_id", "utilisateur_role", "utilisateur_actif", "utilisateur_cree_le"
  FROM "utilisateur" WHERE "universite_id" IS NOT NULL;--> statement-breakpoint
UPDATE "utilisateur" SET "utilisateur_super_admin" = true WHERE "utilisateur_role" = 'SUPER_ADMIN';--> statement-breakpoint
SELECT set_config('app.systeme', 'off', false);
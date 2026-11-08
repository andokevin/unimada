-- MULTITENANT : Row-Level Security (RLS) PostgreSQL — défense en profondeur (RG01).
-- L'application fixe, pour chaque requête HTTP :
--   app.universite_id = l'université de la requête   (ou '' si contexte système)
--   app.systeme       = 'on' seulement pour le super-admin, la connexion, le webhook Papi et la vérification d'un document
-- FORCE : la RLS s'applique aussi au propriétaire des tables (le rôle de l'application). Le rôle de l'application
-- ne doit PAS être superutilisateur (un superutilisateur ignore toujours la RLS).

CREATE OR REPLACE FUNCTION app_universite() RETURNS uuid
  LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('app.universite_id', true), '')::uuid $$;--> statement-breakpoint
CREATE OR REPLACE FUNCTION app_systeme() RETURNS boolean
  LANGUAGE sql STABLE AS $$ SELECT coalesce(current_setting('app.systeme', true), 'off') = 'on' $$;--> statement-breakpoint

-- Tables portant directement la clé étrangère universite_id
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['utilisateur','mention','concours','inscription','paiement','document',
                           'publication','faq','question_visiteur','campagne_email','journal_export']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY isolation_universite ON %I
      USING (app_systeme() OR universite_id = app_universite())
      WITH CHECK (app_systeme() OR universite_id = app_universite())', t);
  END LOOP;
END $$;--> statement-breakpoint

-- Tables rattachées indirectement : parcours (via mention) et candidature (via concours).
-- Les colonnes sont QUALIFIÉES (parcours.mention_id) : sinon la sous-requête comparerait la mention à elle-même.
ALTER TABLE parcours ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE parcours FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY isolation_universite ON parcours
  USING (app_systeme() OR EXISTS (SELECT 1 FROM mention m WHERE m.mention_id = parcours.mention_id AND m.universite_id = app_universite()))
  WITH CHECK (app_systeme() OR EXISTS (SELECT 1 FROM mention m WHERE m.mention_id = parcours.mention_id AND m.universite_id = app_universite()));--> statement-breakpoint
ALTER TABLE candidature ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE candidature FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY isolation_universite ON candidature
  USING (app_systeme() OR EXISTS (SELECT 1 FROM concours c WHERE c.concours_id = candidature.concours_id AND c.universite_id = app_universite()))
  WITH CHECK (app_systeme() OR EXISTS (SELECT 1 FROM concours c WHERE c.concours_id = candidature.concours_id AND c.universite_id = app_universite()));

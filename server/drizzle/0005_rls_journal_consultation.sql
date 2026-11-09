-- MULTITENANT (RG01) : le journal des consultations (UC22) est isolé par université, comme les autres tables.
ALTER TABLE journal_consultation ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE journal_consultation FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY isolation_universite ON journal_consultation
  USING (app_systeme() OR universite_id = app_universite())
  WITH CHECK (app_systeme() OR universite_id = app_universite());

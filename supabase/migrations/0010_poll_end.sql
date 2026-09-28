-- Abstimmung beenden (specs/006-abstimmung-beenden). Additiv: der bisherige
-- Code ignoriert die neue Spalte.

-- Endzeitpunkt; null = kein Ende (auch alle Abstimmungen vor 006).
alter table polls add column if not exists ends_at timestamptz;

-- Der Organisator aendert das Ende ueber die App. Wer Organisator ist,
-- prueft die Server Action (004); die Datenbank laesst wie bei allen
-- Tabellen nur Anfragen der App zu (0009).
drop policy if exists "polls_update_app" on polls;
create policy "polls_update_app" on polls for update
  using ((select private.is_app_request()))
  with check ((select private.is_app_request()));

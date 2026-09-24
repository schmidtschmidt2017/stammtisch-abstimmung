-- Speicherdauer: Abstimmungen werden 6 Monate nach Erstellung automatisch
-- geloescht (specs/003-rechtliches, FR-017/FR-018). Optionen, Stimmen,
-- Argumente und Zustimmungen fallen ueber die bestehenden Fremdschluessel
-- (on delete cascade) mit weg.

create extension if not exists pg_cron with schema pg_catalog;

-- Loescht alle abgelaufenen Abstimmungen und liefert ihre Anzahl. Kriterium
-- ist das Alter, nicht der Tag: ausgefallene Laeufe holt der naechste nach.
create or replace function public.delete_expired_polls()
returns integer
language sql
security definer
set search_path = public
as $$
  with deleted as (
    delete from polls
    where created_at < now() - interval '6 months'
    returning 1
  )
  select count(*)::int from deleted;
$$;

-- Nicht ueber die oeffentliche Datenbank-API (Anon-Key) aufrufbar.
revoke execute on function public.delete_expired_polls() from public, anon, authenticated;

-- Taeglich um 03:15 UTC.
select cron.schedule(
  'delete-expired-polls',
  '15 3 * * *',
  'select public.delete_expired_polls();'
);

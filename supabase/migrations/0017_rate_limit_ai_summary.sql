-- 013: neue Bremse "ai_summary" fuer KI-Zusammenfassungen
-- (specs/013-ki-zusammenfassung). Gleiche Funktion wie in 0008, nur die
-- Liste der erlaubten Buckets ist erweitert - in der Funktion UND in der
-- Pruefregel der Tabelle (sonst scheitert jedes Insert mit ai_summary).

alter table private.rate_limit_hits drop constraint if exists rate_limit_hits_bucket_valid;
alter table private.rate_limit_hits add constraint rate_limit_hits_bucket_valid
  check (bucket in ('poll_create', 'write', 'ai_summary'));

create or replace function public.consume_rate_limit(
  p_bucket text,
  p_subject text,
  p_limit integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not private.is_app_request() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_bucket is null or p_bucket not in ('poll_create', 'write', 'ai_summary')
    or p_subject is null or p_subject !~ '^[0-9a-f]{64}$'
    or p_limit is null or p_limit < 1
    or p_window_seconds is null or p_window_seconds not between 1 and 86400 then
    raise exception 'invalid rate limit arguments' using errcode = '22023';
  end if;

  -- Gleichzeitige Anfragen desselben Schluessels nacheinander abarbeiten.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(p_bucket || ':' || p_subject, 0)
  );

  delete from private.rate_limit_hits
  where bucket = p_bucket
    and subject = p_subject
    and created_at < now() - make_interval(secs => p_window_seconds);

  select count(*) into v_count
  from private.rate_limit_hits
  where bucket = p_bucket and subject = p_subject;

  if v_count >= p_limit then
    return false;
  end if;

  insert into private.rate_limit_hits (bucket, subject) values (p_bucket, p_subject);
  return true;
end;
$$;
-- Der Supabase-Linter warnt hier ("anon can execute SECURITY DEFINER"): das
-- ist gewollt, die App ruft die Funktion mit dem Anon-Key auf. Ohne
-- App-Schluessel bricht sie oben sofort ab.
revoke execute on function public.consume_rate_limit(text, text, integer, integer) from public, authenticated;
grant execute on function public.consume_rate_limit(text, text, integer, integer) to anon;

-- Missbrauchsschutz, Teil 1 (additiv): App-Schluessel und Bremse.
-- Siehe specs/005-missbrauchsschutz/data-model.md. Die Policies bleiben hier
-- noch offen - das Schloss kommt erst mit 0009, wenn der neue Code laeuft.

create schema if not exists private;
revoke all on schema private from public;
-- Nur damit die Policies (0009) private.is_app_request() aufrufen koennen;
-- das Schema ist nicht ueber die Datenbank-API erreichbar.
grant usage on schema private to anon, authenticated;

-- Fingerabdruck (SHA-256) des geheimen APP_DB_KEY. Genau eine Zeile. Der
-- Wert wird beim Einrichten per SQL eingetragen, nicht hier (quickstart.md).
create table if not exists private.app_key (
  id boolean primary key default true,
  key_hash text not null,
  created_at timestamptz not null default now(),
  constraint app_key_single_row check (id),
  constraint app_key_hash_format check (key_hash ~ '^[0-9a-f]{64}$')
);
revoke all on private.app_key from public, anon, authenticated;

-- Kommt die Anfrage von der App? Der Server schickt den Schluessel im
-- Kopfeintrag x-app-db-key (research.md Punkt 1).
create or replace function private.is_app_request()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.app_key
    where key_hash = encode(
      pg_catalog.sha256(
        convert_to(
          coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-app-db-key', ''),
          'UTF8'
        )
      ),
      'hex'
    )
  );
$$;
revoke execute on function private.is_app_request() from public;
grant execute on function private.is_app_request() to anon, authenticated;

-- Treffer der Bremse. subject ist ein HMAC der IP-Adresse, nie die IP selbst
-- (FR-012). Aufgeraeumt wird bei jedem Aufruf und stuendlich per Cron.
create table if not exists private.rate_limit_hits (
  id bigint generated always as identity primary key,
  bucket text not null,
  subject text not null,
  created_at timestamptz not null default now(),
  constraint rate_limit_hits_bucket_valid check (bucket in ('poll_create', 'write')),
  constraint rate_limit_hits_subject_format check (subject ~ '^[0-9a-f]{64}$')
);
create index if not exists rate_limit_hits_lookup_idx
  on private.rate_limit_hits (bucket, subject, created_at);
revoke all on private.rate_limit_hits from public, anon, authenticated;

-- Zaehlt atomar und liefert true, wenn die Aktion erlaubt ist (FR-005 bis
-- FR-007). Nur mit App-Schluessel aufrufbar.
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
  if p_bucket is null or p_bucket not in ('poll_create', 'write')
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

-- Alles aelter als 1 Stunde loeschen; mit dem stuendlichen Lauf ist nichts
-- aelter als 2 Stunden (FR-012, SC-005).
create or replace function private.purge_rate_limit_hits()
returns integer
language sql
security definer
set search_path = ''
as $$
  with deleted as (
    delete from private.rate_limit_hits
    where created_at < now() - interval '1 hour'
    returning 1
  )
  select count(*)::int from deleted;
$$;
revoke execute on function private.purge_rate_limit_hits() from public, anon, authenticated;

select cron.schedule(
  'purge-rate-limit-hits',
  '23 * * * *',
  'select private.purge_rate_limit_hits();'
);

-- 014: OpenAI-Fallback der KI-Zusammenfassung mit eigenem Key des
-- Organisators (specs/014-ki-openai-fallback). Enthaelt auch die
-- Pruefregel-Korrektur aus 0017, falls 0017 ohne sie angewendet wurde.

-- 1. Verschluesselte OpenAI-Keys, einer je Abstimmung. Klartext steht nie
--    in der Datenbank (AES-256-GCM in der App, Master-Key nur in Vercel).
create table if not exists public.poll_ai_keys (
  poll_id      uuid primary key references public.polls (id) on delete cascade,
  provider     text not null default 'openai' check (provider in ('openai')),
  key_version  smallint not null check (key_version between 1 and 32767),
  iv           text not null check (iv ~ '^[A-Za-z0-9_-]{16}$'),
  auth_tag     text not null check (auth_tag ~ '^[A-Za-z0-9_-]{22}$'),
  ciphertext   text not null check (char_length(ciphertext) between 20 and 400),
  key_hint     text not null check (key_hint ~ '^[A-Za-z0-9_-]{4}$'),
  check_status text not null default 'unchecked'
               check (check_status in ('valid', 'unchecked', 'invalid', 'no_quota', 'model_missing')),
  checked_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

alter table public.poll_ai_keys enable row level security;
drop policy if exists "poll_ai_keys_select_app" on public.poll_ai_keys;
drop policy if exists "poll_ai_keys_insert_app" on public.poll_ai_keys;
drop policy if exists "poll_ai_keys_update_app" on public.poll_ai_keys;
drop policy if exists "poll_ai_keys_delete_app" on public.poll_ai_keys;
create policy "poll_ai_keys_select_app" on public.poll_ai_keys for select using ((select private.is_app_request()));
create policy "poll_ai_keys_insert_app" on public.poll_ai_keys for insert with check ((select private.is_app_request()));
create policy "poll_ai_keys_update_app" on public.poll_ai_keys for update using ((select private.is_app_request())) with check ((select private.is_app_request()));
create policy "poll_ai_keys_delete_app" on public.poll_ai_keys for delete using ((select private.is_app_request()));

-- 2. Notfallablauf (Leck des Master-Keys): einmaliger Hinweis an den Organisator.
alter table public.polls add column if not exists ai_key_revoked_notice boolean not null default false;

-- 3. Neue Bremsen (fail-closed in der App): Pruefregel UND Whitelist.
alter table private.rate_limit_hits drop constraint if exists rate_limit_hits_bucket_valid;
alter table private.rate_limit_hits add constraint rate_limit_hits_bucket_valid
  check (bucket in ('poll_create', 'write', 'ai_summary', 'ai_summary_poll', 'ai_key_check', 'ai_key_check_ip'));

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
  if p_bucket is null or p_bucket not in ('poll_create', 'write', 'ai_summary', 'ai_summary_poll', 'ai_key_check', 'ai_key_check_ip')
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

-- 4. Aufraeumen: IP-Fingerabdruecke (auch ai_key_check_ip) weiter nach
--    1 Stunde (005/FR-012); nur die Zaehler je Abstimmung (ai_summary_poll,
--    ai_key_check - Subject = HMAC der Abstimmungs-ID, keine IP) nach 24 h.
create or replace function private.purge_rate_limit_hits()
returns integer
language sql
security definer
set search_path = ''
as $$
  with deleted as (
    delete from private.rate_limit_hits
    where (bucket not in ('ai_summary_poll', 'ai_key_check') and created_at < now() - interval '1 hour')
       or created_at < now() - interval '24 hours'
    returning 1
  )
  select count(*)::int from deleted;
$$;
revoke execute on function private.purge_rate_limit_hits() from public, anon, authenticated;

-- 015: Hilfe im Organisator-Bereich (RAG) - specs/015-rag-hilfe-chat.
-- Index aus Produkthandbuch und Datenschutzerklaerung (pgvector). Lesen nur
-- mit App-Schluessel (RLS), Schreiben nur ueber sync_help_chunks mit eigenem
-- Index-Schluessel (Kopfeintrag x-help-index-key, nur beim Betreiber lokal).
-- Wiederholbar (if not exists / create or replace / drop policy if exists).

-- 1. pgvector im Schema extensions
create extension if not exists vector with schema extensions;

-- 2. Abschnitte des Hilfe-Index. Nur oeffentliche Doku-Texte, keine
--    Abstimmungs- oder Personendaten. Kein Vektor-Index (< 100 Zeilen).
create table if not exists public.help_chunks (
  id              text primary key check (id ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(id) <= 100),
  doc             text not null check (doc in ('handbuch', 'datenschutz')),
  doc_title       text not null check (char_length(doc_title) between 1 and 100),
  source          text not null check (char_length(source) between 1 and 200),
  heading         text not null check (char_length(heading) between 1 and 300),
  chunk_index     integer not null check (chunk_index >= 0),
  content         text not null check (char_length(content) between 1 and 6000),
  content_hash    text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  embedding_model text not null check (char_length(embedding_model) between 1 and 100),
  embedding       extensions.vector(1536) not null,
  updated_at      timestamptz not null default now()
);

alter table public.help_chunks enable row level security;
drop policy if exists "help_chunks_select_app" on public.help_chunks;
create policy "help_chunks_select_app" on public.help_chunks
  for select using ((select private.is_app_request()));
-- Keine Schreib-Policies: geschrieben wird nur ueber sync_help_chunks.
revoke insert, update, delete on public.help_chunks from anon, authenticated;

-- 3. Schreib-Schluessel des Index (Muster wie private.app_key aus 0008).
create table if not exists private.help_index_key (
  id         boolean primary key default true,
  key_hash   text not null,
  created_at timestamptz not null default now(),
  constraint help_index_key_single_row check (id),
  constraint help_index_key_hash_format check (key_hash ~ '^[0-9a-f]{64}$')
);
revoke all on private.help_index_key from public, anon, authenticated;

create or replace function private.is_help_index_request()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with h as (
    select coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-help-index-key', '') as key
  )
  select char_length(h.key) >= 32
     and exists (
       select 1 from private.help_index_key k
       where k.key_hash = encode(pg_catalog.sha256(convert_to(h.key, 'UTF8')), 'hex')
     )
  from h;
$$;
revoke execute on function private.is_help_index_request() from public, anon, authenticated;

-- 4. Suche (security invoker: RLS greift, ohne App-Schluessel 0 Zeilen).
create or replace function public.match_help_chunks(p_query extensions.vector, p_count integer default 4)
returns table (
  id text,
  doc text,
  doc_title text,
  heading text,
  chunk_index integer,
  content text,
  similarity double precision
)
language sql
stable
security invoker
set search_path = ''
as $$
  select h.id, h.doc, h.doc_title, h.heading, h.chunk_index, h.content,
         1 - (h.embedding operator(extensions.<=>) p_query) as similarity
  from public.help_chunks h
  order by h.embedding operator(extensions.<=>) p_query
  limit least(greatest(coalesce(p_count, 4), 1), 10);
$$;
revoke execute on function public.match_help_chunks(extensions.vector, integer) from public, authenticated;
grant execute on function public.match_help_chunks(extensions.vector, integer) to anon;

create or replace function public.help_index_ready()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (select 1 from public.help_chunks h where h.embedding_model = 'text-embedding-3-small');
$$;
revoke execute on function public.help_index_ready() from public, authenticated;
grant execute on function public.help_index_ready() to anon;

-- 5. Stand und Abgleich - nur mit Index-Schluessel.
create or replace function public.help_index_state()
returns table (id text, content_hash text)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_help_index_request() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query select h.id, h.content_hash from public.help_chunks h order by h.id;
end;
$$;
revoke execute on function public.help_index_state() from public, authenticated;
grant execute on function public.help_index_state() to anon;

create or replace function public.sync_help_chunks(p_rows jsonb, p_keep_ids text[] default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_upserted integer := 0;
  v_deleted integer := 0;
begin
  if not private.is_help_index_request() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 20 then
    raise exception 'invalid rows' using errcode = '22023';
  end if;

  insert into public.help_chunks
    (id, doc, doc_title, source, heading, chunk_index, content, content_hash, embedding_model, embedding, updated_at)
  select r.id, r.doc, r.doc_title, r.source, r.heading, r.chunk_index, r.content, r.content_hash,
         r.embedding_model, r.embedding::extensions.vector(1536), now()
  from jsonb_to_recordset(p_rows) as r(
    id text, doc text, doc_title text, source text, heading text, chunk_index integer,
    content text, content_hash text, embedding_model text, embedding text
  )
  on conflict (id) do update set
    doc = excluded.doc,
    doc_title = excluded.doc_title,
    source = excluded.source,
    heading = excluded.heading,
    chunk_index = excluded.chunk_index,
    content = excluded.content,
    content_hash = excluded.content_hash,
    embedding_model = excluded.embedding_model,
    embedding = excluded.embedding,
    updated_at = now();
  get diagnostics v_upserted = row_count;

  if p_keep_ids is not null then
    if cardinality(p_keep_ids) = 0 then
      raise exception 'empty keep list' using errcode = '22023';
    end if;
    delete from public.help_chunks h where not (h.id = any (p_keep_ids));
    get diagnostics v_deleted = row_count;
  end if;

  return jsonb_build_object('upserted', v_upserted, 'deleted', v_deleted);
end;
$$;
revoke execute on function public.sync_help_chunks(jsonb, text[]) from public, authenticated;
grant execute on function public.sync_help_chunks(jsonb, text[]) to anon;

-- 6. Bremsen: help_question (IP, 1 h Aufbewahrung) und help_question_poll
--    (je Abstimmung, 24 h). Funktionskoerper sonst wie 0018.
alter table private.rate_limit_hits drop constraint if exists rate_limit_hits_bucket_valid;
alter table private.rate_limit_hits add constraint rate_limit_hits_bucket_valid
  check (bucket in ('poll_create', 'write', 'ai_summary', 'ai_summary_poll', 'ai_key_check', 'ai_key_check_ip',
                    'help_question', 'help_question_poll'));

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
  if p_bucket is null or p_bucket not in ('poll_create', 'write', 'ai_summary', 'ai_summary_poll', 'ai_key_check', 'ai_key_check_ip',
                                          'help_question', 'help_question_poll')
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
revoke execute on function public.consume_rate_limit(text, text, integer, integer) from public, authenticated;
grant execute on function public.consume_rate_limit(text, text, integer, integer) to anon;

create or replace function private.purge_rate_limit_hits()
returns integer
language sql
security definer
set search_path = ''
as $$
  with deleted as (
    delete from private.rate_limit_hits
    where (bucket not in ('ai_summary_poll', 'ai_key_check', 'help_question_poll') and created_at < now() - interval '1 hour')
       or created_at < now() - interval '24 hours'
    returning 1
  )
  select count(*)::int from deleted;
$$;
revoke execute on function private.purge_rate_limit_hits() from public, anon, authenticated;

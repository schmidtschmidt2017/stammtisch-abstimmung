# Contract: Datenbank-Funktionen (Migration `0019_help_chunks.sql`)

Alle Funktionen haben `set search_path = ''` und voll qualifizierte Namen. Der Vektor-Operator wird als `operator(extensions.<=>)` geschrieben.

Tabelle und Constraints stehen in [data-model.md](../data-model.md#4-tabelle-publichelp_chunks-migration-0019_help_chunkssql).

## Reihenfolge in der Migration

1. `create extension if not exists vector with schema extensions;`
2. `public.help_chunks` mit RLS, Lese-Policy `help_chunks_select_app`, `revoke insert, update, delete … from anon, authenticated`
3. `private.help_index_key` und `private.is_help_index_request()`
4. `public.match_help_chunks`, `public.help_index_ready`, `public.help_index_state`, `public.sync_help_chunks` mit Grants
5. Bremsen:
   - Prüfregel `rate_limit_hits_bucket_valid` um `help_question` und `help_question_poll` erweitern
   - `public.consume_rate_limit` (Whitelist) und `private.purge_rate_limit_hits()` (`help_question_poll` nach 24 h) neu anlegen, Körper sonst wie 0018

Die Migration ist wiederholbar: `if not exists`, `drop policy if exists`, `create or replace`.

## `public.match_help_chunks(p_query extensions.vector, p_count integer default 4)`

| | |
|---|---|
| Rückgabe | `table (id text, doc text, doc_title text, heading text, chunk_index integer, content text, similarity double precision)` |
| Art | `language sql stable security invoker` – RLS greift: ohne gültigen `x-app-db-key` gibt es **0 Zeilen** |
| Logik | `order by embedding <=> p_query asc`, `similarity = 1 - (embedding <=> p_query)`, `limit least(greatest(coalesce(p_count, 4), 1), 10)` |
| Schwelle | **keine** in SQL. Die App filtert, damit die Logs auch Werte unter der Schwelle zeigen (Kalibrierung). |
| Fehler | anderer Vektor-Dimension → Postgres-Fehler `22000`. Die App macht daraus `UNAVAILABLE` + Konfigurationslog. |
| Grants | `revoke execute … from public, authenticated; grant execute … to anon;` |
| Aufruf | `supabase.rpc("match_help_chunks", { p_query: number[1536], p_count: 4 }).abortSignal(signal)` |

## `public.help_index_ready()`

| | |
|---|---|
| Rückgabe | `boolean`: `true`, wenn mindestens 1 Zeile mit `embedding_model = 'text-embedding-3-small'` lesbar ist |
| Art | `language sql stable security invoker` (RLS wie oben) |
| Zweck | Schritt 8 der Action: leerer bzw. nicht lesbarer Index wird **vor** dem Zählen und vor OpenAI erkannt (Spec, Grenzfall) |
| Grants | wie `match_help_chunks` |

## `public.help_index_state()`

| | |
|---|---|
| Rückgabe | `table (id text, content_hash text)`, sortiert nach `id` |
| Art | `language plpgsql stable security definer` |
| Prüfung | `if not private.is_help_index_request() then raise exception 'forbidden' using errcode = '42501'; end if;` |
| Zweck | Der Aufbau-Befehl erkennt neu / geändert / unverändert / entfernt, ohne vorher Embeddings zu erzeugen |
| Grants | `revoke … from public, authenticated; grant … to anon;` (Anon-Key + Kopfeintrag `x-help-index-key`) |

## `public.sync_help_chunks(p_rows jsonb, p_keep_ids text[] default null)`

| | |
|---|---|
| Rückgabe | `jsonb`: `{ "upserted": n, "deleted": m }` |
| Art | `language plpgsql volatile security definer` |
| Prüfung | wie `help_index_state` (`42501`) |
| Eingabe | `p_rows`: JSON-Array mit höchstens **20** Objekten `{id, doc, doc_title, source, heading, chunk_index, content, content_hash, embedding_model, embedding: number[1536]}`, sonst `22023`. Die Constraints der Tabelle prüfen jedes Feld. |
| Anlegen/Ersetzen | `insert … select … from jsonb_to_recordset(p_rows) as r(…, embedding text)` mit `r.embedding::extensions.vector(1536)` `on conflict (id) do update set` (alle Felder, `updated_at = now()`) |
| Entfernen | nur wenn `p_keep_ids is not null`: leere Liste ergibt `22023` (schützt vor versehentlichem Leeren); sonst `delete … where not (id = any (p_keep_ids))` |
| Transaktion | ein Aufruf = eine Transaktion. Der Befehl schickt erst alle geänderten Zeilen in Paketen zu 10, dann einen Aufruf `('[]', <alle IDs>)` zum Aufräumen. |
| Grants | wie `help_index_state` |

## Bremsen (Änderung an 0018)

- Prüfregel und Whitelist: `('poll_create', 'write', 'ai_summary', 'ai_summary_poll', 'ai_key_check', 'ai_key_check_ip', 'help_question', 'help_question_poll')`.
- Purge: `bucket not in ('ai_summary_poll', 'ai_key_check', 'help_question_poll')` nach 1 h, alle anderen nach 24 h.

## Einmalige Einrichtung durch den Betreiber (nicht in der Migration)

Wie bei `private.app_key` (005): Schlüssel und Fingerabdruck lokal erzeugen und **nur den Fingerabdruck** im SQL-Editor eintragen. So steht der Klartext nie im SQL-Verlauf.

```sql
insert into private.help_index_key (key_hash) values ('<sha256 hex>')
on conflict (id) do update set key_hash = excluded.key_hash, created_at = now();
```

Den Befehl zum Erzeugen von Schlüssel und Fingerabdruck nennt [quickstart.md](../quickstart.md#einrichtung-einmalig).

## Prüfungen nach dem Anwenden (SQL)

| Prüfung | Erwartung |
|---|---|
| `select extversion from pg_extension where extname = 'vector'` | `0.8.2` |
| `select relrowsecurity from pg_class where oid = 'public.help_chunks'::regclass` | `true` |
| `select count(*) from pg_policies where tablename = 'help_chunks'` | `1` (nur select) |
| `select pg_get_constraintdef(oid) from pg_constraint where conname = 'rate_limit_hits_bucket_valid'` | enthält `help_question_poll` |
| Supabase-Advisor (Security) | keine neuen Warnungen außer den bekannten „anon can execute SECURITY DEFINER“ (gewollt, wie `consume_rate_limit`) |

# Data Model: Missbrauchsschutz

## Schema `private` (NEU)

Nicht über die Datenbank-API (PostgREST) erreichbar. `anon` erhält nur `usage` auf das Schema und `execute` auf `private.is_app_request()`, damit die Policies die Funktion aufrufen können.

### private.app_key

| Spalte | Typ | Regel |
| --- | --- | --- |
| `id` | `boolean` PK, default `true` | `check (id)`: genau eine Zeile |
| `key_hash` | `text not null` | `check (key_hash ~ '^[0-9a-f]{64}$')`, SHA-256 von `APP_DB_KEY` |
| `created_at` | `timestamptz not null default now()` | |

Keine Rechte für `public`, `anon`, `authenticated`. Befüllt per SQL beim Einrichten, nicht per Migration (der Fingerabdruck gehört nicht ins Repo).

### private.rate_limit_hits

| Spalte | Typ | Regel |
| --- | --- | --- |
| `id` | `bigint generated always as identity` PK | |
| `bucket` | `text not null` | `check (bucket in ('poll_create', 'write'))` |
| `subject` | `text not null` | `check (subject ~ '^[0-9a-f]{64}$')`, HMAC der IP |
| `created_at` | `timestamptz not null default now()` | |

Index `(bucket, subject, created_at)`. Keine Rechte für `anon`.

## Funktionen

| Funktion | Art | Zweck |
| --- | --- | --- |
| `private.is_app_request() returns boolean` | `stable security definer`, `search_path = ''` | `true`, wenn `sha256(request.headers->>'x-app-db-key')` = `private.app_key.key_hash` |
| `public.consume_rate_limit(p_bucket text, p_subject text, p_limit int, p_window_seconds int) returns boolean` | `volatile security definer`, `search_path = ''` | ohne App-Schlüssel `raise 42501`; Eingaben prüfen; Advisory-Lock; Aufräumen; zählen; ggf. einfügen |
| `private.purge_rate_limit_hits() returns integer` | `security definer` | löscht Treffer älter als 1 Stunde; pg_cron stündlich (`'23 * * * *'`) |

## Policies (Migration 0009, ersetzen die offenen Policies aus 0004/0005)

| Tabelle | select | insert | delete |
| --- | --- | --- | --- |
| polls | app | app | – |
| options | app | app | – |
| votes | app | app | app |
| arguments | app | app | app |
| argument_agreements | app | app | app |

"app" = `using / with check ((select private.is_app_request()))`. Update-Policies gibt es weiterhin keine.

## Grenzwerte (`lib/limits.ts`)

| Bucket | Grenze | Zeitraum |
| --- | --- | --- |
| `poll_create` | 5 | 3600 s |
| `write` | 30 | 60 s |

## Umgebungsvariable

`APP_DB_KEY` – nur serverseitig (kein `NEXT_PUBLIC_`). Vercel: Typ *sensitive*, Production + Preview. Lokal: `.env.local`.

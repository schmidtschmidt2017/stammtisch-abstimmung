---

description: "Task list for feature 005 – Missbrauchsschutz"
---

# Tasks: Missbrauchsschutz (Rate-Limiting und gesperrter Datenbankzugang)

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/server-actions.md](./contracts/server-actions.md), [quickstart.md](./quickstart.md)

**Tests**: Unit-Tests für `lib/rate-limit.ts`; Schloss per direkter REST-Prüfung; Bremse und Regression per Browser-Skript (quickstart.md).

## Phase 1: Setup

- [X] T001 `supabase/migrations/0008_app_key_rate_limit.sql`: Schema `private` (`revoke all from public`, `grant usage to anon, authenticated`); Tabelle `private.app_key` (`id boolean primary key default true check (id)`, `key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$')`, `created_at`); `private.is_app_request()` (`stable security definer set search_path = ''`, `nullif(current_setting('request.headers', true), '')::json ->> 'x-app-db-key'`, Vergleich `encode(sha256(convert_to(…, 'UTF8')), 'hex')`), `execute` nur für `anon, authenticated`; Tabelle `private.rate_limit_hits` (`bucket` check `in ('poll_create','write')`, `subject` check 64 Hex, Index); `public.consume_rate_limit(...)` laut data-model (ohne App-Schlüssel `42501`, Eingabeprüfung, `pg_advisory_xact_lock(hashtextextended(bucket || ':' || subject, 0))`, Aufräumen, Zählen, Einfügen), `execute` nur `anon`; `private.purge_rate_limit_hits()` + `cron.schedule('purge-rate-limit-hits', '23 * * * *', …)`; Policies unverändert
- [X] T002 0008 anwenden (Supabase-MCP), `APP_DB_KEY` erzeugen, Fingerabdruck in `private.app_key` eintragen (SQL, nicht im Repo), `APP_DB_KEY` in Vercel (sensitive, Production + Preview) und `.env.local`; `get_advisors` security prüfen

## Phase 2: Foundational

- [X] T003 [P] `lib/limits.ts`: `RATE_LIMITS = { poll_create: { limit: 5, windowSeconds: 3600 }, write: { limit: 30, windowSeconds: 60 } }`, `write.limit` lokal per `RATE_LIMIT_WRITE_PER_MINUTE` überschreibbar; `RATE_LIMIT_MESSAGES` (Texte aus contracts)
- [X] T004 [P] `lib/rate-limit.ts`: `clientIp(headers)` (`x-real-ip` → erster `x-forwarded-for` → `"unbekannt"`, getrimmt), `clientSubject(ip, key)` = HMAC-SHA256 hex; `consumeRateLimit(bucket)` (liest `headers()`, `APP_DB_KEY`; ohne Schlüssel oder bei RPC-Fehler `true` + `console.error`)
- [X] T005 [P] `tests/unit/rate-limit.test.ts`: IP-Ermittlung (Reihenfolge, Leerzeichen, fehlend), Kennung 64 Hex, deterministisch, abhängig vom Schlüssel, enthält IP nicht; Grenzwerte
- [X] T006 `lib/supabase/server.ts`: `global: { headers: { "x-app-db-key": APP_DB_KEY } }` wenn gesetzt, sonst einmal `console.error`

## Phase 3: US1 – Schloss (P1)

- [X] T007 [US1] `supabase/migrations/0009_lock_api.sql`: alle offenen Policies aus 0004/0005 droppen, `*_app`-Policies laut data-model anlegen (`(select private.is_app_request())`)
- [X] T008 [US1] `tests/integration/supabase-test-client.ts`: Header aus `APP_DB_KEY` mitsenden

## Phase 4: US2 – Bremse Einträge (P1)

- [X] T009 [US2] `app/poll/[token]/actions.ts`: `setDisplayNameAction`, `addOptionAction`, `saveVotesAction` nach Validierung `consumeRateLimit("write")`, sonst `RATE_LIMITED`; State-Typen erweitern
- [X] T010 [US2] `app/poll/[token]/argument-actions.ts`: `addArgumentAction`, `setAgreementAction`, `deleteArgumentAction` nach `resolveContext`/Validierung `consumeRateLimit("write")`, sonst `RATE_LIMITED`; Fehlertypen erweitern
- [X] T011 [US2] UI: `display-name-dialog.tsx`, `option-add-form.tsx`, `option-list.tsx` (Stimmen speichern), `argument-panel.tsx` (Schreiben, Zustimmen → zurückspringen, Löschen) zeigen die Meldung aus `RATE_LIMIT_MESSAGES`

## Phase 5: US3 – Bremse Abstimmungen (P2)

- [X] T012 [US3] `app/actions.ts` `createPoll`: nach Validierung `consumeRateLimit("poll_create")`, sonst `RATE_LIMITED`; `components/poll-form.tsx` Meldung, Eingaben bleiben

## Phase 6: Polish

- [X] T013 [P] `app/datenschutz/page.tsx`: Abschnitt Missbrauchsschutz (Pseudonym der IP, Zweck, Art. 6 Abs. 1 lit. f, höchstens 2 Stunden); Speicherdauer-Abschnitt ergänzen
- [X] T014 [P] `.env.local.example` (`APP_DB_KEY`, `RATE_LIMIT_WRITE_PER_MINUTE`), README (Abschnitt Missbrauchsschutz)
- [X] T015 Tests, Typprüfung, Lint, Build
- [X] T016 Lokal: Bremse (Szenario 2, 3) und Regression (Szenario 4) gegen Production-DB ohne Schloss; Test-Abstimmungen löschen
- [X] T017 Commit, Push, Vercel-Deployment prüfen, online kurz testen
- [X] T018 0009 anwenden (Schloss), Szenario 1 (direkter Zugriff) und Online-Test, `get_advisors`; Test-Daten löschen

## Dependencies

T001 → T002 → (T003–T006) → Stories → T015 → T016 → T017 → T018. T007 wird erst in T018 angewendet.

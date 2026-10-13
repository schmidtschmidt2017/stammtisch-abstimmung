---

description: "Task list for feature 014 – KI-Zusammenfassung: OpenAI-Fallback mit eigenem Key des Organisators"
---

# Tasks: KI-Zusammenfassung – automatischer OpenAI-Fallback mit eigenem Key des Organisators

**Input**: Design documents from `/specs/014-ki-openai-fallback/`

**Prerequisites**: plan.md, spec.md (keine research.md / data-model.md / contracts/ – der Entwurf steht in der Spec)

**Tests**: Pflicht nach `.claude/rules/project-quality.md` („Every feature requires a test“): Jeder Test wird zuerst **rot** gesehen, danach folgt der Code. Browser-Tests mit puppeteer-core gegen `next start` (Skripte im Scratchpad, nicht im Repo).

**Organization**: Nach User Stories der Spec (US1–US6). Stand 2026-10-13: ausgeliefert und online geprüft (`[X]`); offen sind nur T044 (optional) und T053 (Testabstimmungen aufräumen, durch den Nutzer).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: parallel möglich (andere Dateien, keine offenen Abhängigkeiten)
- **[Story]**: zugehörige User Story (US1 … US6)
- Pfade relativ zum Repository (`lib/`, `app/`, `components/`, `supabase/`, `tests/unit/`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Abhängigkeiten und Konfiguration

- [X] T001 Paket `server-only` als Abhängigkeit hinzufügen in package.json
- [X] T002 [P] Variablen `AI_KEY_ENCRYPTION_KEYS`, `OPENAI_MODEL`, `RATE_LIMIT_AI_SUMMARY_POLL_PER_DAY` (ohne Werte, mit Erklärung) ergänzen in .env.local.example
- [X] T003 [P] Lokalen Master-Key (eigener Wert, `1:<base64 32 Byte>`) eintragen in .env.local (nicht im Repo)
- [X] T004 Offene Punkte klären und in specs/014-ki-openai-fallback/spec.md nachtragen: Vercel `maxDuration = 60` erlaubt, Supabase Free-Tarif ohne Backups

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Datenbank, Bremsen, reine Bausteine – Voraussetzung für alle Stories

**⚠️ CRITICAL**: Keine Story ohne diese Phase

- [X] T005 Migration schreiben in supabase/migrations/0018_poll_ai_keys.sql: Tabelle `public.poll_ai_keys` (`poll_id` PK FK `on delete cascade`, `key_version` 1–32767, `iv` `^[A-Za-z0-9_-]{16}$`, `auth_tag` `^[A-Za-z0-9_-]{22}$`, `ciphertext` 20–400 Zeichen, `key_hint` `^[A-Za-z0-9_-]{4}$`, `check_status` in `valid|unchecked|invalid|no_quota|model_missing`), 4 RLS-Policies mit `private.is_app_request()`, Spalte `polls.ai_key_revoked_notice`, Prüfregel `rate_limit_hits_bucket_valid` + Whitelist in `consume_rate_limit` um `ai_summary_poll`, `ai_key_check`, `ai_key_check_ip`, `purge_rate_limit_hits` (nur `ai_summary_poll`/`ai_key_check` 24 h)
- [X] T006 Migration 0018 im Supabase-SQL-Editor anwenden (durch den Nutzer) und prüfen: Tabelle, RLS, 4 Policies, Spalte, Prüfregel mit allen Buckets, Purge 24 h, Cron-Job vorhanden
- [X] T007 [P] Test zuerst (rot) in tests/unit/rate-limit.test.ts: `STRICT_RATE_LIMITS` (20/86400, `ai_key_check_ip` 5/3600 eigener Bucket, `ai_key_check` 5/86400), `pollSubject` 64 Hex ohne IP, `consumeStrictRateLimit` fail-closed (ohne `APP_DB_KEY` → `error`), Override nur außerhalb Production und ≤ 20
- [X] T008 Strenge Bremsen umsetzen in lib/limits.ts (`STRICT_RATE_LIMITS`, `strictLimitFromEnv`, Meldungen `ai_summary_poll`/`ai_key_check`) und lib/rate-limit.ts (`pollSubject`, `consumeStrictRateLimit`)
- [X] T009 [P] Test zuerst (rot) in tests/unit/ai-summary-prompts.test.ts: Prompts exakt gegen specs/013-ki-zusammenfassung/n8n-workflow.json, `buildPollText` gegen den n8n-Code-Knoten (`new Function`, Grenzfälle 61 Optionen/21 Argumente), `limitForOpenAi` ≤ 40 000 Zeichen
- [X] T010 Prompts und Textaufbereitung umsetzen in lib/ai-summary-prompts.ts
- [X] T011 [P] Test zuerst (rot) in tests/unit/ai-key-crypto.test.ts: Roundtrip, neuer IV, AAD (andere Abstimmung → null), Manipulation, Rotation, `parseMasterKeys`, `checkOpenAiKeyFormat` (`ok|format|admin`)
- [X] T012 Verschlüsselung umsetzen in lib/ai-key-crypto.ts (AES-256-GCM) und Format/Anzeige ohne Krypto in lib/ai-key-format.ts
- [X] T013 [P] Test zuerst (rot) in tests/unit/ai-summary.test.ts: Teilnehmer-Meldungen, Kennzeichnung und Wartehinweis ohne „n8n“/„Claude“/„OpenAI“; `AI_KEY_*`-Meldungen für den Organisator
- [X] T014 Fehlercodes `POLL_LIMIT`, `AI_KEY_INVALID`, `AI_KEY_NO_QUOTA`, `AI_KEY_MODEL_MISSING`, `AI_SUMMARY_DISCLAIMER`, `AI_SUMMARY_WAIT_HINT` ergänzen in lib/ai-summary.ts
- [X] T015 Speicher-Modul (`server-only`, nur Hinweis/Status nach außen, Status-Update nur für geladenen IV, `updated_at` nur beim Speichern) umsetzen in lib/ai-key-store.ts

**Checkpoint**: Fundament fertig

---

## Phase 3: User Story 1 – n8n läuft (Priority: P1) 🎯 MVP

**Goal**: Verhalten wie 013 – bei funktionierendem n8n kein OpenAI-Aufruf, keine Zählung, auch bei Kategorie `unknown` kein Fallback.

**Independent Test**: Mit echtem n8n „Zusammenfassen lassen“ → Text in ca. 10 s, Log `provider: n8n`, keine OpenAI-Nutzung.

- [X] T016 [P] [US1] Test zuerst (rot) in tests/unit/ai-summary-pipeline.test.ts: n8n ok → OpenAI 0×, Zählung 0×; n8n 2xx mit `unknown` → Text, kein Fallback; `callN8nSummary` ordnet 2xx/leer/kein JSON/502/Netzwerk/Timeout/fehlende Variablen richtig ein
- [X] T017 [US1] n8n-Aufruf (Timeout 25 s, Timeout auch beim Body-Lesen) und Ablauf-Grundgerüst `runAiSummaryPipeline` umsetzen in lib/ai-summary-fallback.ts
- [X] T018 [US1] Action auf die Pipeline umstellen (Deadline 50 s, `after()` für Status/Log, nur `requestAiSummaryAction` exportiert) in app/poll/[token]/ai-summary-actions.ts; `maxDuration = 60` in app/poll/[token]/page.tsx
- [X] T019 [US1] Button absichern (try/catch → `UNAVAILABLE`), neue Kennzeichnung und Wartehinweis in components/ai-summary-button.tsx
- [X] T020 [US1] Browser-Regression mit echtem n8n (Zusammenfassung erscheint, nur beim Klickenden) – 200 Prüfungen grün

**Checkpoint**: US1 unverändert lauffähig

---

## Phase 4: User Story 2 – n8n ausgefallen, Key hinterlegt (Priority: P1)

**Goal**: Bei Ausfall von n8n liefert OpenAI mit dem Key des Organisators dieselbe Einordnung und Zusammenfassung, ohne Anbieterhinweis, spätestens nach 50 s.

**Independent Test**: n8n absichtlich nicht erreichbar, gültiger Key hinterlegt → Zusammenfassung erscheint; Log `provider: openai`.

- [X] T021 [P] [US2] Test zuerst (rot) in tests/unit/openai-summary.test.ts: Request-Body nur mit erlaubten Feldern, `store:false`, Schema strict; `redirect:"error"`, `no-store`; `extractOutputText` (reasoning/refusal/incomplete); low_participation = 1 Aufruf; unbrauchbare Einordnung = unknown-Text; Deadline vor der Zusammenfassung
- [X] T022 [US2] OpenAI-Aufruf (`/v1/responses`, Modell aus `OPENAI_MODEL`, Standard `gpt-6-luna`) umsetzen in lib/openai-summary.ts
- [X] T023 [US2] Test zuerst (rot) in tests/unit/ai-summary-pipeline.test.ts: Fallback bei missing_env/network/timeout/http/unusable, Zählung genau 1× vor OpenAI, eine Logzeile ohne Key
- [X] T024 [US2] Fallback-Zweig (Key laden, entschlüsseln, Format prüfen, zählen, OpenAI) umsetzen in lib/ai-summary-fallback.ts
- [X] T025 [US2] Test mit echtem OpenAI-Key des Nutzers lokal (n8n nicht erreichbar, Port 3102): Speichern → `SAVED_VALID`/`SAVED_MODEL_MISSING`, Zusammenfassung über OpenAI; damit Modell-ID `gpt-6-luna` und `temperature` klären, bei Bedarf `OPENAI_MODEL` bzw. Bodies in lib/openai-summary.ts anpassen und in specs/014-ki-openai-fallback/spec.md („Offene Punkte“ 1 und 2) nachtragen
  - Erledigt 2026-10-13, direkt über lib/openai-summary.ts: Key-Prüfung mit `gpt-6-luna` gültig (1,1 s), Durchlauf mit Einordnung und Zusammenfassung OK (4,9 s, 2 Anfragen).
  - Im Browser gegen Port 3102 (n8n antwortet 500): echter Key → „funktioniert“ (`SAVED_VALID`), ein Teilnehmer bekommt die Zusammenfassung über OpenAI in 4,4 s (Log: `provider: 'openai'`, 2 request-ids), ohne Anbieter-Namen; der Key wurde danach entfernt.
  - `temperature` 0 bzw. 0,4 wird angenommen, Bodies und `OPENAI_MODEL` bleiben unverändert (spec.md, Offene Punkte 1 und 2).

**Checkpoint**: Fallback funktioniert mit echtem Key

---

## Phase 5: User Story 3 – n8n ausgefallen, kein brauchbarer Key (Priority: P1)

**Goal**: Ohne Key, mit gesperrtem Teilnehmer oder Key-Status `invalid`/`no_quota`/`model_missing` kein OpenAI-Aufruf und keine Zählung; Teilnehmer sehen „gerade nicht verfügbar“, der Organisator den passenden Hinweis.

**Independent Test**: n8n meldet 500, kein Key → Meldung nach ca. 1 s; n8n hängt → Meldung nach ca. 25 s, Seite bleibt heil.

- [X] T026 [P] [US3] Test zuerst (rot) in tests/unit/ai-summary-pipeline.test.ts: kein Key, gesperrt, invalid/no_quota/model_missing (je Rolle), Master-Key fehlt, Entschlüsselung/Format scheitert, zu wenig Restzeit – jeweils OpenAI 0×, Zählung 0×, `skipReason` im Log
- [X] T027 [US3] Fallback-Voraussetzungen und Rollen-Fehlercodes umsetzen in lib/ai-summary-fallback.ts
- [X] T028 [US3] Browser-Test: n8n 500 ohne Key → „nicht verfügbar“ in 1,0 s; n8n hängt → 25,7 s; kein Anbietername sichtbar

**Checkpoint**: Ausfälle ohne Key sauber abgefangen

---

## Phase 6: User Story 4 – Organisator verwaltet seinen Key (Priority: P1)

**Goal**: Key im Organisator-Bereich mit Einverständnis speichern (vorher bei OpenAI prüfen), testen, ersetzen, entfernen; Key nie im Browser oder Log.

**Independent Test**: Als Organisator Key speichern → Statuszeile „Hinterlegt: sk-…AbCd · funktioniert · geprüft am …“; Teilnehmer sehen den Bereich nicht.

- [X] T029 [P] [US4] Test zuerst (rot) in tests/unit/ai-key-flow.test.ts: `saveAiKeyFlow` (Einverständnis, Format, Admin, Master-Key, Prüf-Bremse, 401 nicht speichern, valid/model_missing/unchecked), `testAiKeyFlow`, `formatAiKeyStatusLine` (Berliner Datum, `usable=false`), Notfall-Hinweis
- [X] T030 [US4] Speichern/Testen und Meldungen umsetzen in lib/ai-key-flow.ts; `validateOpenAiKey` (`GET /v1/models`) in lib/openai-summary.ts
- [X] T031 [P] [US4] Test zuerst (rot) in tests/unit/action-exports.test.ts: Action-Dateien exportieren nur ihre eine Action, Store/OpenAI-Module sind `server-only`
- [X] T032 [US4] Server Action `setAiKeyAction` (`requireOrganizer`, `write`, Prüf-Bremse IP + Abstimmung) umsetzen in app/poll/[token]/ai-key-actions.ts
- [X] T033 [US4] `getPoll` liefert `aiKey` und `aiKeyRevokedNotice` nur für den Organisator in app/poll/[token]/actions.ts
- [X] T034 [P] [US4] Test zuerst (rot) in tests/unit/client-bundle.test.ts: Kette ab components/ai-key-form.tsx ohne `node:crypto`/Store/OpenAI-Modul
- [X] T035 [US4] Formular (Label, `aria-*`, Einverständnis, Passwortmanager-Attribute, Rückfrage beim Entfernen, `min-h-10`) in components/ai-key-form.tsx; Einbindung in components/organizer-box.tsx und app/poll/[token]/page.tsx
- [X] T036 [US4] Browser-Test: Formular nur für Organisator, Feldattribute, Einverständnis/Format/Admin abgelehnt, ausgedachter Key von OpenAI echt abgelehnt (401) und nicht gespeichert, Key nicht in der Seite

**Checkpoint**: Key-Verwaltung vollständig

---

## Phase 7: User Story 5 – Kostenschutz (Priority: P1)

**Goal**: Höchstens 20 OpenAI-Durchläufe je Abstimmung in 24 h (auch fehlgeschlagene), IP-Bremse 3/10 min greift wirklich, Key-Prüfungen begrenzt – alles fail-closed.

**Independent Test**: 21. Durchlauf → `POLL_LIMIT` ohne OpenAI; 4. Klick in 10 min → `RATE_LIMITED`.

- [X] T037 [P] [US5] Test zuerst (rot) in tests/unit/ai-summary-pipeline.test.ts: `limited` → `POLL_LIMIT`, `error` → `UNAVAILABLE`, beides ohne OpenAI; Zählung nur vor OpenAI
- [X] T038 [US5] Zählung im Fallback (fail-closed) in lib/ai-summary-fallback.ts und Verdrahtung `consumeStrictRateLimit("ai_summary_poll")` in app/poll/[token]/ai-summary-actions.ts
- [X] T039 [US5] Browser-Test: IP-Bremse `ai_summary` greift (nach 0018 erstmals wirksam)

**Checkpoint**: Kosten begrenzt

---

## Phase 8: User Story 6 – Key-Probleme beim Einsatz (Priority: P2)

**Goal**: 401 → `invalid`, 429 Abrechnung → `no_quota`, 404 `model_not_found` → `model_missing`; Organisator bekommt den Hinweis, Teilnehmer „nicht verfügbar“; Status-Update und Neu-Verschlüsselung in einem Schreibvorgang.

**Independent Test**: Gespeicherten Key bei OpenAI widerrufen, n8n aus → Organisator sieht „Dein OpenAI-Schlüssel wurde abgelehnt …“, Statuszeile „von OpenAI abgelehnt“.

- [X] T040 [P] [US6] Test zuerst (rot) in tests/unit/openai-summary.test.ts: `classifyOpenAiError` für 401, 403 (Region vs. sonst), 404 model_not_found, 429 Abrechnung vs. Rate, 400, 5xx
- [X] T041 [US6] Fehlerzuordnung inkl. `Retry-After` umsetzen in lib/openai-summary.ts
- [X] T042 [P] [US6] Test zuerst (rot) in tests/unit/ai-summary-pipeline.test.ts: Status mit geladenem IV; nach Rotation Status + Neu-Verschlüsselung in einem Aufruf; Logzeile mit Dauer, Fehlername, Retry-After
- [X] T043 [US6] Status-Update/Re-Encrypt (ein Schreibvorgang) in lib/ai-summary-fallback.ts und lib/ai-key-store.ts
- [ ] T044 [US6] Online prüfen mit echtem Key: Organisator-Hinweis bei abgelehntem Key (Key bei OpenAI widerrufen oder Testkey) – optional nach T025

**Checkpoint**: Fehlerfälle beim Einsatz abgedeckt

---

## Phase 9: Polish & Cross-Cutting Concerns

**Purpose**: Recht, Doku, Review, Auslieferung

- [X] T045 [P] Test zuerst (rot) in tests/unit/legal.test.ts: `AI_PROVIDER_NOTICE` nennt KI-Zusammenfassung, Anthropic, OpenAI; `LEGAL_STAND` = „Oktober 2026“
- [X] T046 Datenschutz in app/(standard)/datenschutz/page.tsx (Abschnitte 3, 5, 6, 7 „Sonstige Empfänger“ – OpenAI nicht als Auftragsverarbeiter, 8), Hinweis in components/display-name-dialog.tsx, Konstanten in lib/legal.ts
- [X] T047 [P] README (Ablauf, Kosten, n8n abschalten per Redeploy, Rotation, Notfallablauf) in README.md
- [X] T048 Code-Review mit 15 Agenten (9 Funde bestätigt, 2 widerlegt) und Behebung: eigener Bucket `ai_key_check_ip`, Browser-Paket ohne Krypto (im Build geprüft: 0 Treffer), ein Schreibvorgang je Key-Zeile, vollständige Logzeile, Notfall-Hinweis angezeigt
- [X] T049 Gesamtprüfung lokal: 237 Unit-Tests, Typprüfung, Lint, Build grün; Browser 200 + 13 Prüfungen grün
- [X] T050 Master-Key für Production erzeugen und als sensitive Variable `AI_KEY_ENCRYPTION_KEYS` **nur für Production** in Vercel setzen (nicht Preview, nicht den lokalen Wert)
  - Erledigt 2026-10-13 vor dem Deploy: neuer Wert im Format `1:<base64 32 Byte>`, anders als lokal, Typ sensitive, nur Production.
  - Den Wert gibt es nur in Vercel. Geht er verloren oder wird er ohne den alten Wert gewechselt, müssen Organisatoren ihren Key neu eingeben (Hinweis „bitte neu eingeben“). Keys, die lokal gespeichert wurden, sind mit dem lokalen Master-Key verschlüsselt und online ebenfalls neu einzugeben.
- [X] T051 Geheimnis-Check des Diffs, Commit (Feature 014 inkl. plan.md/tasks.md), Push auf main, GitHub Actions grün, Vercel-Deploy READY
  - 2026-10-09 erledigt:
    - Geheimnis-Check: keine Werte aus `.env.local` im Commit, nur erfundene Test-Keys.
    - Unit-Tests, Lint und Typprüfung grün.
    - Commit **lokal** auf main.
  - 2026-10-13 erledigt (zusammen mit 015): Geheimnis-Check erneut über alle 7 Commits (0 echte Werte, nur erfundene Test-Keys), Push `7096f06..0f2c39a`, GitHub Actions grün, Vercel-Deploy READY.
- [X] T052 Online-Check auf vegans.vercel.app: Startseite/Abstimmung 200, n8n-Pfad liefert weiter, Organisator sieht Key-Formular, Teilnehmer nicht; optional mit echtem Key (Formular) prüfen
  - Erledigt 2026-10-13: `/`, `/datenschutz` und `/impressum` liefern 200. Der n8n-Pfad liefert (5,5 s, `provider: 'n8n'`). Der Organisator sieht das Key-Formular, der Teilnehmer nicht. Ein echter Key wurde gespeichert („funktioniert“) und wieder entfernt. Die Runtime-Logs enthalten keine Fehler und kein „AI_KEY_ENCRYPTION_KEYS fehlt“.
  - Beobachtung: Bei 4 Stimmen ordnet n8n die Abstimmung mal als „Klarer Favorit“, mal als „Noch wenig Beteiligung“ ein. Grund ist die Regel im n8n-Prompt („weniger als 3 Stimmen oder kaum Beteiligung“), kein Code-Fehler. Die Daten an n8n sind seit 013 unverändert.
- [ ] T053 Testabstimmungen „E2E 0…“ in der Datenbank aufräumen (durch den Nutzer im SQL-Editor oder nach Freigabe)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)** → **Foundational (Phase 2)** → alle Stories
- T006 (Migration angewendet) blockiert alle Browser-Tests und T051
- **US1** ist Grundlage der Pipeline (T017) für US2, US3, US5, US6
- **US4** (Key speichern) ist Voraussetzung für den echten Fallback-Test T025 und T044
- **Polish**: T050 vor T051, T051 vor T052

### User Story Dependencies

- **US1 (P1)**: nach Phase 2
- **US2 (P1)**: nach US1 (Pipeline) und US4 (Key) für den echten Test
- **US3 (P1)**: nach US1
- **US4 (P1)**: nach Phase 2
- **US5 (P1)**: nach US2 (Zählung im Fallback)
- **US6 (P2)**: nach US2

### Within Each User Story

- Test zuerst und rot, dann Code (Projektregel)
- `lib/` (rein) vor Actions vor Komponenten

### Parallel Opportunities

- Phase 2: T007, T009, T011, T013 (verschiedene Testdateien) parallel
- US4: T029, T031, T034 parallel
- US6: T040 und T042 parallel

---

## Parallel Example: Foundational

```bash
# Tests der reinen Bausteine gleichzeitig schreiben (alle zuerst rot):
Task: "tests/unit/rate-limit.test.ts – strenge Bremsen"
Task: "tests/unit/ai-summary-prompts.test.ts – Prompts wortgleich n8n"
Task: "tests/unit/ai-key-crypto.test.ts – AES-256-GCM"
Task: "tests/unit/ai-summary.test.ts – Meldungen ohne Anbieter"
```

---

## Implementation Strategy

### MVP First

1. Phase 1 + 2 (Fundament, Migration)
2. US1 (Verhalten wie 013 bleibt) → validieren
3. US4 + US2 (Key speichern, Fallback) → mit echtem Key validieren (T025 erledigt 2026-10-13)

### Incremental Delivery

1. US3 und US5 sichern Ausfälle und Kosten ab
2. US6 deckt Key-Probleme beim Einsatz ab
3. Polish: Recht, Doku, Review, dann Auslieferung (T050–T052)

---

## Notes

- Stand 2026-10-13: 51 von 53 Aufgaben erledigt; offen T044 (optional) und T053 (Aufräumen durch den Nutzer)
- [P] = andere Dateien, keine Abhängigkeit; [Story] = Rückverfolgung zur User Story
- Der Key wird nie in den Chat oder ins Repo geschrieben – der Nutzer trägt ihn selbst im Organisator-Bereich ein

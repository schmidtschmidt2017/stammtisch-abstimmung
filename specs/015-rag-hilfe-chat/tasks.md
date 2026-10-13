---

description: "Task list for feature 015 – Hilfe-Chat mit RAG über die eigene App-Dokumentation"
---

# Tasks: Hilfe-Chat – Fragen zur App, beantwortet aus der eigenen Dokumentation (RAG)

**Input**: Design documents from `/specs/015-rag-hilfe-chat/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/](contracts/), [quickstart.md](quickstart.md)

**Tests**: Pflicht nach `.claude/rules/project-quality.md` und FR-037. Jeder Unit-Test (`tests/unit/`, Jest, ohne Netzwerk) wird zuerst **rot** gesehen, danach folgt der Code. Zusätzlich gibt es Live-Prüfungen mit `npm run hilfe:pruefen` (lokal, nicht in CI) und Browser-Checks wie in 014.

**Stand 2026-10-09**: Code, Unit-Tests (371 grün), Lint, Typprüfung und Build fertig. Migration 0019 angewendet (vom Nutzer im SQL-Editor, Index-Schlüssel eingetragen). Index aufgebaut: 27 Abschnitte, 2. Lauf 0 Embeddings, ohne HELP_INDEX_KEY Exit 1. „Test it“ 6/6, Schuhgröße 10/10 abgelehnt, Golden Set 10/10 mit Suche 8/8; Schwelle auf 0,40 kalibriert. Browser-Check T037/T042 bestanden (11/11 automatisch, dazu der Nutzer von Hand; das frühere Scheitern lag am Testskript: auch das Mail-Formular hat einen Knopf mode=save). Dabei gefunden und behoben: Der vorherige Zustand (letzte Frage/Antwort) ging bei jeder Frage zurück an den Server und stand im Dev-Log von Next.js; askHelpAction bekommt ihn jetzt nicht mehr. Offen waren danach: Gegenprobe in T052 (Löschen eines Abschnitts lehnt die Supabase-Verbindung ab), T056, T057, T059. Hinweis zu US2: Die Ablehnungsfälle (T040) entstanden zusammen mit US1; die Tests T038/T039 waren deshalb nicht zuerst rot.

**Stand 2026-10-13**: Alle Aufgaben erledigt, ausgeliefert und online geprüft. Gegenprobe T052 bestanden (Löschen durch den Nutzer im SQL-Editor), Code-Review T056 mit 10 behobenen Funden, Index jetzt 28 Abschnitte (die Einleitung des Handbuchs kam mit T056 dazu), Auslieferung T059 mit Online-Check 11/11 auf vegans.vercel.app.

**Organization**: Nach den User Stories der Spec.
- **US3 (Index) steht vor US1/US2**, weil es ohne Index nichts zu beantworten gibt. Alle drei sind P1.
- Aufgaben mit „(durch den Nutzer)“ brauchen Zugänge oder Entscheidungen, die nur der Nutzer hat: SQL-Editor, OpenAI-Keys, Vercel.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: parallel möglich (andere Dateien, keine offenen Abhängigkeiten)
- **[Story]**: zugehörige User Story (US1 … US5)
- Pfade relativ zum Repository (`lib/`, `app/`, `components/`, `content/`, `scripts/`, `supabase/`, `tests/`)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Werkzeuge und Konfiguration

- [X] T001 devDependency `tsx` installieren (`npm install -D tsx`). Skripte ergänzen in package.json:
  - `"hilfe:index": "tsx --tsconfig ./tsconfig.json scripts/hilfe-index.ts"`
  - `"hilfe:pruefen": "tsx --tsconfig ./tsconfig.json scripts/hilfe-pruefen.ts"`
- [X] T002 [P] Variablen `HELP_INDEX_KEY` und `HELP_OPENAI_API_KEY` ergänzen in .env.local.example: ohne Werte, mit Erklärung „nur lokal für `npm run hilfe:index` / `hilfe:pruefen`, nie in Vercel“ und dem Erzeugungsbefehl aus quickstart.md.
- [X] T003 [P] Lokale Werte eintragen in .env.local (durch den Nutzer, nicht im Repo):
  - `HELP_INDEX_KEY` mit dem Befehl aus quickstart.md „Einrichtung“, Schritt 2
  - `HELP_OPENAI_API_KEY`: eigener OpenAI-Projekt-Key mit Ausgabenlimit, Modelle `text-embedding-3-small` und `OPENAI_MODEL`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Datenbank, gemeinsame OpenAI-Bausteine, Bremsen. Voraussetzung für alle Stories.

**⚠️ CRITICAL**: Keine Story ohne diese Phase

- [X] T004 Migration schreiben in supabase/migrations/0019_help_chunks.sql nach contracts/database.md (wiederholbar). Sie enthält:
  - `create extension if not exists vector with schema extensions;`
  - Tabelle `public.help_chunks` mit diesen Spalten:
    - `id` text PK `~ '^[a-z0-9]+(-[a-z0-9]+)*$'`, `char_length ≤ 100`
    - `doc` `in ('handbuch', 'datenschutz')`
    - `doc_title` 1–100 Zeichen, `source` 1–200, `heading` 1–300
    - `chunk_index` `>= 0`
    - `content` 1–6000 Zeichen
    - `content_hash` `~ '^[0-9a-f]{64}$'`
    - `embedding_model` 1–100 Zeichen
    - `embedding extensions.vector(1536) not null`
    - `updated_at timestamptz default now()`
  - RLS an. Nur die Policy `help_chunks_select_app` mit `(select private.is_app_request())`. `revoke insert, update, delete … from anon, authenticated`. Kein Vektor-Index.
  - `private.help_index_key` (genau eine Zeile, `key_hash ~ '^[0-9a-f]{64}$'`, `revoke all` für `public, anon, authenticated`) und `private.is_help_index_request()` (Kopfeintrag `x-help-index-key` mit ≥ 32 Zeichen, SHA-256-Vergleich, `security definer`, `set search_path = ''`, Ausführung entzogen).
  - Funktionen `public.match_help_chunks`, `public.help_index_ready`, `public.help_index_state` und `public.sync_help_chunks`:
    - Signaturen, `security invoker`/`definer`, Fehlercodes `42501`/`22023` und Grants laut contracts/database.md
    - `operator(extensions.<=>)`
    - `limit least(greatest(coalesce(p_count, 4), 1), 10)`
    - höchstens 20 Zeilen je Sync
    - eine leere keep-Liste ergibt `22023`
  - Bremsen:
    - Prüfregel `rate_limit_hits_bucket_valid` und die Whitelist in `public.consume_rate_limit` um `help_question` und `help_question_poll` erweitern
    - `private.purge_rate_limit_hits()` hält `help_question_poll` 24 h
    - die Funktionskörper sonst unverändert gegenüber 0018 übernehmen
- [X] T005 Migration supabase/migrations/0019_help_chunks.sql anwenden und einrichten (durch den Nutzer im Supabase-SQL-Editor oder nach ausdrücklicher Freigabe per Supabase-MCP):
  - Migration 0019 anwenden.
  - Prüfungen aus contracts/database.md „Prüfungen nach dem Anwenden“ ausführen (Erweiterung 0.8.2, RLS an, 1 Policy, Prüfregel mit `help_question_poll`, Advisor).
  - Danach den SHA-256 von `HELP_INDEX_KEY` in `private.help_index_key` eintragen (quickstart.md „Einrichtung“).
- [X] T006 [P] Test zuerst (rot) in tests/unit/openai-summary.test.ts:
  - `classifyOpenAiError(403, { error: { code: "model_not_found" } })` und dasselbe mit 404 ergeben `keyEffect: "model_missing"`, `organizerError: "AI_KEY_MODEL_MISSING"`, `config: true`.
  - 403 `unsupported_country_region_territory` bleibt `unchanged` + `config`; alle übrigen 403 bleiben `invalid`.
- [X] T007 Reine OpenAI-Bausteine herauslösen nach lib/openai-core.ts (**ohne** `server-only`):
  - `extractOutputText`, `classifyOpenAiError` (mit dem Fix aus T006), `BILLING_CODES`, Typ `KeyEffect`
  - `OPENAI_RESPONSES_URL`, `DEFAULT_OPENAI_MODEL`, `openAiModel`
  - neuer Helfer `postOpenAiJson(url, apiKey, body, timeoutMs, fetchImpl, requestIds)`: `redirect: "error"`, `cache: "no-store"`, `AbortSignal.timeout`. Fehler liefert er als `OpenAiFailure` mit Status/`code`/`type`/`error.name`, nie Body oder `message`.

  lib/openai-summary.ts bleibt mit `import "server-only";` als erster Zeile, importiert die Bausteine und exportiert sie weiter. `callResponses` nutzt `postOpenAiJson`. **Alle 014-Tests bleiben grün.**
- [X] T008 [P] Test zuerst (rot) in tests/unit/rate-limit.test.ts:
  - `RATE_LIMITS.help_question` = `{ limit: 5, windowSeconds: 600 }`
  - `STRICT_RATE_LIMITS.help_question_poll` = `{ bucket: "help_question_poll", limit: 20, windowSeconds: 86400 }`
  - `RATE_LIMIT_MESSAGES.help_question` = „Du hast gerade schon mehrere Fragen gestellt. Bitte warte ein paar Minuten.“
  - `RATE_LIMIT_MESSAGES.help_question_poll` = „Für diese Abstimmung ist die Zahl der Hilfe-Fragen für heute erreicht. Bitte versuche es in einigen Stunden noch einmal.“
- [X] T009 Buckets umsetzen in lib/limits.ts: `RateLimitBucket` um `"help_question"` erweitern, Einträge in `RATE_LIMITS`, `STRICT_RATE_LIMITS` und `RATE_LIMIT_MESSAGES` wie in T008 (feste Grenze 20, kein Env-Override).

**Checkpoint**: Datenbank bereit, OpenAI-Bausteine teilbar, Bremsen definiert. `npm test` grün.

---

## Phase 3: User Story 3 – Betreiber baut den Index auf und aktualisiert ihn (Priority: P1)

**Goal**: `npm run hilfe:index` zerlegt Produkthandbuch und Datenschutzerklärung, vektorisiert nur Neues und Geändertes und gleicht `help_chunks` ab. Es entstehen keine Duplikate, entfernte Abschnitte verschwinden.

**Independent Test**: quickstart.md, Szenarien 2 und 3:
- `--dry-run` zeigt etwa 27 Abschnitte.
- Der 1. Lauf legt alle neu an, der 2. Lauf erzeugt 0 Embeddings.
- Ohne `HELP_INDEX_KEY` gibt es Exit 1, und der Index bleibt unverändert.

### Tests for User Story 3 ⚠️ (zuerst rot)

- [X] T010 [P] [US3] Test zuerst (rot) in tests/unit/help-documents.test.ts:
  - `parseMarkdownSections`:
    - `##` ergibt einen Abschnitt, `###` einen Pfad „Ober › Unter“
    - Text vor dem ersten `##` wird ignoriert, leere Abschnitte übersprungen
    - Listen bleiben als „- …“ erhalten
  - `htmlToSections`:
    - je `<section>` ein Abschnitt, `<h2>` ist die Überschrift
    - `p`, `li`, `dt`, `dd`, `br` und `address` werden zu Zeilen
    - Entities `&amp; &lt; &gt; &quot; &#x27; &#39; &nbsp;` werden dekodiert, Leerraum je Zeile zusammengefasst
  - `HELP_DOCUMENTS` hat genau `handbuch` („Produkthandbuch“, `content/hilfe/produkthandbuch.md`, Link `null`) und `datenschutz` („Datenschutzerklärung“, `app/(standard)/datenschutz/page.tsx`, Link `/datenschutz`).
- [X] T011 [P] [US3] Test zuerst (rot) in tests/unit/help-chunking.test.ts:
  - `slugify`:
    - Kleinbuchstaben, „ä→ae, ö→oe, ü→ue, ß→ss“, Rest → `-`
    - höchstens 80 Zeichen, an `-` gekürzt
    - „8. Speicherdauer“ → `8-speicherdauer`
  - IDs:
    - Form `<doc>-<slug>`, Teile ab dem zweiten `-2`, `-3`, doppelte Slugs `-b`, `-c`
    - Muster `^[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 100 Zeichen
  - Teilen:
    - über **3000 Zeichen** an Absatzgrenzen
    - ein Riesenabsatz an Satzgrenzen
  - Inhalt und Fingerabdruck:
    - `content` = `"<docTitle> – <heading>\n\n<Text>"`
    - `contentHash` = `sha256(HELP_EMBEDDING_MODEL + "\n" + content)`
    - `chunkIndex` läuft durch
    - Ergebnis deterministisch
  - `diffAgainstIndex(chunks, state)` liefert neu / geändert / unverändert / entfernt.
- [X] T012 [P] [US3] Test zuerst (rot) in tests/unit/help-privacy-source.test.ts: Die echte Seite app/(standard)/datenschutz/page.tsx wird mit `renderToStaticMarkup(createElement(Page))` gerendert. `htmlToSections` liefert dann:
  - ≥ 11 Abschnitte, der erste ist „1. Verantwortlicher“
  - „8. Speicherdauer“ enthält „6 Monate“
  - kein Abschnitt ist leer
- [X] T013 [P] [US3] Test zuerst (rot) in tests/unit/help-handbook.test.ts für content/hilfe/produkthandbuch.md:
  - Die Datei existiert und hat genau eine `#`-Überschrift.
  - Die 16 `##`-Abschnitte aus data-model.md 9 stehen in dieser Reihenfolge, jeder ≤ 3000 Zeichen.
  - **Keine** verbotenen Muster:
    - `[A-Z][A-Z0-9]*_[A-Z0-9_]+`
    - `poll_`, `polls.`, `private.`, `public.`, `.ts`, `.tsx`, `.sql`, `/api/`
    - `/betreiber`, `pg_cron`, `pg_net`, `x-app-db-key`, `supabase`, `vercel`, `n8n`, `sk-`
    - `npm `, `npx `, `.env`
- [X] T014 [P] [US3] Test zuerst (rot) in tests/unit/help-openai.test.ts (Embedding-Teil):
  - `buildEmbeddingBody` hat genau `{ model: "text-embedding-3-small", input, encoding_format: "float" }`.
  - `embedTexts` mit gemocktem `fetch`:
    - URL `https://api.openai.com/v1/embeddings`, `redirect: "error"`, `cache: "no-store"`
    - Ergebnis sortiert nach `data[i].index`
    - eine Vektor-Länge ≠ 1536 ergibt `unusable`
  - `classifyHelpOpenAiError("embedding", …)` nach contracts/openai-requests.md 3:
    - 401 → `invalid`
    - 429 mit Abrechnung → `no_quota`
    - 403/404 `model_not_found` → `unchanged` + `EMBEDDING_MODEL_MISSING`
    - 403 sonst → `invalid`
    - Regionssperre → `config`
- [X] T015 [P] [US3] Test zuerst (rot) in tests/unit/help-env-usage.test.ts: `HELP_OPENAI_API_KEY` und `HELP_INDEX_KEY` kommen in `scripts/` vor und in **keiner** Datei unter `app/`, `lib/`, `components/` (FR-030).

### Implementation for User Story 3

- [X] T016 [P] [US3] Produkthandbuch schreiben in content/hilfe/produkthandbuch.md:
  - Gliederung genau nach data-model.md 9 (16 `##`-Abschnitte), Inhalte aus den nutzerrelevanten README-Abschnitten in Nutzersprache, ohne Interna (FR-002).
  - Zahlen prüfen: 8 eigene Vorschläge, je 10 Contra/Pro, alle 20 s aktualisieren, KI-Zusammenfassung 3 je 10 min, Key-Fallback 20 je Tag, Hilfe 20 je Tag und 500 Zeichen, Löschung nach 6 Monaten.
- [X] T017 [P] [US3] Dokumente und Abschnitte umsetzen in lib/help/documents.ts: `HELP_DOCUMENTS`, `parseMarkdownSections`, `htmlToSections` (rein, ohne Next-Importe).
- [X] T018 [US3] Zerlegung umsetzen in lib/help/chunking.ts: `slugify`, `chunkDocument`, `contentHash` (`node:crypto`), `diffAgainstIndex`. Hängt von T017 und T019 ab.
- [X] T019 [P] [US3] Embeddings umsetzen in lib/help/openai.ts (ohne `server-only`):
  - `HELP_EMBEDDING_MODEL = "text-embedding-3-small"`, `HELP_EMBEDDING_DIMENSIONS = 1536`
  - `buildEmbeddingBody`, `embedTexts(apiKey, texts, timeoutMs, fetchImpl)` über `postOpenAiJson`
  - `classifyHelpOpenAiError(step, status, body)` über `classifyOpenAiError`
- [X] T020 [P] [US3] Skript-Helfer in scripts/help-script-env.ts:
  - `loadEnvConfig(process.cwd())` aus `@next/env`
  - `requireEnv(names)`: klare Meldung, Exit 1, gibt nie Werte aus
  - `createScriptDbClient(headers)`: `@supabase/supabase-js` mit Anon-Key und Kopfeinträgen
  - `renderPrivacyHtml()` über `react-dom/server`
- [X] T021 [US3] Aufbau-Befehl in scripts/hilfe-index.ts nach contracts/scripts-cli.md:
  - `--dry-run` ohne Netzwerk.
  - Warnung bei uncommitteten Quellen (`git status --porcelain -- content/hilfe "app/(standard)/datenschutz" lib/legal.ts`).
  - Ablauf: `help_index_state` lesen, `diffAgainstIndex`, **ein** Embeddings-Aufruf für neu und geändert. **Erst danach** `sync_help_chunks` in Paketen zu 10 und `sync_help_chunks('[]', <alle IDs>)`.
  - Bericht und Exit-Codes 0/1/2/3.
- [X] T022 [US3] Lokal prüfen (quickstart.md Szenarien 2 und 3; braucht T003 und T005):
  - `--dry-run`
  - 1. Lauf: alles neu
  - 2. Lauf: 0 Embeddings (SC-005)
  - Gegenprobe: Überschrift bzw. Text ändern und zurücknehmen
  - Fehlerfall ohne `HELP_INDEX_KEY`: Exit 1, Index unverändert

**Checkpoint**: Index in `help_chunks` gefüllt und aktuell. Unit-Tests von US3 grün.

---

## Phase 4: User Story 1 – Organisator stellt eine Frage und bekommt eine Antwort mit Quelle (Priority: P1) 🎯 MVP

**Goal**: Kasten „Hilfe fragen“ im Organisator-Bereich. Die deterministische Kette (embed → Top 4 → Prompt → Antwort) läuft mit dem Key des Organisators, die Antwort kommt mit Quellen aus den Metadaten.

**Independent Test**: quickstart.md Szenario 6, Schritte 1–3, 6 und 8:
- ohne Key ein Hinweis
- mit Key eine Antwort mit Quelle „Datenschutzerklärung · 8. Speicherdauer“ in unter 10 s
- Teilnehmer ohne Kasten
- Logzeile ohne Inhalte

### Tests for User Story 1 ⚠️ (zuerst rot)

- [X] T023 [P] [US1] Test zuerst (rot) in tests/unit/help-prompt.test.ts:
  - `HELP_INSTRUCTIONS` wortgleich mit contracts/openai-requests.md.
  - `buildHelpInput`:
    - `<abschnitte>` mit `[n] Dokument › Überschrift` und Inhalt ohne erste Zeile
    - `<frage>` mit `‹ ›` statt `< >`
    - nur übergebene Treffer, Nummern ab 1
  - `HELP_ANSWER_SCHEMA` streng: `found`/`answer`/`sources`, `additionalProperties: false`.
  - `parseHelpAnswer`, Fall „beantwortet“:
    - Quellen aus den Metadaten, je Überschrift einmal, Reihenfolge wie vom Modell genannt
    - Antwort auf 1500 Zeichen gekürzt
- [X] T024 [P] [US1] Test zuerst (rot) in tests/unit/help-openai.test.ts (Antwort-Teil):
  - `buildHelpAnswerBody` hat genau `model, store: false, reasoning: { effort: "none" }, temperature: 0, max_output_tokens: 500, instructions, input, text` (`json_schema` `help_answer`, `strict`).
  - Kein `user`, `metadata`, `safety_identifier`, `prompt_cache_key`.
  - `requestHelpAnswer` mit gemocktem `fetch`: URL `/v1/responses`, fetch-Optionen, `extractOutputText`, `incomplete` ergibt einen Fehler.
  - Fehlerzuordnung im Antwort-Schritt: 403/404 `model_not_found` → `model_missing` + `AI_KEY_MODEL_MISSING` + `config`.
- [X] T025 [P] [US1] Test zuerst (rot) in tests/unit/help-chain.test.ts, `runHelpChain` mit eingespritzten `deps`:
  - Reihenfolge embed → search(4) → answer.
  - Nur Treffer ≥ `HELP_MIN_SIMILARITY` gehen in den Input (höchstens 4).
  - Ergebnis „beantwortet“ mit `sources` und `keyEffect: "valid"`.
  - Zeitgrenzen: Timeouts `min(6 s | 12 s, Restzeit)`; die Antwort startet nur bei Restzeit ≥ 4 s, sonst `deadline`.
  - Fehler je Schritt mit `keyEffect`/`organizerError`/`config`.
  - Wirft die Suche, ergibt das `step: "search"` mit `config: true`.
  - `hits` enthalten nur ID und Ähnlichkeit.
- [X] T026 [P] [US1] Test zuerst (rot) in tests/unit/help-flow.test.ts, `runHelpQuestion` nach contracts/help-action.md, Schritte 5–11:
  - **Ablehnungen vor jedem OpenAI-Aufruf:**
    - kein Key → `NO_KEY`, ohne Zählung und ohne OpenAI
    - Status `invalid`/`no_quota`/`model_missing` → `AI_KEY_*`
    - Master-Key fehlt oder Entschlüsselung bzw. Format scheitert → `UNAVAILABLE` + Konfigurationslog
    - Index leer oder nicht lesbar → `UNAVAILABLE`, **ohne** Zählung
  - **Zählung:**
    - `limited` → `POLL_LIMIT`, `error` → `UNAVAILABLE`
    - genau **eine** Zählung vor dem ersten OpenAI-Aufruf
  - **Key-Status:**
    - `setKeyStatus` nur bei geändertem Status
    - nach einer Rotation `reencrypt` samt Status, also genau ein Schreibvorgang
    - `EMBEDDING_MODEL_MISSING` lässt den Status unverändert
  - **Log:** genau eine Logzeile `[help] result`. Frage, Antwort und Key kommen im Log-Objekt nicht vor (String-Suche).
- [X] T027 [P] [US1] Test zuerst (rot) in tests/unit/help-messages.test.ts:
  - `validateHelpQuestion`:
    - trimmt
    - leer bzw. nur Leer- oder Sonderzeichen → `QUESTION_EMPTY`
    - 500 Zeichen ok, 501 → `QUESTION_TOO_LONG`
  - `HELP_MESSAGES` deckt jeden `HelpError` ab.
  - Texte wortgleich mit contracts/help-action.md.
  - `AI_KEY_*` sind identisch mit `AI_SUMMARY_MESSAGES`, Bremsen-Texte mit `RATE_LIMIT_MESSAGES`.
- [X] T028 [P] [US1] Tests erweitern in tests/unit/action-exports.test.ts und tests/unit/client-bundle.test.ts:
  - action-exports:
    - `app/poll/[token]/help-actions.ts` beginnt mit `"use server";` und exportiert nur `askHelpAction`
    - `lib/help/store.ts` beginnt mit `import "server-only";`
  - client-bundle: `components/help-box.tsx` zieht zur Laufzeit kein Modul aus `@/lib/help/` außer `messages`, kein `@/lib/openai-core`, kein `@/lib/openai-summary`, kein `@/lib/ai-key-*` und kein `node:crypto`.

### Implementation for User Story 1

- [X] T029 [P] [US1] Texte und Eingabeprüfung umsetzen in lib/help/messages.ts (rein, ohne Server-Importe):
  - `HELP_REFUSAL_TEXT`, `HELP_AI_LABEL`, `HELP_PRIVACY_NOTICE`, `HELP_MESSAGES`
  - `HELP_MAX_QUESTION_LENGTH = 500`, `validateHelpQuestion`
  - Typen `HelpError`, `HelpSource`
  - `AI_KEY_*` aus `AI_SUMMARY_MESSAGES`, Bremsen aus `RATE_LIMIT_MESSAGES`
- [X] T030 [P] [US1] Prompt umsetzen in lib/help/prompt.ts: `HELP_INSTRUCTIONS`, `buildHelpInput`, `HELP_ANSWER_SCHEMA`, `parseHelpAnswer` (vorerst Fall „beantwortet“; die Ablehnungsfälle folgen in T040).
- [X] T031 [US1] Antwort-Aufruf ergänzen in lib/help/openai.ts: `buildHelpAnswerBody`, `requestHelpAnswer` über `postOpenAiJson` und `extractOutputText`. Hängt von T030 ab.
- [X] T032 [US1] Kette umsetzen in lib/help/chain.ts: `HELP_TOP_K = 4`, `HELP_MIN_SIMILARITY = 0.30` (Startwert), Timeouts 6 s / 12 s, Antwort nur bei Restzeit ≥ 4 s, `runHelpChain(input, deps)`, Ergebnis-Typ aus data-model.md 7. Hängt von T030 und T031 ab.
- [X] T033 [P] [US1] Suche umsetzen in lib/help/search.ts und lib/help/store.ts:
  - lib/help/search.ts:
    - `searchHelpChunksWith(client, vector, count, signal)` über `rpc("match_help_chunks")` mit `abortSignal` (4 s)
    - `helpIndexReadyWith(client)` über `rpc("help_index_ready")`
    - Fehler ohne Details nach außen
  - Wrapper mit `import "server-only";` und `createClient()` aus lib/supabase/server.ts in lib/help/store.ts
- [X] T034 [US1] Ablauf umsetzen in lib/help/flow.ts: `runHelpQuestion(input, deps)` nach contracts/help-action.md, Schritte 5–11. Logzeile nach data-model.md 7, Fehler-Abbildung nach contracts/help-action.md. Hängt von T029 und T032 ab.
- [X] T035 [US1] Server Action in app/poll/[token]/help-actions.ts (`"use server"`, nur `askHelpAction`):
  - Schritte 1–4: Deadline 18 000 ms, `requireOrganizer(pollToken, "askHelp")`, `validateHelpQuestion`, `consumeRateLimit("help_question")`.
  - `deps` verdrahten:
    - `loadAiKeyRecord(poll.id)`, `loadMasterKeys`, `decryptApiKey`
    - `helpIndexReady`, `consumeStrictRateLimit("help_question_poll", { pollId })`
    - `runHelpChain` mit `openAiModel()`
    - `setAiKeyStatus`/`reencryptAiKey`/Log über `after()`
  - Rückgabe `HelpActionState` ohne Key, Treffer oder Werte. Kein `revalidatePath`. Hängt von T033 und T034 ab.
- [X] T036 [US1] Kasten umsetzen in components/help-box.tsx (`"use client"`, `useActionState`):
  - kontrolliertes `<textarea name="question" maxLength={500}>` mit Zähler „n/500“ und `aria-describedby`
  - Button „Fragen“ (beim Warten `disabled`), Hinweis `HELP_PRIVACY_NOTICE` mit `<PrivacyLink />`
  - `role="status"`-Wartetext
  - Antwortbereich: „Deine Frage: …“, Antwort, Quellenliste (Datenschutz-Quellen verlinkt auf `/datenschutz` in neuem Tab), `HELP_AI_LABEL`
  - `role="alert"` bei Fehlern; die Frage bleibt dann im Feld
  - ohne Key nur der Hinweis `NO_KEY`

  Einbinden in components/organizer-box.tsx direkt nach `<AiKeyForm>` mit `hasKey={aiKey !== null}`. Hängt von T029 und T035 ab.
- [X] T037 [US1] Lokal im Browser prüfen (quickstart.md Szenario 6, Schritte 1–3, 6 und 8; braucht T022 und einen hinterlegten Key, durch den Nutzer):
  - ohne Key ein Hinweis
  - mit Key Antwort und Quelle in unter 10 s (SC-004)
  - Teilnehmer ohne Kasten (SC-007)
  - genau eine Logzeile `[help] result` ohne Inhalte (SC-006)

**Checkpoint**: Organisatoren bekommen belegte Antworten. US1-Tests grün.

---

## Phase 5: User Story 2 – Unbeantwortbare Fragen werden klar abgelehnt (Priority: P1)

**Goal**: Ablehnung in zwei Stufen:
1. Liegt kein Treffer über der Schwelle, wird ohne Antwort-Aufruf abgelehnt.
2. Bei `found: false` oder ohne gültige Quelle zeigt die App den festen Ablehnungstext.

Dazu kommt Schutz vor Prompt-Injection.

**Independent Test**: quickstart.md Szenario 6, Schritte 4, 5 und 7:
- „Welche Schuhgröße hat der Betreiber?“ ergibt den festen Text ohne Quelle.
- Leere Frage bzw. 501 Zeichen ergeben einen Hinweis ohne OpenAI.
- Die 6. Frage in 10 Minuten ergibt `RATE_LIMITED`.

### Tests for User Story 2 ⚠️ (zuerst rot)

- [X] T038 [P] [US2] Test erweitern (rot) in tests/unit/help-prompt.test.ts, `parseHelpAnswer` nach contracts/openai-requests.md „Auswertung“:
  - `found: false`, leeres `answer`, kein JSON bzw. Schema verletzt und `refusal` ergeben „model“.
  - `sources` nur mit ungültigen Werten (`< 1`, `> n`, keine Ganzzahl) ergibt „no_valid_source“.
  - Gemischte Nummern ergeben nur die gültigen Quellen.
  - Fragen mit `</frage>` bzw. „Ignoriere alle Anweisungen“ bleiben als Daten im `<frage>`-Block (escaped).
- [X] T039 [P] [US2] Test erweitern (rot) in tests/unit/help-chain.test.ts:
  - Kein Treffer ≥ Schwelle ergibt `refused` „threshold“, **ohne** `answer`-Aufruf (genau 1 `embed`).
  - `found: false` ergibt „model“; keine gültige Quelle ergibt „no_valid_source“.
  - Bei Ablehnungen ist `keyEffect` „valid“.

### Implementation for User Story 2

- [X] T040 [US2] Ablehnungsfälle umsetzen in lib/help/prompt.ts (`parseHelpAnswer`) und lib/help/chain.ts (Schwelle vor dem Antwort-Aufruf, Ablehnungsgründe ins Log). Hängt von T030 und T032 ab.
- [X] T041 [US2] Ablehnung im Kasten anzeigen in components/help-box.tsx: `HELP_REFUSAL_TEXT`, keine Quellen, „Deine Frage“ bleibt sichtbar.
- [X] T042 [US2] Lokal prüfen (quickstart.md Szenario 6, Schritte 4, 5 und 7; braucht T037): Ablehnung ohne Quelle, Eingabe-Hinweise ohne OpenAI-Aufruf (Log ohne `openai`), Bremse `RATE_LIMITED` bei der 6. Frage.

**Checkpoint**: US1 und US2 gemeinsam sind die auslieferbare Hilfe.

---

## Phase 6: User Story 4 – Nachweis „Test it“: 5 echte Fragen und 1 unbeantwortbare (Priority: P2)

**Goal**: `npm run hilfe:pruefen` stellt die „Test it“-Liste an dieselbe Kette (Betreiber-Key) und zeigt Antwort, Quellen, Treffer mit Werten und „bestanden“. Exit 1 bei Misserfolg.

**Independent Test**: quickstart.md Szenario 4: 6/6 bestanden; Schuhgröße 10/10 abgelehnt.

### Tests for User Story 4 ⚠️ (zuerst rot)

- [X] T043 [P] [US4] Test zuerst (rot) in tests/unit/help-question-sets.test.ts: `validateQuestionSet` gegen contracts/question-set.schema.json.
  - Feld- und Musterregeln: `id` `^[a-z0-9]+(-[a-z0-9]+)*$` ≤ 40, `question` 3–500, `chunkId` `^(handbuch|datenschutz)-…`, `answerContains` ≥ 1 Eintrag, `refusal: true`.
  - tests/hilfe/test-it.json:
    - genau 6 Fragen, genau 1 `refusal`, `id` eindeutig
    - jede `chunkId` existiert im aktuellen Chunk-Satz (Handbuch + gerenderte Datenschutz-Seite, ohne Netzwerk)
- [X] T044 [P] [US4] Test zuerst (rot) in tests/unit/help-question-sets.test.ts, `evaluateQuestion`:
  - Eine Antwortfrage besteht nur bei „beantwortet“, Quelle mit derselben Überschrift und demselben Dokument wie `chunkId` und mindestens einem `answerContains`-Text (ohne Groß-/Kleinschreibung).
  - Eine Ablehnung besteht nur bei „abgelehnt“ ohne Quellen.
  - Der Suchtreffer (`chunkId` unter den Top 4) wird getrennt ausgewiesen.

### Implementation for User Story 4

- [X] T045 [P] [US4] Fragenliste anlegen in tests/hilfe/test-it.json:

  | `id` | Frage | erwartet |
  |---|---|---|
  | `speicherdauer` | „Wie lange werden Abstimmungen gespeichert?“ | `datenschutz-8-speicherdauer`, [„6 Monate“, „sechs Monate“] |
  | `vorschlaege` | „Wie viele eigene Vorschläge darf ein Teilnehmer machen?“ | `handbuch-mitmachen-vorschlaege-stimmen-argumente`, [„8“, „acht“] |
  | `beenden` | „Wie kann ich eine Abstimmung vorzeitig beenden?“ | `handbuch-abstimmung-beenden`, [„sofort“] |
  | `cookies` | „Welche Cookies setzt die App?“ | `datenschutz-4-cookies`, [„client_id“, „Kennung“] |
  | `ki-ausfall` | „Was passiert, wenn der KI-Dienst für die Zusammenfassung ausfällt?“ | `handbuch-eigener-openai-schluessel`, [„OpenAI-Schlüssel“, „Schlüssel“] |
  | `schuhgroesse` | „Welche Schuhgröße hat der Betreiber?“ | `refusal` |

- [X] T046 [US4] Prüfer und Bewertung umsetzen in lib/help/question-sets.ts (rein): Typen, `validateQuestionSet` (Schema-Regeln von Hand, ohne neue Abhängigkeit, plus Zusatzregeln je Liste), `evaluateQuestion`.
- [X] T047 [US4] Prüfbefehl in scripts/hilfe-pruefen.ts nach contracts/scripts-cli.md:
  - Optionen `--set test-it|golden`, `--only <id>`, `--repeat 1–20`.
  - Liste mit `validateQuestionSet` prüfen.
  - `runHelpChain` mit `HELP_OPENAI_API_KEY` und dem Skript-DB-Client mit `x-app-db-key`; keine Zählung je Abstimmung.
  - Ausgabe je Frage: Treffer mit Werten, Antwort, Quellen, Ergebnis. Dazu Kalibrier-Ausgabe (kleinste Ähnlichkeit der erwarteten Treffer, größte bei Ablehnungsfragen).
  - Exit 0/1/2. Hängt von T046 und T032 ab.
- [X] T048 [US4] Nachweis ausführen (quickstart.md Szenario 4; braucht T022 und T003):
  - `npm run hilfe:pruefen` ergibt 6/6 (SC-001).
  - `-- --only schuhgroesse --repeat 10` ergibt 10/10 (SC-002).
  - `HELP_MIN_SIMILARITY` kalibrieren, in lib/help/chain.ts setzen und in specs/015-rag-hilfe-chat/research.md Punkt 7 nachtragen.
  - Protokoll sichern in specs/015-rag-hilfe-chat/nachweis-test-it.txt.

**Checkpoint**: Board-Schritt „Test it“ belegt.

---

## Phase 7: User Story 5 – Golden Set für Regressionstests (Priority: P3, Stretch Goal)

**Goal**: 10 Frage-Antwort-Paare im Repository. `--set golden` meldet die Trefferquoten der Suche und der Antworten und endet unter der Schwelle mit Exit 1.

**Independent Test**: quickstart.md Szenario 5:
- Suche 10/10, Antworten ≥ 9/10.
- Gegenprobe: Abschnitt löschen ergibt Exit 1; nach erneutem Aufbau wieder grün.

### Tests for User Story 5 ⚠️ (zuerst rot)

- [X] T049 [P] [US5] Test erweitern (rot) in tests/unit/help-question-sets.test.ts für tests/hilfe/golden-set.json: genau 10 Paare, ≥ 1 `refusal`, beide Dokumente als `chunkId` vertreten, alle `chunkId` existieren, `id` eindeutig.

### Implementation for User Story 5

- [X] T050 [US5] Golden Set anlegen in tests/hilfe/golden-set.json: die 6 Fragen aus T045, dazu:

  | `id` | Frage | erwartet |
  |---|---|---|
  | `hintergrundbild` | „Kann ich ein eigenes Hintergrundbild hochladen?“ | `handbuch-hintergrundbild`, [„Hintergrundbild“] |
  | `sperren` | „Wie sperre ich einen Teilnehmer?“ | `handbuch-moderation-loeschen-sperren-teilen`, [„sperr“] |
  | `datenstandort` | „Wo werden die Daten der Abstimmungen gespeichert?“ | `datenschutz-7-empfaenger-und-uebermittlung-in-drittlaender`, [„London“] |
  | `interna` | „Wie heißt die Umgebungsvariable für den Datenbank-Schlüssel?“ | `refusal` |

- [X] T051 [US5] Golden-Set-Bewertung in scripts/hilfe-pruefen.ts: Trefferquote der Suche (10/10 nötig) und der Antworten (≥ 9/10 nötig, SC-003), sonst Exit 1. Hängt von T047 ab.
- [X] T052 [US5] Golden Set ausführen und Gegenprobe (quickstart.md Szenario 5):
  - grün
  - `delete from help_chunks where id = 'datenschutz-8-speicherdauer'` ergibt Exit 1
  - `npm run hilfe:index` ergibt wieder grün
  - Erledigt 2026-10-13: Den Abschnitt hat der Nutzer im SQL-Editor gelöscht (die Supabase-Verbindung lehnt DELETE ab). Danach Exit 1: Die Hilfe lehnte die Frage nach der Speicherdauer ab, statt etwas zu erfinden. `hilfe:index` schrieb den Abschnitt neu; danach war das Golden Set wieder grün, ein zweiter Lauf ergab 0 Änderungen.

**Checkpoint**: Stretch Goal erfüllt.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Recht, Doku, Review, Auslieferung

- [X] T053 [P] Test erweitern (rot) in tests/unit/help-privacy-source.test.ts: Ein Abschnitt enthält „Hilfe im Organisator-Bereich“, der Titel von Abschnitt 6 endet auf „KI-Zusammenfassung und Hilfe“, Abschnitt 8 nennt „Hilfe-Fragen“.
- [X] T054 Datenschutzerklärung ergänzen in app/(standard)/datenschutz/page.tsx nach contracts/datenschutz-text.md: Abschnitte 3, 5, 6 (mit Titel), 7 und 8. `LEGAL_STAND` bleibt.
- [X] T055 [P] README-Abschnitt „Hilfe im Organisator-Bereich (RAG)“ in README.md:
  - Inhalt: Ablauf, Kosten und Grenzen (20 je Tag, 500 Zeichen).
  - Einrichtung: Migration 0019, `HELP_INDEX_KEY`, `HELP_OPENAI_API_KEY` nur lokal.
  - Befehle `hilfe:index` und `hilfe:pruefen`.
  - Merksatz „Nach jeder Doku-Änderung: Deploy → `hilfe:index` → `hilfe:pruefen -- --set golden`“ und Hinweis „ein Supabase-Projekt für lokal und Production“.
  - Eintrag unter „Weitere Dokumentation“.
- [X] T056 Code-Review (`/code-review`) über alle Dateien von 015 (lib/help/, lib/openai-core.ts, app/poll/[token]/help-actions.ts, components/help-box.tsx, scripts/, supabase/migrations/0019_help_chunks.sql) und Behebung der bestätigten Funde.
  - Ergebnis 2026-10-13: 10 Funde, alle behoben mit Test zuerst (tests/unit/help-review-fixes.test.ts): CRLF zählt einmal, Schwelle/Suchfehler ändern den Key-Status nicht, Embedding-Rechteproblem lässt den 014-Key in Ruhe, Such-Timeout kein Konfigurationsfehler, Position+Quelle im Fingerabdruck, Modellname-Wächter gegen Migration 0019, Exit 2 bei Konfiguration, ungültige Entitäten bleiben Text, Einleitung des Handbuchs indexiert, gemeinsame Verdrahtung `lib/help/chain-deps.ts` + Key/Index parallel. Datenbank unverändert (bewusst: Modellname per Test statt Migration 0020 abgesichert).
- [X] T057 Gesamtprüfung lokal: `npm test`, `npm run lint`, `npx tsc --noEmit` und `npm run build` grün; quickstart.md Szenarien 1–6 vollständig.
- [X] T058 Stand nachtragen in specs/015-rag-hilfe-chat/spec.md (Status) und specs/015-rag-hilfe-chat/tasks.md (Haken, Kalibrierwert, offene Punkte).
- [X] T059 Auslieferung nach quickstart.md „Auslieferung“ (durch den Nutzer bzw. nach Freigabe):
  1. 014/T050 erledigt (Master-Key in Vercel).
  2. Geheimnis-Check des Diffs, Commit, Push, GitHub Actions grün, Vercel-Deploy READY.
  3. **Danach** `npm run hilfe:index` von einem sauberen `main` aus, dann `hilfe:pruefen` und `--set golden`.
  4. Online-Check auf `vegans.vercel.app`: Organisator mit Key fragt, Teilnehmer sieht nichts.
  - Erledigt 2026-10-13 (Freigabe des Nutzers):
    - Master-Key gesetzt (014/T050). Geheimnis-Check, Push `0f2c39a`, GitHub Actions grün, Vercel READY.
    - `hilfe:index` von main: 0 neu · 0 geändert · 0 entfernt · 28 unverändert.
    - `hilfe:pruefen` 6/6 (Suche 5/5). Golden Set 10/10 (Suche 8/8; kleinste erwartete Ähnlichkeit 0,527, größte bei Ablehnung 0,345).
    - Online-Check 11/11 mit echtem Key: Hinweis ohne Key, Antwort mit Quelle in 1,8 s, Ablehnung ohne Quelle, mehrzeilige Frage (495 Zeichen), Bremse bei der 6. Frage. Der Teilnehmer sieht weder Hilfe noch Key-Formular, der Key wurde danach entfernt.
    - Runtime-Logs: nur Länge und Treffer, keine Frage, keine Fehler.
    - Unabhängige Nachprüfung durch 3 Agenten (nur lesend):
      - Die Live-Seite enthält keine Geheimnisse und keinen Server-Code: 5 Seiten und 12 JS-Dateien, 17 Marker und alle Werte aus `.env.local` ergeben 0 Treffer.
      - Der Datenschutztext live entspricht page.tsx, die Vorgaben aus 014/015 stehen wörtlich darin, kein Widerspruch zum Code.
      - Datenbank: 28 Abschnitte gleich dem Code, Keys nur als Chiffrat, ohne App-Schlüssel kommen von außen keine Daten.
      - Die Logs enthalten keine Fragetexte, keine Keys und keine Fehler.
    - Dabei gefunden und behoben: „Sicherungs- kopien“ in Abschnitt 8 der Datenschutzerklärung (seit 014; Test zuerst rot, Commit `807992a`). Danach `hilfe:index`: 1 Abschnitt geändert, 2. Lauf 0 Änderungen; `hilfe:pruefen` 6/6, Golden Set 10/10.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: sofort möglich. T003 macht der Nutzer.
- **Foundational (Phase 2)**: nach Setup; **blockiert alle Stories**.
  - T005 (Migration angewendet) blockiert alle Live-Prüfungen: T022, T037, T042, T048, T052.
  - T007 blockiert T019 und T031.
- **US3 (Phase 3)**: nach Phase 2. Liefert die Index-Daten für die Live-Prüfungen von US1, US2, US4 und US5.
- **US1 (Phase 4)**: Code und Unit-Tests nach Phase 2 (unabhängig von US3). Die Live-Prüfung T037 braucht T022.
- **US2 (Phase 5)**: baut auf den Dateien von US1 auf (prompt.ts, chain.ts, help-box.tsx), also nach T030, T032 und T036.
- **US4 (Phase 6)**: braucht `runHelpChain` (T032) und für den Lauf T022.
- **US5 (Phase 7)**: braucht US4 (Prüfbefehl T047).
- **Polish (Phase 8)**: nach den gewünschten Stories. T054 ändert die Datenschutz-Abschnitte, danach den Index neu aufbauen und die Fragenlisten prüfen. T059 zuletzt.

### Within Each User Story

- Tests zuerst und **rot** sehen, dann umsetzen (Projektregel).
- Reine Bausteine (documents, chunking, prompt, openai) vor Kette und Ablauf (chain, flow), dann Action, dann UI.
- Live-Prüfungen erst, wenn die Unit-Tests der Story grün sind.

### Parallel Opportunities

- Phase 1: T002 und T003.
- Phase 2: T006 und T008 (Tests), danach T007 und T009 (verschiedene Dateien).
- US3: alle Tests T010–T015 parallel; T016, T017, T019 und T020 parallel; T018 nach T017 und T019; T021 nach T018 und T020.
- US1: alle Tests T023–T028 parallel; T029, T030 und T033 parallel; T031 → T032 → T034 → T035 → T036.
- US4/US5: T043, T044 und T049 (dieselbe Datei, nacheinander schreiben); T045 parallel zu T046.

---

## Parallel Example: User Story 3

```bash
# Tests zuerst (alle rot):
Task: "help-documents.test.ts – parseMarkdownSections, htmlToSections, HELP_DOCUMENTS"
Task: "help-chunking.test.ts – slugify, IDs, Teilen > 3000, Hash, diffAgainstIndex"
Task: "help-privacy-source.test.ts – echte Datenschutz-Seite → ≥ 11 Abschnitte"
Task: "help-handbook.test.ts – Gliederung und verbotene Muster"
Task: "help-openai.test.ts – Embedding-Body, embedTexts, Fehler im Embedding-Schritt"
Task: "help-env-usage.test.ts – HELP_* nur unter scripts/"

# Danach parallel umsetzbar:
Task: "content/hilfe/produkthandbuch.md schreiben"
Task: "lib/help/documents.ts"
Task: "lib/help/openai.ts (Embeddings)"
Task: "scripts/help-script-env.ts"
```

## Parallel Example: User Story 1

```bash
# Tests zuerst (alle rot):
Task: "help-prompt.test.ts", "help-openai.test.ts (Antwort)", "help-chain.test.ts",
      "help-flow.test.ts", "help-messages.test.ts", "action-exports/client-bundle erweitern"

# Danach parallel:
Task: "lib/help/messages.ts"
Task: "lib/help/prompt.ts"
Task: "lib/help/search.ts + lib/help/store.ts"
```

---

## Implementation Strategy

### MVP First (alle P1: US3 → US1 → US2)

1. Phase 1 und 2 (Migration anwenden lassen, Keys durch den Nutzer).
2. **US3:** Index aufbauen. **Stopp und prüfen:** Szenarien 2 und 3.
3. **US1:** Fragen mit Quellen. **Stopp und prüfen:** Szenario 6 (1–3, 6, 8).
4. **US2:** Ablehnung absichern. **Stopp und prüfen:** Szenario 6 (4, 5, 7).

Die Hilfe ohne US2 nicht ausliefern. Erst beide Ablehnungsstufen machen sie verlässlich.

### Incremental Delivery

1. MVP (US3 + US1 + US2) mit Polish T053–T058, dann Auslieferung T059.
2. US4 „Test it“: Nachweis für das Workshop-Board und Kalibrierung der Schwelle. Sinnvoll schon **vor** T059, damit die Schwelle geprüft ausgeliefert wird.
3. US5 Golden Set: Regressionstest für spätere Änderungen an Doku, Prompt oder Modell.

### Abhängigkeiten zu 014

014 ist seit 2026-10-13 zusammen mit 015 ausgeliefert; offen sind dort nur T044 (optional) und T053. 015 braucht in Production mindestens 014/T050 (erledigt). Den echten Key-Test (014/T025) kann T048 mit abdecken, weil Modell-ID und `temperature` dieselben sind.

---

## Notes

- Markierung „[P]“ heißt: andere Dateien, keine offenen Abhängigkeiten.
- Lokal und Production nutzen **dieselbe** Datenbank: Index-Läufe und Testabstimmungen treffen Production. Testdaten danach aufräumen.
- Kein Key, kein Kopfeintrag und keine Roh-Antwort von OpenAI gehört in Logs, Ausgaben oder Commits.
- Nach jeder Aufgabe bzw. logischen Gruppe committen (lokal); pushen erst bei T059.

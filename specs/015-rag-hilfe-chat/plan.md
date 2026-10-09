# Implementation Plan: Hilfe-Chat – Fragen zur App, beantwortet aus der eigenen Dokumentation (RAG)

**Branch**: `015-rag-hilfe-chat` (gearbeitet auf `main`) | **Date**: 2026-10-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/015-rag-hilfe-chat/spec.md`

**Artefakte**: [research.md](research.md) · [data-model.md](data-model.md) · [contracts/](contracts/) · [quickstart.md](quickstart.md)

## Summary

Organisatoren mit hinterlegtem OpenAI-Key (014) bekommen im Organisator-Bereich einen Kasten „Hilfe fragen“. Fragen werden über eine **deterministische RAG-Kette** nach Vorbild von `deterministic-chain.ts` aus dem Workshop beantwortet:

1. Frage einbetten (`text-embedding-3-small`)
2. Top 4 im eigenen Index suchen (Supabase pgvector, `match_help_chunks`)
3. Mindest-Ähnlichkeit prüfen; liegt nichts darüber, sofort ablehnen
4. Antwort über die Responses API mit strengem JSON-Schema `{found, answer, sources}`
5. Quellen bildet die App aus den Metadaten der gelieferten Abschnitte

Der Index hat zwei eigene Dokumente:
- ein neues, nutzerfreundliches **Produkthandbuch** (`content/hilfe/produkthandbuch.md`)
- die **Datenschutzerklärung**, direkt aus der echten Seite gerendert, damit es keine zweite Fassung gibt

Beide werden entlang der Überschriften zerlegt (stabile IDs, Fingerabdruck je Abschnitt) und lokal vom Betreiber mit `npm run hilfe:index` eingespielt. Dafür gibt es einen eigenen Schreib-Schlüssel und einen eigenen OpenAI-Key, beide nur in `.env.local`.

`npm run hilfe:pruefen` liefert den Nachweis „Test it“ (5 + 1 Fragen) und das Golden Set (10 Paare) gegen dieselbe Kette.

Kosten trägt der Key des Organisators, gedeckelt auf 20 Fragen je Abstimmung und Tag (fail-closed). Fragen und Antworten werden nicht gespeichert.

## Technical Context

**Language/Version**: TypeScript 5, Node.js 24 (lokal v24.19.0, CI Node 24)

**Primary Dependencies**:
- Next.js 16.3.5 (App Router, Server Actions, `after()`), React 19 (`react-dom/server` für den Index-Aufbau)
- `@supabase/ssr` bzw. `@supabase/supabase-js`
- OpenAI per `fetch`, ohne SDK und **ohne LangChain** (research.md 6)
- **neu (dev):** `tsx` für die lokalen Befehle; `@next/env` (gehört zu Next) zum Laden von `.env.local`

**Storage**: Supabase Postgres 17 im Projekt `project-ref` (eu-west-2). Migration `0019_help_chunks.sql`:
- Erweiterung `vector` 0.8.2 im Schema `extensions`
- Tabelle `public.help_chunks` mit `vector(1536)`, RLS nur Lesen
- `private.help_index_key` und die Funktionen `match_help_chunks`, `help_index_ready`, `help_index_state`, `sync_help_chunks`
- Bremsen `help_question` und `help_question_poll`

**Testing**:
- Jest (`tests/unit`, node, `next/jest`): Kette, Ablauf und Zerlegung als reine Funktionen mit eingespritzten Abhängigkeiten; die Datenschutz-Seite wird im Test echt gerendert.
- Live-Prüfung über `npm run hilfe:pruefen` (lokal, nicht in CI).
- Browser-Check wie in 014.

**Target Platform**: Vercel (Production `vegans.vercel.app`, Funktionen in `fra1`); `maxDuration = 60` ist auf der Abstimmungsseite schon gesetzt.

**Project Type**: Web-App (ein Next.js-Projekt) plus zwei lokale Node-Skripte.

**Performance Goals**:
- Antwort in unter 10 s für 95 % der Fragen (SC-004), Deadline 18 s (FR-024)
- Index-Aufbau unter 30 s

**Constraints**:
- Key des Organisators nie im Browser, Log oder Antwort
- Betreiber-Key und Index-Schlüssel nie in Vercel und nie im App-Code
- Fragen und Antworten werden nicht gespeichert
- Antworten nur mit Quelle aus den gelieferten Abschnitten
- keine Wiederholungen
- Browser-Paket ohne Server- und Krypto-Module

**Scale/Scope**:
- 2 Dokumente, ~28 Abschnitte, ~10 000 Tokens
- höchstens 20 Fragen je Abstimmung und Tag
- Stammtisch-Gruppen

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

`.specify/memory/constitution.md` ist noch die unausgefüllte Vorlage und setzt keine Gates. Maßgeblich sind die Projektregel und die Muster der Features 005, 013 und 014:

| Regel / Muster | Erfüllt durch | Status |
|---|---|---|
| **Every feature requires a test** (`.claude/rules/project-quality.md`): Jest in `tests/unit/`, zuerst rot, `npm test` grün | FR-037; 11 neue und 4 erweiterte Testdateien (quickstart.md, Szenario 1). Live-Prüfungen kommen zusätzlich, nicht statt Unit-Tests. | ✅ |
| Server-Action-Dateien exportieren nur ihre Action (014/FR-022) | `help-actions.ts` exportiert nur `askHelpAction`; Test in `action-exports.test.ts` | ✅ |
| Speicher-/Entschlüsselungsmodule sind `server-only`, reine Module testbar | `lib/help/store.ts` mit `server-only`. Kette, Ablauf, Zerlegung und OpenAI-Bausteine sind rein bzw. ohne `server-only` (research.md 10), abgesichert über `client-bundle.test.ts` | ✅ |
| Kosten-Bremsen fail-closed (014/FR-028) | `help_question_poll` über `consumeStrictRateLimit`; Index-Prüfung vor dem Zählen | ✅ |
| Keine Geheimnisse in Logs oder Antworten (014, Logging-Regeln) | Logzeile `[help] result` ohne Frage, Antwort und Key; Test in `help-flow.test.ts` | ✅ |
| Neue Datenverarbeitung in der Datenschutzerklärung nachtragen (003, README) | FR-033, Entwurf in [contracts/datenschutz-text.md](contracts/datenschutz-text.md) | ✅ |
| Schloss der Datenbank (005): Zugriff nur mit App-Schlüssel | Lesen über RLS `is_app_request()`. Schreiben nur mit eigenem Index-Schlüssel, ohne Schreib-Policies. | ✅ |
| Spec-Kit-Ablauf, Doku im README | dieser Plan; README-Abschnitt in den Tasks | ✅ |

**Re-Check nach Phase 1:** bestanden. Der Entwurf führt keine Verstöße ein. Zwei bewusste Ergänzungen stehen unter „Complexity Tracking“.

## Project Structure

### Documentation (this feature)

```text
specs/015-rag-hilfe-chat/
├── spec.md                       # Spezifikation (mit Clarifications)
├── plan.md                       # dieser Plan
├── research.md                   # Phase 0: Entscheidungen
├── data-model.md                 # Phase 1: Tabelle, Chunks, Typen, Handbuch-Gliederung
├── quickstart.md                 # Phase 1: Einrichtung und Prüfszenarien
├── contracts/
│   ├── help-action.md            # Server Action + Kasten + Texte
│   ├── database.md               # SQL-Funktionen, Grants, Einrichtung
│   ├── openai-requests.md        # Embeddings-/Responses-Body, Prompt, Schema, Fehler
│   ├── scripts-cli.md            # hilfe:index, hilfe:pruefen
│   ├── question-set.schema.json  # Format der Fragenlisten
│   └── datenschutz-text.md       # Text-Ergänzungen (FR-033)
├── checklists/requirements.md    # Qualitätsprüfung der Spec
└── tasks.md                      # Phase 2 (/speckit-tasks) – noch nicht angelegt
```

### Source Code (repository root)

```text
content/hilfe/
└── produkthandbuch.md            # NEU: Dokument 1 (Gliederung: data-model.md 9)

lib/
├── openai-core.ts                # NEU: reine OpenAI-Bausteine aus openai-summary.ts (+ 403/404 model_not_found)
├── openai-summary.ts             # GEÄNDERT: importiert/re-exportiert aus openai-core.ts, bleibt server-only
├── limits.ts                     # GEÄNDERT: Buckets help_question, help_question_poll + Texte
└── help/                         # NEU
    ├── documents.ts              # Dokument-Liste, parseMarkdownSections, htmlToSections
    ├── chunking.ts               # chunkDocument, slugify, contentHash
    ├── prompt.ts                 # HELP_INSTRUCTIONS, buildHelpInput, HELP_ANSWER_SCHEMA, parseHelpAnswer
    ├── openai.ts                 # embedTexts, requestHelpAnswer, classifyHelpOpenAiError (ohne server-only)
    ├── chain.ts                  # runHelpChain (rein, deps) – Kette wie deterministic-chain.ts
    ├── flow.ts                   # runHelpQuestion (rein, deps) – Key, Index-Prüfung, Zählung, Status, Log
    ├── search.ts                 # searchHelpChunksWith(client, …), helpIndexReadyWith(client) – App + Skripte
    ├── store.ts                  # server-only: Wrapper mit createClient() für die Action
    ├── messages.ts               # Texte, validateHelpQuestion (rein, auch im Browser)
    └── question-sets.ts          # validateQuestionSet, evaluateQuestion (Unit-Test + Prüfbefehl)

app/
├── poll/[token]/help-actions.ts  # NEU: "use server", nur askHelpAction
└── (standard)/datenschutz/page.tsx  # GEÄNDERT: Texte nach contracts/datenschutz-text.md

components/
├── help-box.tsx                  # NEU: "use client", Kasten „Hilfe fragen“
└── organizer-box.tsx             # GEÄNDERT: <HelpBox> nach <AiKeyForm>

scripts/                          # NEU (nur lokal)
├── help-script-env.ts            # Env laden (@next/env), Pflichtvariablen, Script-DB-Client
├── hilfe-index.ts                # npm run hilfe:index [--dry-run]
└── hilfe-pruefen.ts              # npm run hilfe:pruefen [--set] [--only] [--repeat]

supabase/migrations/
└── 0019_help_chunks.sql          # NEU (contracts/database.md)

tests/
├── hilfe/                        # NEU: Fragenlisten (kein Jest, vom Prüfbefehl gelesen)
│   ├── test-it.json              # 5 + 1 (FR-035)
│   └── golden-set.json           # 10 Paare (FR-036)
└── unit/
    ├── help-documents.test.ts         # NEU: Markdown-/HTML-Abschnitte, Entities, Leerraum
    ├── help-chunking.test.ts          # NEU: Slugs, IDs, Teilen > 3000, Determinismus, Hash
    ├── help-prompt.test.ts            # NEU: Instructions, Input-Aufbau, Escape, parseHelpAnswer-Fälle
    ├── help-openai.test.ts            # NEU: Request-Bodies (genau die Felder), fetch-Optionen, Fehlerzuordnung je Schritt
    ├── help-chain.test.ts             # NEU: Schwelle ohne Antwort-Aufruf, Top 4, Deadline, Quellen
    ├── help-flow.test.ts              # NEU: Reihenfolge, Key-Status, Index leer, Zählung, Log ohne Inhalte
    ├── help-messages.test.ts          # NEU: Eingabeprüfung, Texte vollständig und wortgleich
    ├── help-question-sets.test.ts     # NEU: Schema + Zusatzregeln, chunkIds existieren
    ├── help-handbook.test.ts          # NEU: keine Interna im Handbuch
    ├── help-privacy-source.test.ts    # NEU: echte Datenschutz-Seite → ≥ 11 Abschnitte inkl. Hilfe-Absatz
    ├── help-env-usage.test.ts         # NEU: HELP_* nur unter scripts/ (FR-030)
    ├── action-exports.test.ts         # ERWEITERT: help-actions.ts, lib/help/store.ts server-only
    ├── client-bundle.test.ts          # ERWEITERT: help-box.tsx zieht keine Server-/OpenAI-Module
    ├── rate-limit.test.ts             # ERWEITERT: neue Buckets
    └── openai-summary.test.ts         # ERWEITERT: 403 model_not_found → model_missing

package.json                      # GEÄNDERT: devDependency tsx; Skripte hilfe:index, hilfe:pruefen
.env.local.example                # GEÄNDERT: HELP_INDEX_KEY, HELP_OPENAI_API_KEY (nur lokal)
README.md                         # GEÄNDERT: Abschnitt „Hilfe im Organisator-Bereich (RAG)“
```

**Structure Decision**:
- Ein Next.js-Projekt wie bisher.
- Die Hilfe-Logik liegt gebündelt unter `lib/help/`, reine Module mit eingespritzten Abhängigkeiten nach dem Muster von `lib/ai-summary-fallback.ts`.
- `scripts/` ist neu und enthält nur lokale Werkzeuge.
- Fragenlisten liegen als Regressionsdaten unter `tests/hilfe/`. Jest führt sie nicht aus, `testMatch` ist nur `*.test.ts`.

### Umsetzungsreihenfolge (Vorschlag für `/speckit-tasks`)

1. **Grundlage:**
   - Migration 0019 schreiben; der Betreiber wendet sie an und richtet den Schlüssel ein
   - `tsx` und npm-Skripte
   - `openai-core.ts` herauslösen (014-Tests grün halten) und den Fix für `model_not_found`
2. **US3 (Index):**
   - Handbuch schreiben
   - `documents.ts`, `chunking.ts`, `search.ts` (Index-Teil), `hilfe-index.ts`
   - Tests zuerst rot
3. **US1 + US2 (Kette, Ablehnung, Kasten):**
   - `prompt.ts`, `openai.ts`, `chain.ts`, `flow.ts`, `store.ts`, `messages.ts`
   - Action, `help-box.tsx`, `organizer-box.tsx`
   - Bremsen in `limits.ts`
4. **US4 + US5 (Nachweis):**
   - Fragenlisten und `hilfe-pruefen.ts`
   - Schwelle kalibrieren und in research.md nachtragen
5. **Abschluss:**
   - Datenschutz-Texte, README, `.env.local.example`
   - Gesamtprüfung (Test, Lint, Typen, Build), Browser-Check
   - Auslieferung nach [quickstart.md](quickstart.md#auslieferung-reihenfolge)

## Complexity Tracking

Keine Verstöße gegen Regeln. Zwei bewusste Ergänzungen, jeweils mit verworfener einfacherer Lösung:

| Ergänzung | Warum nötig | Einfachere Alternative verworfen, weil |
|---|---|---|
| Eigener Schreib-Schlüssel `HELP_INDEX_KEY` plus zwei `security definer`-Funktionen | FR-010: Nur der Aufbau-Befehl darf schreiben. Die App hat `APP_DB_KEY` und dürfte sonst auch schreiben. | Schreib-Policies auf `is_app_request()` würden der App Schreibrechte geben. Ein Service-Role-Key lokal öffnet die ganze Datenbank. |
| `lib/openai-core.ts` ohne `server-only` (reine Teile aus 014 herausgelöst) | Skripte laufen in normalem Node; dort wirft `server-only`. Die Export-Bedingung `react-server` bricht `react-dom/server`. | Kopien von `extractOutputText` und Fehlerzuordnung in `lib/help/`: zwei Fassungen derselben Logik, und der 014-Fix für `model_not_found` müsste doppelt gepflegt werden. |

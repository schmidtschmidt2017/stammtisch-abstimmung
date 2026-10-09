# Research: Hilfe-Chat mit RAG (015)

**Stand**: 2026-10-09 · **Spec**: [spec.md](spec.md) · **Plan**: [plan.md](plan.md)

Jede Entscheidung folgt dem Schema **Entscheidung → Begründung → Verworfene Alternativen**.

Geprüft wurden:
- die Codebasis (014: Key-Speicher, OpenAI-Aufrufe, Bremsen; 005: Schloss)
- das Workshop-Repo `Documents/DL/RAG1/dl-school-agentic-main`
- die OpenAI-Doku (Embeddings, Stand Oktober 2026)
- die Supabase-Doku (pgvector)
- das Supabase-Projekt `project-ref` (Erweiterungen)

## 1. Embedding-Modell

**Entscheidung:** `text-embedding-3-small`, 1536 Dimensionen (Standard, kein `dimensions`-Parameter). Für Index und Fragen gilt dasselbe Modell, als Konstante `HELP_EMBEDDING_MODEL`.

**Begründung:**
- Laut OpenAI-Doku (Oktober 2026) gibt es weiterhin nur die dritte Generation (`-3-small`, `-3-large`) und `ada-002`. Ein neueres Embedding-Modell gibt es nicht.
- `-3-small` kostet etwa 0,02 $ je 1 Mio. Tokens: Der ganze Index (~30 Abschnitte, ~10 000 Tokens) kostet unter 0,1 Cent, eine Frage praktisch nichts.
- Die Vektoren sind auf Länge 1 normiert, Kosinus-Ähnlichkeit und Skalarprodukt sind also gleichwertig.
- Mit 1536 Dimensionen funktioniert sogar ein späterer HNSW-Index (Grenze 2000).

**Verworfen:**
- `text-embedding-3-large` (3072 Dimensionen, 6,5-fach teurer): Für ~30 deutsche Abschnitte bringt es keinen messbaren Gewinn.
- Gekürzte Vektoren (`dimensions: 512`): spart kaum etwas und kostet etwas Qualität.
- `gte-small` in einer Supabase Edge Function (kostenlos): wäre ein zweiter Laufzeit-Ort, ist schwächer auf Deutsch und hätte eine zweite Kette neben OpenAI bedeutet.

## 2. Vektorspeicher: pgvector in der App-Datenbank

**Entscheidung:**
- Die Erweiterung `vector` (0.8.2, im Projekt verfügbar, noch **nicht** aktiviert) wird per Migration im Schema `extensions` aktiviert.
- Neue Tabelle `public.help_chunks` mit Spalte `embedding extensions.vector(1536)`.
- **Kein Vektor-Index:** Bei unter 100 Zeilen ist der vollständige Scan exakt und schneller als HNSW.
- Suche über die SQL-Funktion `public.match_help_chunks`:
  - Kosinus-Abstand `operator(extensions.<=>)`, `set search_path = ''`
  - Ähnlichkeit = `1 - Abstand`
  - höchstens 10 Treffer
  - `security invoker`, damit die RLS-Leseregel `is_app_request()` greift

**Begründung:**
- So hat es der Nutzer entschieden (nicht Pinecone).
- Es ist dieselbe Datenbank wie die App, also kein weiterer Dienst und kein weiterer Auftragsverarbeiter.
- PostgREST kennt die Vektor-Operatoren nicht, deshalb läuft die Suche über eine Funktion (Supabase-Doku „Semantic search“).

**Verworfen:**
- Pinecone wie im Workshop: weiterer Dienst, weiterer Key, weiterer Auftragsverarbeiter.
- HNSW-Index: lohnt sich erst ab Tausenden Zeilen und liefert nur Näherungswerte.

## 3. Wer schreibt in den Index: eigener Schreib-Schlüssel nur für den Index-Aufbau

**Entscheidung:**
- Auf `help_chunks` gibt es **keine** Schreib-Policies. Geschrieben wird nur über zwei `security definer`-Funktionen:
  - `public.help_index_state()`: liest IDs und Fingerabdrücke
  - `public.sync_help_chunks(rows, keep_ids)`: legt an, ersetzt und entfernt
- Beide prüfen `private.is_help_index_request()`. Das Muster ist dasselbe wie beim Schloss aus 005:
  - Kopfeintrag `x-help-index-key`
  - In der Datenbank steht nur der SHA-256 in `private.help_index_key`.
- Der Schlüssel `HELP_INDEX_KEY` liegt **nur** in der `.env.local` des Betreibers, nie in Vercel.

**Begründung:**
- FR-010 verlangt: Schreiben darf nur der Aufbau-Befehl.
- Der Production-Server hat `APP_DB_KEY`. Mit Schreib-Policies auf `is_app_request()` könnte also auch die App den Index verändern. Mit dem eigenen Schlüssel kann das nur der Betreiber.
- Ein geleakter Index-Schlüssel betrifft nur den Hilfe-Index, keine Abstimmungsdaten.

**Verworfen:**
- **Service-Role-Key lokal:** Er umgeht alle RLS-Regeln für die ganze Datenbank, und das Projekt verzichtet bisher bewusst darauf.
- **Generierte SQL-Datei, die der Betreiber im SQL-Editor ausführt:** ~1 MB SQL je Aufbau, und das Prüfen auf „unverändert“ (FR-009) wäre nicht möglich.
- **Aufbau-Knopf unter `/betreiber`:** Production bräuchte dafür einen OpenAI-Key. Das widerspricht der Klärung „kein Betreiber-Key in Production“.

## 4. Dokumentquellen

### 4a. Produkthandbuch

**Entscheidung:** Ein neues Markdown-Dokument `content/hilfe/produkthandbuch.md`, für Organisatoren und Teilnehmer geschrieben und aus den nutzerrelevanten README-Abschnitten abgeleitet. Die Gliederung steht in [data-model.md](data-model.md#produkthandbuch-gliederung).

**Begründung:** Das README ist für Entwickler. Es nennt Umgebungsvariablen, Tabellen, Cron-Jobs, den Betreiber-Zugang `/betreiber/zugang/<…>` und Notfall-SQL. Die Hilfe würde das sonst an jeden Organisator weitergeben (FR-002). Ein Unit-Test verbietet solche Muster im Handbuch.

**Verworfen:** README direkt mit einer Liste erlaubter Abschnitte. Auch die erlaubten Abschnitte enthalten Interna, z. B. „Organisator und Limits“ mit `polls.admin_key_hash`.

### 4b. Datenschutzerklärung

**Entscheidung:**
- Der Aufbau-Befehl rendert die echte Seite `app/(standard)/datenschutz/page.tsx` mit `react-dom/server` (`renderToStaticMarkup`) zu HTML.
- `htmlToSections()` zerlegt das HTML entlang der `<section>`/`<h2>`-Grenzen in Abschnitte.
- Es gibt **keine** zweite Fassung im Repository.

**Machbarkeit geprüft (2026-10-09):** Mit `tsx` gerendert ergeben sich 11 Abschnitte, Umlaute, Konstanten (`RETENTION_MONTHS` usw.) und `next/link` sind korrekt.

**Begründung:** FR-003 verlangt eine einzige Quelle. Der Index enthält genau den Text der Seite, einschließlich der Werte aus `lib/legal.ts`.

**Verworfen:**
- **Fassung als Markdown-Kopie:** zwei Fassungen, die auseinanderlaufen.
- **Seite als Daten-Modul umbauen:** großer Umbau einer Rechtsseite mit Risiko.
- **HTML von der laufenden Seite holen:** Der Befehl hinge dann an einem laufenden Server und an Nexts Streaming-HTML.

**Hinweis:** Lokal und Production nutzen **dieselbe** Supabase-Datenbank (es gibt nur ein Projekt). Ein lokaler Aufbau füllt also direkt den Index für Production. Der Befehl warnt deshalb, wenn die Quelldateien uncommittete Änderungen haben. Der Ablauf in [quickstart.md](quickstart.md) baut den Index nach dem Deploy von `main` auf.

## 5. Zerlegung und IDs

**Entscheidung:**
- **Abschnitte:**
  - Handbuch: `##` (und `###` als Unterabschnitt mit Pfad „Oberabschnitt › Unterabschnitt“)
  - Datenschutz: je `<section>`
- **Größe:** Abschnitte über **3000 Zeichen** (≈ 750 Tokens auf Deutsch) werden an Absatzgrenzen geteilt.
- **Text jedes Chunks:** `<Dokument> – <Überschrift>`, Leerzeile, Inhalt (FR-007).
- **Stabile ID:** `<doc>-<slug(Überschrift)>[-<Teil>]`:
  - Umlaute → ae/oe/ue/ss, Kleinbuchstaben, sonst `-`, höchstens 80 Zeichen für den Slug (ID damit ≤ 100)
  - Beispiele: `datenschutz-8-speicherdauer`, `handbuch-abstimmung-beenden`
- **`chunk_index`:** laufende Nummer im Dokument, nur Metadatum, nicht Teil der ID. Ein neuer Abschnitt weiter oben ändert sonst alle IDs darunter.
- **Fingerabdruck:** `content_hash = sha256(<Embedding-Modell> + "\n" + Chunk-Text)`. Gleicher Text ergibt gleichen Hash und damit kein neues Embedding (FR-009, SC-005). Ein Modellwechsel ändert alle Hashes und führt zum vollständigen Neuaufbau (Annahme in der Spec).

**Begründung:** Das ist deterministisch (FR-006), IDs bleiben bei Umstellungen stabil, und die Kosten fallen nur für Änderungen an. Die Grenze von 3000 Zeichen hält 4 Abschnitte im Prompt klein (Kosten, SC-008). Alle heutigen Abschnitte liegen darunter.

**Verworfen:** feste Fenster mit Überlappung, also Zerlegen nach Zeichenzahl wie bei vielen RAG-Beispielen. Damit zerreißt man die natürliche Gliederung der beiden Dokumente, und die Quellenangabe „Dokument · Abschnitt“ wäre unscharf.

## 6. Antwortkette: wie `deterministic-chain.ts`, aber ohne LangChain

**Entscheidung:** Eine reine Funktion `runHelpChain(input, deps)` in `lib/help/chain.ts`. Sie bildet die Workshop-Kette Schritt für Schritt nach:

| Workshop (`deterministic-chain.ts`) | 015 |
|---|---|
| `searchDocuments({ query })` → Pinecone `topK 5` | `embed` → `match_help_chunks` (Top 4) |
| `formatContext(hits)` mit `[n] section · page` | `buildHelpInput(question, hits)` mit `[n] Dokument › Überschrift` |
| Decoy-Filter (`DECOY_ID`) | **Mindest-Ähnlichkeit**: Ohne Treffer darüber wird abgelehnt, ohne Modellaufruf |
| `ChatOpenAI` + `SystemMessage`/`HumanMessage` | Responses API: `instructions` (Regeln) + `input` (Abschnitte, Frage) |
| „say you could not find it“ (Freitext) | strukturierte Antwort `{found, answer, sources}`, App setzt den festen Ablehnungstext |

**Begründung:**
- MVP1 spricht OpenAI bewusst per `fetch` ohne SDK an (014, Standard 5): volle Kontrolle über den Request-Body (`store: false`, keine Kennungen), testbar mit eingespritztem `fetch`, keine neuen Laufzeit-Abhängigkeiten.
- Die Kette ist dieselbe wie im Workshop. Nur der Client ist schlanker.
- Dieselbe Funktion läuft in der App (Key des Organisators) und im Prüfbefehl (Betreiber-Key). Nur `apiKey` und die DB-Verbindung werden ausgetauscht (FR-018).

**Verworfen:** `@langchain/openai` + `@langchain/core` wie im Workshop. Drei neue Abhängigkeiten nur für einen HTTP-Aufruf, schlechter kontrollierbare Request-Bodies, und es würde nicht zum Muster von 014 passen.

## 7. Ablehnung in zwei Stufen und Quellen aus der App

**Entscheidung:**
1. **Schwelle:** Abschnitte mit Ähnlichkeit unter `HELP_MIN_SIMILARITY` (Startwert **0,30**) werden verworfen. Bleibt keiner übrig, kommt sofort der Ablehnungstext. Es gibt keinen Modellaufruf, nur das Embedding der Frage wurde berechnet (FR-013).
2. **Modell:** Strukturierte Ausgabe (`json_schema`, `strict`):

   ```json
   { "found": boolean, "answer": string, "sources": integer[] }
   ```

   - `found: false` führt zum Ablehnungstext.
   - Nummern in `sources`, die nicht geliefert wurden, verwirft die App. Bleibt keine gültige Quelle, kommt ebenfalls der Ablehnungstext (FR-015).
3. Angezeigte Quellen kommen **nur** aus den Metadaten der gelieferten Abschnitte (Dokument · Überschrift), nie als Freitext vom Modell.

**Begründung:** Zwei unabhängige Sicherungen gegen Halluzination. Eine Frage wie „Welche Schuhgröße hat der Betreiber?“ kann über „1. Verantwortlicher“ die Schwelle knapp überspringen. Dann greift Stufe 2. Ein Flag ist robuster als der Vergleich eines Ablehnungssatzes.

**Folge für die Spec:** FR-014, vierter Punkt, wurde präzisiert: Das Modell meldet „nicht gefunden“, und den Ablehnungstext setzt die App.

**Schwellwert kalibriert (2026-10-09):** `HELP_MIN_SIMILARITY = 0.40`. Gemessen mit `npm run hilfe:pruefen` (Golden Set): erwartete Treffer mindestens 0,527, unbeantwortbare Fragen höchstens 0,345. Mit 0,40 lehnen beide Ablehnungsfragen schon in Stufe 1 ab, ohne Modellaufruf. Bei 0,30 hatte die Schuhgrößen-Frage die Schwelle knapp übersprungen (0,34) und wurde erst in Stufe 2 vom Modell abgelehnt (10 von 10 Läufen). Nebenbefund des Golden Sets: Der Standort der Daten (London/Frankfurt) fehlte im Produkthandbuch, deshalb fand die Suche „Speicherdauer“ statt des passenden Abschnitts. Das Handbuch wurde ergänzt.

## 8. Antwortmodell und Request

**Entscheidung:**
- `POST https://api.openai.com/v1/responses`, Modell aus `openAiModel()` (014: `OPENAI_MODEL`, Standard `gpt-6-luna`).
- Erlaubte Body-Felder, **nur** diese:
  - `model`
  - `store: false`
  - `reasoning: { effort: "none" }`
  - `temperature: 0`
  - `max_output_tokens: 500`
  - `instructions`
  - `input`
  - `text` (JSON-Schema)
- Embeddings: `POST https://api.openai.com/v1/embeddings` mit `{ model, input, encoding_format: "float" }`. Die Embeddings-API kennt kein `store`.
- fetch-Optionen wie in 014: `redirect: "error"`, `cache: "no-store"`, `AbortSignal.timeout(…)`.

**Begründung:** Gleiches Modell und gleiche Konfiguration wie 014, also ein Ort für die Modellwahl. Mit Temperatur 0 und Schema sind die Antworten nahezu deterministisch (FR-017).

**Offen aus 014 (T025):** Die Modell-ID `gpt-6-luna` und `temperature` wurden noch nicht mit einem echten Key bestätigt. Der Prüfbefehl von 015 deckt das mit auf. Ein Fehler zeigt sich als `model_not_found` (siehe 9).

## 9. Fehlerzuordnung und ein Befund in 014

**Befund:**
- Fehlt einem Projekt-Key der Zugriff auf ein Modell, antwortet OpenAI mit **HTTP 403** und `code: "model_not_found"` („Project … does not have access to model …“). Das zeigen mehrere Fälle in der OpenAI-Community.
- `classifyOpenAiError` aus 014 macht aus jedem 403 außer der Regionssperre `invalid`. Der Key würde so fälschlich als „abgelehnt“ markiert.

**Entscheidung:**
- `classifyOpenAiError` wird ergänzt: **403 oder 404 mit `model_not_found`** ergibt `model_missing`. Das korrigiert auch 014; der Test `openai-summary.test.ts` wird erweitert.
- Die Hilfe wickelt das je Schritt ab (`classifyHelpOpenAiError(step, …)`):

| Schritt | Fehler | Key-Status | Organisator sieht |
|---|---|---|---|
| Embedding | 401 | `invalid` | `AI_KEY_INVALID` (014-Text) |
| Embedding | 429 mit Abrechnungs-Code | `no_quota` | `AI_KEY_NO_QUOTA` |
| Embedding | 403/404 `model_not_found` | **unverändert** | `EMBEDDING_MODEL_MISSING` (eigener Text) |
| Antwort | 403/404 `model_not_found` | `model_missing` | `AI_KEY_MODEL_MISSING` |
| beide | 403 Regionssperre, 400, 5xx, 429 Rate, Netzwerk, Timeout | unverändert | `UNAVAILABLE` |

**Begründung:** Der Embedding-Zugriff betrifft nur die Hilfe. Die Zusammenfassung aus 014 kann trotzdem funktionieren, deshalb darf der Status nicht kippen (Spec, Grenzfälle).

## 10. Gemeinsame OpenAI-Bausteine ohne `server-only`

**Entscheidung:**
- Die reinen Teile aus `lib/openai-summary.ts` wandern nach `lib/openai-core.ts`, **ohne** `server-only`:
  - `extractOutputText`, `classifyOpenAiError`, `BILLING_CODES`
  - `OPENAI_RESPONSES_URL`, `DEFAULT_OPENAI_MODEL`, `openAiModel`
  - ein exportierter Aufruf-Helfer `postOpenAiJson`
- `lib/openai-summary.ts` exportiert sie unverändert weiter, damit die Tests und Importe von 014 gleich bleiben.
- Auch die Hilfe-Module unter `lib/help/` außer `store.ts` haben kein `server-only`.

**Begründung:**
- Die Prüf- und Aufbau-Skripte laufen mit `tsx` in normalem Node. Dort wirft `server-only` beim Import.
- Die Export-Bedingung `react-server` ist keine Lösung: Sie bricht `react-dom/server`, und das braucht der Aufbau-Befehl für die Datenschutz-Seite.
- Geheimnisse stecken in diesen Modulen nicht, der Key kommt als Parameter.
- Den Schutz vor dem Browser-Paket übernimmt der erweiterte `client-bundle.test.ts`.

## 11. Skripte: `tsx` und `@next/env`

**Entscheidung:**
- Neue devDependency **`tsx`** und zwei npm-Skripte:
  - `hilfe:index` → `tsx scripts/hilfe-index.ts`
  - `hilfe:pruefen` → `tsx scripts/hilfe-pruefen.ts`
- Umgebungsvariablen lädt `loadEnvConfig` aus `@next/env` (gehört zu Next), also dieselbe Reihenfolge wie die App (`.env.local`).
- Die DB-Verbindung der Skripte ist ein eigener `@supabase/supabase-js`-Client mit Anon-Key und Kopfeinträgen. Der Server-Client `lib/supabase/server.ts` braucht `next/headers` und läuft deshalb nicht in Skripten.

**Begründung:**
- `tsx` versteht die Pfad-Aliase `@/…` aus `tsconfig.json` und TSX (Datenschutz-Seite).
- Das Workshop-Repo nutzt ebenfalls `tsx`.
- Node 24 kann TypeScript zwar selbst ausführen, aber ohne Pfad-Aliase und ohne TSX.

**Verworfen:** `ts-node` (schon da, aber mit `moduleResolution: bundler` und Aliasen umständlich) und Jest als Skript-Läufer.

## 12. Bremsen und Kosten

**Entscheidung:**
- `help_question`: IP-Bremse, 5 in 10 Minuten, über `consumeRateLimit`. Fail-open wie `ai_summary`; IP-Fingerabdrücke werden nach 1 h gelöscht.
- `help_question_poll`: je Abstimmung 20 in 24 h (gleitend), über `consumeStrictRateLimit`, **fail-closed**. Gezählt wird vor dem ersten OpenAI-Aufruf, auch wenn danach abgelehnt wird (FR-028). Löschung nach 24 h.
- Migration: Prüfregel, Whitelist in `consume_rate_limit` und `purge_rate_limit_hits` um beide Buckets erweitern, Funktionskörper sonst wie in 0018.
- **Index-Prüfung vor dem Zählen:** Ist der Index leer oder nicht lesbar, ergibt das „nicht verfügbar“, ohne Zählung und ohne OpenAI (Spec, Grenzfälle).

**Kostenrahmen je Frage:**
- Embedding: ~20 Tokens, vernachlässigbar.
- Antwort:
  - Eingabe: Regeln (~250 Tokens) plus höchstens 4 Abschnitte à ≤ 750 Tokens, also ≤ 3300 Tokens.
  - Ausgabe: ≤ 500 Tokens.
- Bei Preisen kleiner Modelle (0,25–2 $ je 1 Mio. Eingabe-Tokens) liegt eine Frage unter 1 Cent. 20 Fragen am Tag bleiben je nach Modellpreis im Rahmen von SC-008.
- Den echten Preis von `gpt-6-luna` prüft die Umsetzung (wie 014/T025). Stellschrauben, falls nötig: Top-k, Chunk-Größe, `max_output_tokens`.

## 13. Zeitbudget

| Schritt | höchstens |
|---|---|
| Organisator-Prüfung, Key laden, Zählen (DB) | Rest |
| Embedding der Frage | 6 s |
| Suche (`match_help_chunks`) | 4 s (`abortSignal`) |
| Antwort (Responses) | 12 s, nur bei Restzeit ≥ 4 s |
| **Deadline gesamt** | **18 s** (FR-024: ≤ 20 s); die Seite hat schon `maxDuration = 60` |

## 14. Datenschutz

**Entscheidung:** Die Datenschutzerklärung bekommt Text-Ergänzungen (Entwurf in [contracts/datenschutz-text.md](contracts/datenschutz-text.md)):
- Abschnitt 5: Der Key wird auch für die Hilfe genutzt.
- Abschnitt 6: neuer Absatz „Hilfe im Organisator-Bereich“.
- Abschnitt 7: OpenAI als sonstiger Empfänger im Auftrag des Organisators, wie in 014.
- Abschnitte 3 und 8: Zähler für Hilfe-Fragen werden nach 24 h gelöscht.

**Begründung:**
- Dieselbe Konstellation wie 014: Key und Vertrag des Organisators, der Betreiber verarbeitet nur flüchtig.
- Neu ist allein die Frage des Organisators, plus öffentliche Doku-Abschnitte.
- Logs enthalten weder Frage noch Antwort (FR-031).

**Hinweis:** Der Text ist ein Entwurf. Die rechtliche Prüfung liegt beim Betreiber.

## 15. Quellen

- OpenAI, Embeddings Guide: https://developers.openai.com/api/docs/guides/embeddings
- Preise text-embedding-3-small (Stand 2026): https://pricepertoken.com/embedding/model/openai-text-embedding-3-small, https://www.costbench.com/software/embedding-apis/openai-embeddings/
- 403 `model_not_found` bei Projekt-Keys: https://community.openai.com/t/project-does-not-have-access-to-model-gpt-5-2-403-model-not-found-error/1371814, https://markaicode.com/errors/openai-api-permission-denied-fix/
- Supabase, Semantic search und Vector columns: https://supabase.com/docs/guides/ai/semantic-search, https://supabase.com/docs/guides/ai/vector-columns
- Supabase, Vector indexes: https://supabase.com/docs/guides/ai/vector-indexes
- Workshop-Vorlage: `Documents/DL/RAG1/dl-school-agentic-main/example/rag/deterministic-chain.ts`, `follow-up/README.md`

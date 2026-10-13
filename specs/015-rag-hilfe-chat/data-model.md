# Data Model: Hilfe-Chat mit RAG (015)

**Stand**: 2026-10-09 · Begründungen: [research.md](research.md) · Schnittstellen: [contracts/](contracts/)

## Übersicht

```text
Quellen (Repo)                      Index (Supabase)                 Laufzeit (flüchtig)
──────────────                      ────────────────                 ───────────────────
content/hilfe/produkthandbuch.md ┐
                                 ├─► HelpSection[] ─► HelpChunk[] ─► public.help_chunks ─► HelpHit[] ─► HelpAnswer
app/(standard)/datenschutz/      ┘   (Überschrift,     (ID, Index,     (+ embedding,        (Treffer +    (Antwort +
  page.tsx (gerendert)               Text)             Hash, Text)      Modell)              Ähnlichkeit)  Quellen)
```

## 1. HelpDocument (Code-Konstante, `lib/help/documents.ts`)

| Feld | Typ | Werte |
|---|---|---|
| `id` | `"handbuch" \| "datenschutz"` | genau diese zwei (FR-001) |
| `title` | string | „Produkthandbuch“, „Datenschutzerklärung“ |
| `source` | string | `content/hilfe/produkthandbuch.md` bzw. `app/(standard)/datenschutz/page.tsx` |
| `link` | string \| null | `null` bzw. `/datenschutz` (für die Quellenzeile) |

## 2. HelpSection (Zwischenstufe, rein)

| Feld | Typ | Regel |
|---|---|---|
| `heading` | string | Handbuch: Text der `##`-Überschrift, bei `###` als Pfad „Ober › Unter“. Datenschutz: `<h2>` der `<section>`. |
| `text` | string | Inhalt ohne Überschrift, Absätze mit Leerzeile getrennt, Aufzählungen als „- …“, ohne Markup |

- `parseMarkdownSections(md)`:
  - Text vor dem ersten `##` wird unter der `#`-Überschrift als eigener Abschnitt indexiert (geändert nach dem Code-Review T056; vorher ignoriert).
  - Leere Abschnitte werden übersprungen.
- `htmlToSections(html)`:
  - je `<section>…</section>` ein Abschnitt
  - Block-Tags (`p`, `li`, `dt`, `dd`, `br`, `address`) werden zu Zeilen, Inline-Tags entfernt
  - HTML-Entities werden dekodiert (`&amp; &lt; &gt; &quot; &#x27; &#39; &nbsp;`)
  - Leerraum wird je Zeile zusammengefasst

## 3. HelpChunk (`lib/help/chunking.ts`)

| Feld | Typ | Regel |
|---|---|---|
| `id` | string | `<doc>-<slug(heading)>`, bei geteilten Abschnitten ab Teil 2 `-2`, `-3` …. Doppelte Slugs im selben Dokument bekommen `-b`, `-c`. Muster `^[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 100 Zeichen |
| `doc` | `"handbuch" \| "datenschutz"` | aus HelpDocument |
| `docTitle` | string | aus HelpDocument |
| `source` | string | aus HelpDocument |
| `heading` | string | aus HelpSection (1–300 Zeichen) |
| `chunkIndex` | integer ≥ 0 | laufend je Dokument, in Lesereihenfolge |
| `content` | string | `"<docTitle> – <heading>\n\n<Text-Teil>"` (FR-007), 1–6000 Zeichen |
| `contentHash` | 64 Hex | `sha256(HELP_EMBEDDING_MODEL + "\n" + content)` |

**Slug:**
- Kleinbuchstaben; `ä→ae, ö→oe, ü→ue, ß→ss`
- alles außer `[a-z0-9]` → `-`
- `-` am Rand und doppelte `-` entfernen, höchstens 80 Zeichen (an `-` gekürzt), so bleibt die ID ≤ 100
- Beispiel: „8. Speicherdauer“ → `8-speicherdauer`

**Teilen:**
- Abschnitte über **3000 Zeichen** werden an Absatzgrenzen in möglichst gleich große Teile ≤ 3000 Zeichen zerlegt.
- Ein einzelner Absatz über 3000 Zeichen wird an Satzgrenzen geteilt.

**Invarianten (Unit-Tests):**
- deterministisch (FR-006)
- IDs eindeutig über beide Dokumente
- jedes Dokument hat ≥ 1 Chunk
- kein Chunk ist leer

## 4. Tabelle `public.help_chunks` (Migration `0019_help_chunks.sql`)

| Spalte | Typ | Constraint |
|---|---|---|
| `id` | `text` | PK; `~ '^[a-z0-9]+(-[a-z0-9]+)*$'`, `char_length ≤ 100` |
| `doc` | `text` | `in ('handbuch', 'datenschutz')` |
| `doc_title` | `text` | 1–100 Zeichen |
| `source` | `text` | 1–200 Zeichen |
| `heading` | `text` | 1–300 Zeichen |
| `chunk_index` | `integer` | `>= 0` |
| `content` | `text` | 1–6000 Zeichen |
| `content_hash` | `text` | `~ '^[0-9a-f]{64}$'` |

*`content_hash` = sha256(Modell + Inhalt + `chunk_index` + `source`), seit dem Code-Review T056: verschobene Abschnitte gelten als geändert und bekommen ihre neue Position.*
| `embedding_model` | `text` | 1–100 Zeichen |
| `embedding` | `extensions.vector(1536)` | `not null` |
| `updated_at` | `timestamptz` | `default now()`, nur bei Anlegen/Ersetzen gesetzt |

- **RLS an:**
  - Lesen: Policy `help_chunks_select_app` mit `(select private.is_app_request())`
  - **Keine** Schreib-Policies
  - zusätzlich `revoke insert, update, delete … from anon, authenticated`
- **Kein Vektor-Index** (unter 100 Zeilen, siehe research.md 2).
- Inhalt: nur öffentliche Doku-Texte, keine Abstimmungs- oder Personendaten (FR-008). Es gibt keinen FK zu `polls` und keine Löschfrist.

## 5. Schreib-Schlüssel des Index

| Objekt | Inhalt |
|---|---|
| `private.help_index_key` | genau eine Zeile: `key_hash` (64 Hex, SHA-256 von `HELP_INDEX_KEY`), `created_at`; `revoke all` für `public, anon, authenticated` |
| `private.is_help_index_request()` | `true`, wenn der Kopfeintrag `x-help-index-key` (≥ 32 Zeichen) gehasht `key_hash` ergibt; `security definer`, `set search_path = ''`, Ausführung für `public, anon, authenticated` entzogen (nur aus den Definer-Funktionen genutzt) |

Den Wert setzt der Betreiber einmalig per SQL (siehe [quickstart.md](quickstart.md)). Er steht nie in einer Migration.

## 6. Bremsen (`private.rate_limit_hits`, erweitert)

| Bucket | Subject | Grenze | Verhalten | Löschung |
|---|---|---|---|---|
| `help_question` | HMAC der IP (`clientSubject`) | 5 in 600 s | fail-open (`consumeRateLimit`) | nach 1 h (wie alle IP-Buckets) |
| `help_question_poll` | HMAC der Abstimmungs-ID (`pollSubject`) | 20 in 86 400 s | **fail-closed** (`consumeStrictRateLimit`) | nach 24 h |

Die Migration ergänzt Prüfregel `rate_limit_hits_bucket_valid`, Whitelist in `public.consume_rate_limit` und `private.purge_rate_limit_hits()`. Der Rest der Funktionskörper bleibt wie in 0018.

## 7. Laufzeit-Typen (flüchtig, nie gespeichert)

### HelpHit (Ergebnis von `match_help_chunks`)

`{ id, doc, docTitle, heading, chunkIndex, content, similarity }`, wobei `similarity = 1 − Kosinus-Abstand` ∈ [−1, 1].

### HelpChainResult (`lib/help/chain.ts`)

```ts
type HelpChainResult =
  | { ok: true; outcome: "answered"; text: string; sources: HelpSource[]; hits: HitLog[]; keyEffect: "valid" }
  | { ok: true; outcome: "refused"; reason: "threshold" | "model" | "no_valid_source"; hits: HitLog[]; keyEffect: "valid" }
  | { ok: false; step: "embedding" | "search" | "answer"; failure: OpenAiFailure | { kind: "search_failed" | "deadline" };
      keyEffect: KeyEffect; organizerError?: HelpKeyError; config: boolean; hits: HitLog[] };
type HelpSource = { doc: "handbuch" | "datenschutz"; docTitle: string; heading: string; link: string | null };
type HitLog = { id: string; similarity: number };
```

- `sources`: Reihenfolge wie vom Modell genannt, je Überschrift höchstens einmal.
- `refused` bei `threshold` bedeutet: kein Antwort-Aufruf.

### HelpResult (`lib/help/flow.ts`, Rückgabe an die Action)

```ts
type HelpResult = { ok: true; answer: HelpAnswer } | { ok: false; error: HelpError };
type HelpAnswer = { kind: "answered"; text: string; sources: HelpSource[] } | { kind: "refused" };
type HelpError =
  | "FORBIDDEN" | "NOT_FOUND" | "QUESTION_EMPTY" | "QUESTION_TOO_LONG" | "RATE_LIMITED"
  | "NO_KEY" | "AI_KEY_INVALID" | "AI_KEY_NO_QUOTA" | "AI_KEY_MODEL_MISSING"
  | "EMBEDDING_MODEL_MISSING" | "POLL_LIMIT" | "UNAVAILABLE";
```

### Zustände einer Frage

```text
eingegeben ─► geprüft (Organisator, Länge) ─► IP-Bremse ─► Key brauchbar? ─► Index lesbar? ─► gezählt (je Abstimmung)
   │               │                            │              │                 │                 │
   ▼               ▼                            ▼              ▼                 ▼                 ▼
QUESTION_*   FORBIDDEN/NOT_FOUND           RATE_LIMITED   NO_KEY/AI_KEY_*/   UNAVAILABLE        POLL_LIMIT/
                                                          UNAVAILABLE        (nicht gezählt)    UNAVAILABLE
                                                                                                   │
                         ┌─────────────────────────────────────────────────────────────────────────┘
                         ▼
                   Embedding ─► Suche ─► Schwelle? ──nein──► abgelehnt (threshold)
                                            │ja
                                            ▼
                                        Antwort ─► found & gültige Quelle? ──nein──► abgelehnt (model/no_valid_source)
                                                                   │ja
                                                                   ▼
                                                               beantwortet
```

**Key-Status-Wirkung** (wie 014): Ein erfolgreicher OpenAI-Aufruf setzt `unchecked` auf `valid`. Fehler wirken nach research.md 9. Nach einer Master-Key-Rotation wird lazy neu verschlüsselt, mit genau einem Schreibvorgang je Anfrage.

### Logzeile (FR-031)

```text
[help] result { outcome: "answered"|"refused"|<HelpError>, refusedBy?, questionLength, hits: [{id, similarity}],
                keyEffect?, openai?: {step, failure, status?, code?, type?, name?, ms, requestIds}, totalMs }
```

Nie enthalten: Frage, Antwort, Key, Chiffrat, IP, Abstimmungs-Token.

## 8. Fragenlisten (`tests/hilfe/test-it.json`, `tests/hilfe/golden-set.json`)

Schema: [contracts/question-set.schema.json](contracts/question-set.schema.json).

```json
{
  "name": "Test it",
  "questions": [
    { "id": "speicherdauer", "question": "Wie lange werden Abstimmungen gespeichert?",
      "expect": { "chunkId": "datenschutz-8-speicherdauer", "answerContains": ["6 Monate", "sechs Monate"] } },
    { "id": "schuhgroesse", "question": "Welche Schuhgröße hat der Betreiber?",
      "expect": { "refusal": true } }
  ]
}
```

| Regel | Test-it-Liste | Golden Set |
|---|---|---|
| Anzahl | genau 6 | genau 10 |
| erwartete Ablehnungen | genau 1 | ≥ 1 |
| beide Dokumente als `chunkId` | – | ja |
| `chunkId` existiert im aktuellen Chunk-Satz | ja (Unit-Test ohne Netz) | ja |
| `id` eindeutig | ja | ja |

**Bestanden** heißt:
- **Antwortfrage:** Ergebnis „beantwortet“, Quellen enthalten den Abschnitt `chunkId` (verglichen über Überschrift und Dokument), und der Text enthält mindestens einen Eintrag aus `answerContains` (ohne Groß-/Kleinschreibung).
- **Ablehnung:** Ergebnis „abgelehnt“ ohne Quellen.
- **Suche** (nur Golden Set, SC-003): `chunkId` steht unter den Top-4-Treffern.

## 9. Produkthandbuch-Gliederung

`content/hilfe/produkthandbuch.md`: eine `#`-Überschrift, danach diese `##`-Abschnitte (IDs `handbuch-<slug>`). In Klammern steht jeweils die Herkunft im README.

1. **Überblick** (README Kopf, ohne Technik): Abstimmen ohne Konto, Teilnahme-Link
2. **Abstimmung erstellen und teilen**: Titel, Optionen, optionales Ende, Teilnahme- und Admin-Link
3. **Organisator und Admin-Link** (Organisator und Limits): Admin-Link, gerätebezogen, nicht teilen
4. **Mitmachen: Vorschläge, Stimmen, Argumente** (Limits): 8 eigene Vorschläge, je 10 Contra/Pro je Vorschlag, Organisator unbegrenzt
5. **Abstimmung beenden**: Ende setzen, verschieben, entfernen, sofort beenden; nach dem Ende nur Lesen
6. **Ergebnis-Mail**: optionale Adresse, genau eine Mail nach dem Ende
7. **Automatisch aktualisieren**: alle 20 s, Eingaben bleiben
8. **KI-Zusammenfassung**: für alle, nur für den Klickenden sichtbar, höchstens 3 in 10 Minuten
9. **Eigener OpenAI-Schlüssel**: optional, nur Organisator, Kosten, 20 je Tag, Schlüssel nie wieder sichtbar
10. **Hilfe fragen**: diese Funktion, mit Grenzen (500 Zeichen, 20 je Tag, nur Organisator, Antworten aus Handbuch + Datenschutz)
11. **Eigene Überschrift und Logo**
12. **Hintergrundbild**
13. **Moderation: löschen, sperren, teilen**
14. **Wortfilter**: Sternchen, Grundliste + eigene Wörter
15. **Schutz vor Missbrauch** (aus Nutzersicht): Begrenzung von Aktionen je Zeit
16. **Datenschutz und Löschfristen** (kurz, Verweis): 6 Monate, Details in der Datenschutzerklärung

**Verboten** (Unit-Test `help-handbook.test.ts`):
- Muster für Umgebungsvariablen (`[A-Z][A-Z0-9]*_[A-Z0-9_]+`)
- Tabellen-, Funktions- und Dateinamen (`poll_`, `polls.`, `private.`, `public.`, `.ts`, `.tsx`, `.sql`, `/api/`)
- Zugänge, Cron und Schlüssel: `/betreiber`, `pg_cron`, `pg_net`, `x-app-db-key`, `supabase`, `vercel`, `n8n`, `sk-`
- Setup-Wörter: `npm `, `npx `, `.env`

Erlaubt sind Produktnamen, die Nutzer kennen müssen: „OpenAI“, „KI“.

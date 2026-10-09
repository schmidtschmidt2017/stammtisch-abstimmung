# Contract: Lokale Befehle `hilfe:index` und `hilfe:pruefen`

Beide laufen **nur lokal** beim Betreiber. Sie laufen nie in Vercel, nie in GitHub Actions und nie in `npm test`.

- Aufruf: `tsx` (devDependency) mit `--tsconfig ./tsconfig.json`, dadurch funktionieren die Pfade `@/…`.
- Umgebungsvariablen lädt `loadEnvConfig(process.cwd())` aus `@next/env`, Reihenfolge wie die App: `.env.local` usw.

```json
"hilfe:index": "tsx --tsconfig ./tsconfig.json scripts/hilfe-index.ts",
"hilfe:pruefen": "tsx --tsconfig ./tsconfig.json scripts/hilfe-pruefen.ts"
```

## Umgebungsvariablen

| Name | Inhalt | Wo | genutzt von |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | vorhanden | `.env.local` | beide |
| `APP_DB_KEY` | vorhanden (005) | `.env.local` | `hilfe:pruefen` (Lesen über RLS) |
| `HELP_INDEX_KEY` | **neu**, 64 Hex (`openssl rand -hex 32`) | **nur** `.env.local` | `hilfe:index` |
| `HELP_OPENAI_API_KEY` | **neu**, eigener OpenAI-Projekt-Key des Betreibers (mit Ausgabenlimit) | **nur** `.env.local`, **nie** in Vercel | beide |
| `OPENAI_MODEL` | optional, wie 014 | `.env.local` | `hilfe:pruefen` |

**FR-030:** Kein Modul unter `app/`, `lib/` oder `components/` liest `HELP_OPENAI_API_KEY` oder `HELP_INDEX_KEY`. Das prüft ein Unit-Test (Text-Suche). Nur `scripts/` darf das.

## `npm run hilfe:index [-- --dry-run]`

**Ablauf:**
1. Variablen prüfen. Bei `--dry-run` sind keine Geheimnisse nötig.
2. Warnung (kein Abbruch), wenn `git status --porcelain -- content/hilfe "app/(standard)/datenschutz" lib/legal.ts` Änderungen zeigt: „Achtung: uncommittete Änderungen an den Quellen – der Index ist auch der von Production.“
3. Chunks bauen:
   - Handbuch: Datei lesen, `parseMarkdownSections`
   - Datenschutz: `renderToStaticMarkup(<DatenschutzPage />)` und `htmlToSections`
   - danach `chunkDocument`
   - Abbruch, wenn ein Dokument 0 Chunks hat oder IDs doppelt sind
4. `--dry-run`: Tabelle aller Chunks ausgeben (ID, Dokument, Überschrift, Zeichen), Ende mit Exit 0. **Kein Netzwerk.**
5. `help_index_state()` lesen und vergleichen: neu / geändert (Hash anders) / unverändert / entfernt.
6. Neue und geänderte Chunks in **einem** Embeddings-Aufruf vektorisieren (`input: string[]`). Jeder Vektor muss 1536 Werte haben.
7. Erst wenn alle Embeddings da sind: `sync_help_chunks` in Paketen zu 10, danach `sync_help_chunks('[]', <alle IDs>)`.
8. Bericht ausgeben.

**Ausgabe (Beispiel):**

```text
Hilfe-Index · Modell text-embedding-3-small · 28 Abschnitte
  neu        handbuch-hilfe-fragen                     Produkthandbuch › Hilfe fragen
  geändert   datenschutz-6-benachrichtigung-an-...     Datenschutzerklärung › 6. Benachrichtigung …
  …
Ergebnis: 1 neu · 1 geändert · 0 entfernt · 26 unverändert · 2 Embeddings (≈ 600 Tokens)
```

**Exit-Codes:**

| Code | Bedeutung | Index verändert? |
|---|---|---|
| 0 | erfolgreich (auch: nichts zu tun) | ja bzw. nein |
| 1 | Konfiguration: Variable fehlt, Quelle leer oder doppelte ID | **nein** |
| 2 | OpenAI-Fehler (Status/Code, nie der Body) | **nein**, Embeddings kommen vor allen Schreibvorgängen |
| 3 | Datenbank-Fehler (`42501` = Schlüssel falsch, `22023` = Eingabe ungültig) | Pakete vor dem Fehler sind geschrieben. Ein erneuter Lauf repariert das. |

## `npm run hilfe:pruefen [-- --set test-it|golden] [--only <id>] [--repeat <n>]`

| Option | Standard | Wirkung |
|---|---|---|
| `--set` | `test-it` | lädt `tests/hilfe/test-it.json` oder `tests/hilfe/golden-set.json` |
| `--only` | – | nur die Frage mit dieser `id` |
| `--repeat` | `1` | jede Frage n-mal (1–20), z. B. `--only schuhgroesse --repeat 10` für SC-002 |

**Ablauf:**
- Die Fragenliste wird mit demselben Prüfer wie im Unit-Test validiert.
- Je Frage läuft `runHelpChain` mit dem Betreiber-Key, mit derselben Kette wie die App (FR-018). Die Suche über `match_help_chunks` läuft mit Anon-Key und `x-app-db-key`.
- Es gibt **keine** Zählung je Abstimmung, denn keine Abstimmung ist beteiligt.

**Ausgabe je Frage:**

```text
[speicherdauer] Wie lange werden Abstimmungen gespeichert?
  Treffer: datenschutz-8-speicherdauer 0.61 · handbuch-datenschutz-und-loeschfristen 0.55 · …
  Antwort: Abstimmungen werden 6 Monate nach ihrer Erstellung automatisch gelöscht …
  Quellen: Datenschutzerklärung · 8. Speicherdauer
  ✅ bestanden (Quelle ✓, enthält „6 Monate“ ✓)
```

**Zusammenfassung und Exit-Codes:**

| Liste | bestanden, wenn | Exit 0 / 1 |
|---|---|---|
| `test-it` | alle Fragen in allen Wiederholungen bestanden (SC-001, SC-002) | 0 bei bestanden, sonst 1 |
| `golden` | Suche 10/10 (erwartete Quelle unter Top 4) **und** Antworten ≥ 9/10 (SC-003) | 0 bei bestanden, sonst 1 |
| beide | Konfiguration fehlt, Liste ungültig | 2 |

Zusätzlich gibt der Befehl die kleinste Ähnlichkeit erwarteter Treffer und die größte Ähnlichkeit bei Ablehnungsfragen aus. Daraus wird `HELP_MIN_SIMILARITY` kalibriert (research.md 7).

## Nicht-Ziele

- Keine Ausgabe von Keys, Kopfeinträgen oder Roh-Antworten von OpenAI. Bei Fehlern nur Status, `code`, `type`, `x-request-id`.
- Kein Schreiben in Tabellen außer `help_chunks` über `sync_help_chunks`.

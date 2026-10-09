# Quickstart: Hilfe-Chat mit RAG (015) einrichten und prüfen

Prüf- und Ablaufanleitung. Details stehen in [contracts/](contracts/) und [data-model.md](data-model.md).

> **Wichtig:** Es gibt nur **ein** Supabase-Projekt. Lokale Befehle schreiben also in den Index, den auch Production nutzt.

## Voraussetzungen

- Feature 014 ist umgesetzt. Migration 0018 ist angewendet. Lokal ist `AI_KEY_ENCRYPTION_KEYS` gesetzt, für Production fehlt noch 014/T050.
- `npm install` ist gelaufen (neu: devDependency `tsx`).
- Für die Prüfungen gibt es ein eigenes OpenAI-Projekt mit Ausgabenlimit und Projekt-Key (Modelle: `text-embedding-3-small` und das Modell aus `OPENAI_MODEL`).

## Einrichtung (einmalig)

1. **Migration anwenden:** `supabase/migrations/0019_help_chunks.sql` im Supabase-SQL-Editor ausführen. Sie ist rein additiv und läuft auch mit dem alten Code. Danach die Prüfungen aus [contracts/database.md](contracts/database.md#prüfungen-nach-dem-anwenden-sql) ausführen.
2. **Index-Schlüssel erzeugen** (Terminal, nichts davon committen):

   ```bash
   node -e "const k=require('crypto').randomBytes(32).toString('hex');console.log('HELP_INDEX_KEY='+k);console.log('sha256='+require('crypto').createHash('sha256').update(k).digest('hex'))"
   ```

   - Die Zeile `HELP_INDEX_KEY=…` in `.env.local` eintragen.
   - Den `sha256`-Wert im SQL-Editor eintragen:

   ```sql
   insert into private.help_index_key (key_hash) values ('<sha256>')
   on conflict (id) do update set key_hash = excluded.key_hash, created_at = now();
   ```

3. **Betreiber-Key** in `.env.local`: `HELP_OPENAI_API_KEY=sk-…`. **Nie** in Vercel eintragen.

## Szenario 1: Unit-Tests ohne Netzwerk

```bash
npm test
```

**Erwartet:** alles grün, darunter die neuen Testdateien:
- `help-documents`, `help-chunking`, `help-prompt`, `help-chain`, `help-flow`, `help-messages`, `help-openai`
- `help-question-sets`, `help-handbook`, `help-privacy-source`, `help-env-usage`
- erweitert: `action-exports`, `client-bundle`, `rate-limit`, `openai-summary`

Abgedeckt ist FR-037.

## Szenario 2: Zerlegung ansehen (kostenlos, ohne Netzwerk)

```bash
npm run hilfe:index -- --dry-run
```

**Erwartet:**
- ~16 Handbuch- und 11 Datenschutz-Abschnitte, IDs wie `handbuch-abstimmung-beenden` und `datenschutz-8-speicherdauer`, kein Abschnitt über 3000 Zeichen.
- Nach FR-033 heißt der 6. Datenschutz-Abschnitt `datenschutz-6-benachrichtigung-an-den-betreiber-ki-zusammenfassung-und-hilfe` (76 Zeichen, unter der Grenze von 100).

## Szenario 3: Index aufbauen und unverändert erneut aufbauen (US3, SC-005)

```bash
npm run hilfe:index        # 1. Lauf
npm run hilfe:index        # 2. Lauf
```

**Erwartet:**
- 1. Lauf: alle Abschnitte „neu“, ein Embeddings-Aufruf, Exit 0.
- 2. Lauf: alle „unverändert“, **0 Embeddings**, Exit 0.

**Gegenprobe:**
- Eine Überschrift im Handbuch ändern: genau ein „neu“ und ein „entfernt“.
- Nur Text ändern: genau ein „geändert“.
- Danach die Änderung zurücknehmen und erneut aufbauen.

**Fehlerfall (US3-5):** `HELP_INDEX_KEY` in `.env.local` leeren. Der Lauf bricht mit Exit 1 und klarer Meldung ab, der Index ist unverändert (`select count(*), max(updated_at) from help_chunks` vorher und nachher gleich).

## Szenario 4: Nachweis „Test it“ (US4, SC-001, SC-002)

```bash
npm run hilfe:pruefen
npm run hilfe:pruefen -- --only schuhgroesse --repeat 10
```

**Erwartet:**
- 6/6 bestanden: 5 Antworten mit richtiger Quelle und erwartetem Inhalt, 1 Ablehnung ohne Quelle.
- 10/10 Ablehnungen bei der unbeantwortbaren Frage.

**Fürs Portfolio:** `npm run hilfe:pruefen > specs/015-rag-hilfe-chat/nachweis-test-it.txt` sichern.

**Kalibrierung:** Weicht die Ausgabe „kleinste Ähnlichkeit erwarteter Treffer“ bzw. „größte Ähnlichkeit bei Ablehnungsfragen“ vom Startwert 0,30 ab, `HELP_MIN_SIMILARITY` dazwischen setzen. Den Wert in [research.md](research.md) (Punkt 7) nachtragen.

## Szenario 5: Golden Set (US5, SC-003)

```bash
npm run hilfe:pruefen -- --set golden
```

**Erwartet:** Suche 10/10, Antworten ≥ 9/10, Exit 0.

**Gegenprobe:**
- `delete from help_chunks where id = 'datenschutz-8-speicherdauer';` ausführen, dann erneut prüfen: Mindestens ein Paar fällt durch, Exit 1.
- Danach `npm run hilfe:index`: Der Abschnitt ist „neu“, das Golden Set wieder grün.

## Szenario 6: In der App (lokal, Port 3102 wie in 014)

```bash
npm run build && npx next start -p 3102
```

| # | Schritt | Erwartet |
|---|---|---|
| 1 | Neue Abstimmung, Admin-Link öffnen, **ohne** Key | Kasten „Hilfe fragen“ zeigt „Hinterlege oben deinen OpenAI-Schlüssel …“, kein Feld |
| 2 | Key im Organisator-Bereich speichern (014) | Kasten zeigt Feld, Zähler „0/500“, Hinweis mit Datenschutz-Link |
| 3 | „Wie lange werden meine Abstimmungen gespeichert?“ | Antwort nennt 6 Monate. Quelle „Datenschutzerklärung · 8. Speicherdauer“, Link öffnet `/datenschutz`. Kennzeichnung „Von einer KI erstellt …“, unter 10 s (SC-004) |
| 4 | „Welche Schuhgröße hat der Betreiber?“ | fester Ablehnungstext, keine Quelle |
| 5 | Leeres Feld absenden bzw. 501 Zeichen einfügen | Hinweis, kein OpenAI-Aufruf (keine `[help] result`-Zeile mit `openai`) |
| 6 | Teilnahme-Link im privaten Fenster | kein Kasten (SC-007) |
| 7 | 6. Frage innerhalb von 10 Minuten | `RATE_LIMITED`-Meldung |
| 8 | Server-Log prüfen | je Frage genau eine Zeile `[help] result …` **ohne** Fragetext, Antwort und Key (SC-006) |

- **Tagesgrenze** lokal prüfen: den Zähler im SQL-Editor auf 20 Einträge bringen, dann `POLL_LIMIT`-Meldung, ohne OpenAI-Aufruf. Den Override wie in 014 **nicht** für Production.
- **Key-Fehler** (optional): Key bei OpenAI widerrufen und fragen. Ergebnis: „Dein OpenAI-Schlüssel wurde abgelehnt …“, und der Status im Key-Bereich ist „abgelehnt“.

## Auslieferung (Reihenfolge)

1. 014 vollständig ausliefern, mindestens T050 (Master-Key in Vercel), sonst können Organisatoren in Production keinen Key hinterlegen.
2. Migration 0019 anwenden und `HELP_INDEX_KEY` einrichten (siehe oben).
3. Commit und Push von 015; GitHub Actions grün (Lint, Unit-Tests, Build); Vercel-Deploy READY.
4. **Nach** dem Deploy `npm run hilfe:index` von einem sauberen `main` aus (keine Warnung zu uncommitteten Quellen). Dann `npm run hilfe:pruefen` und `--set golden`.
5. Online-Check auf `vegans.vercel.app`: Organisator mit Key fragt, Teilnehmer sieht nichts.

## Nach jeder Änderung an Handbuch oder Datenschutzerklärung

Deploy, dann `npm run hilfe:index`, dann `npm run hilfe:pruefen -- --set golden`. Das steht auch im README.

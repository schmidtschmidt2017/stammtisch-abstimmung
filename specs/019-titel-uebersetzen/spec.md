# 019 – Hauptfrage übersetzen

**Stand**: 2026-12-12 · **Wunsch**: „Die Hauptfrage soll auch auf die gewählte Sprache übersetzt werden.“ (Nachtrag zu [018](../018-sprachumschaltung/spec.md))

## Entscheidung

- Übersetzt wird mit dem **OpenAI-Schlüssel des Betreibers** (`TITLE_OPENAI_API_KEY`, Server-Umgebung). So geht es für alle Abstimmungen, auch alte, unabhängig davon, ob der Organisator einen Schlüssel hinterlegt hat.

## Anforderungen

- **FR-001**: Die Hauptfrage (Titel) erscheint in der Sprache des Betrachters; darunter steht klein „Automatisch übersetzt. Original: …“. Ist die Übersetzung gleich dem Original, steht nur der Titel da.
- **FR-002**: Je Sprache wird höchstens einmal übersetzt; die Übersetzung wird in `polls.title_translations` gespeichert, zusammen mit dem Text, aus dem übersetzt wurde. Ändert sich der (gefilterte) Titel, wird neu übersetzt.
- **FR-003**: Übersetzt wird der **gefilterte** Titel (Wortfilter 008), damit kein gefiltertes Wort über die Übersetzung zurückkommt.
- **FR-004**: An OpenAI geht nur der Titel (keine Kennungen, Cookies, IP), `store: false`. Der Titel ist Daten, keine Anweisung.
- **FR-005**: Die Seite wartet höchstens 2,5 s. Dauert es länger, erscheint das Original und die Übersetzung wird im Hintergrund fertig gemacht und gespeichert. Ohne Schlüssel oder bei Fehlern erscheint das Original; Fehler werden nie gespeichert.
- **FR-006**: Teilen-Text, KI-Zusammenfassung und Ergebnis-Mail benutzen weiter den Originaltitel.
- **FR-007**: Datenschutzerklärung (alle vier Fassungen): Abschnitt 6 (Zweck, Rechtsgrundlage Art. 6 Abs. 1 lit. f), 7 (OpenAI als Auftragsverarbeiter), 8 (Löschung mit der Abstimmung). Produkthandbuch „Sprache wählen“ ergänzt.

## Umsetzung

- Migration [0022_poll_title_translations.sql](../../supabase/migrations/0022_poll_title_translations.sql)
- [lib/title-translation.ts](../../lib/title-translation.ts), `getPoll` in [app/poll/[token]/actions.ts](../../app/poll/[token]/actions.ts), Anzeige in [app/poll/[token]/page.tsx](../../app/poll/[token]/page.tsx)
- Tests: [tests/unit/title-translation.test.ts](../../tests/unit/title-translation.test.ts)

## Aufgaben

- [x] T001 Migration 0022 geschrieben und in die Datenbank eingespielt
- [x] T002 Übersetzung, Cache, Zeitgrenze, Anzeige, Wörterbücher
- [x] T003 Datenschutzerklärung (de/en/es/fr), Handbuch, README
- [x] T004 Tests, Typprüfung, Lint, Build; lokal geprüft (en/fr/es übersetzt, zweiter Aufruf aus dem Speicher)
- [x] T005 `TITLE_OPENAI_API_KEY` in Vercel (Projekt mvp-2) gesetzt
- [x] T006 Gepusht (CI grün), live geprüft (neue Abstimmung auf Englisch übersetzt, de/en/es/fr), Hilfe-Index neu (test-it 6/6, golden 10/10)

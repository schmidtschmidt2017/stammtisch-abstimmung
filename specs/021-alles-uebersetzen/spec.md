# 021 – Alle Texte übersetzen, Argumente sichtbarer

**Stand**: 2026-12-12 · **Wunsch**: „Die Texte, die ein User einträgt, egal wo, sollen auch mit übersetzt werden. Und es soll viel besser darauf hingewiesen werden, dass man Contra- und Pro-Argumente abgeben kann.“ (Erweiterung von [019](../019-titel-uebersetzen/spec.md); Feldtest 18.10.: niemand hat die Argumente gefunden)

## Anforderungen – Übersetzen

- **FR-001**: Übersetzt werden alle eingetragenen Texte: Hauptfrage, eigene Überschrift (Kopfzeile und Browser-Tab), Vorschläge, Argumente. **Nicht** übersetzt werden Namen (Organisator, Teilnehmer, Gestimmt-Liste).
- **FR-002**: Je Text und Sprache höchstens einmal übersetzt; gespeichert in `text_translations` (Schlüssel: SHA-256 des gefilterten Texts). Ändert sich Text oder Wortfilter, wird neu übersetzt.
- **FR-003**: Fehlende Texte einer Seite gehen gesammelt an OpenAI (bis 30 je Anfrage), Betreiber-Key `TITLE_OPENAI_API_KEY`, `store: false`. Texte sind Daten, keine Anweisungen.
- **FR-004**: Die Seite wartet höchstens 2,5 s; der Rest wird im Hintergrund fertig gemacht und spätestens bei der nächsten automatischen Aktualisierung gezeigt. Fehler werden nie gespeichert, dann bleibt das Original.
- **FR-005**: Unter der Hauptfrage steht das Original; bei Vorschlägen und Argumenten lässt es sich mit „Automatisch übersetzt · Original anzeigen“ aufklappen (außerhalb des Stimm-Labels). Gleiche Übersetzung wie Original → kein Hinweis.
- **FR-006**: Teilen-Text, KI-Zusammenfassung und Ergebnis-Mail benutzen weiter die Originale.
- **FR-007**: Datenschutzerklärung (de/en/es/fr) auf „Übersetzung von Texten“ erweitert; Handbuch ergänzt.
- **FR-008**: Löst `polls.title_translations` (0022) ab. Die Spalte wird nicht mehr gelesen und kann in einer späteren Migration entfallen.

## Anforderungen – Argumente sichtbarer

- **FR-010**: Über der Liste ein umrandeter Hinweis: Bei jedem Vorschlag kann man Pro- und Contra-Argumente schreiben und anderen zustimmen (nicht nach dem Ende).
- **FR-011**: Unter jedem Vorschlag direkt sichtbar „+ Pro-Argument“ und „− Contra-Argument“. Ein Tipp öffnet den Bereich, wählt die Seite und setzt den Cursor ins Feld. Ohne Argumente steht daneben „Noch keine Argumente – schreib das erste!“. Seiten mit erreichtem Limit sind gesperrt.
- **FR-012**: Nebenbei: „von …“/„(du)“ bei Vorschlägen kommen jetzt aus dem Wörterbuch (waren fest deutsch).

## Umsetzung

- Migration [0023_text_translations.sql](../../supabase/migrations/0023_text_translations.sql)
- [lib/text-translation.ts](../../lib/text-translation.ts), [lib/translation-view.ts](../../lib/translation-view.ts), [components/original-note.tsx](../../components/original-note.tsx)
- `getPoll` in [app/poll/[token]/actions.ts](../../app/poll/[token]/actions.ts), [lib/poll-branding.ts](../../lib/poll-branding.ts), [components/option-list.tsx](../../components/option-list.tsx), [components/argument-panel.tsx](../../components/argument-panel.tsx)
- Tests: [tests/unit/text-translation.test.ts](../../tests/unit/text-translation.test.ts) (ersetzt `title-translation.test.ts`)

## Aufgaben

- [x] T001 Migration 0023 geschrieben und eingespielt (RLS an, 2 Policies)
- [x] T002 Sammel-Übersetzung, Speicher, Zeitgrenze; Titel, Überschrift, Vorschläge, Argumente
- [x] T003 Hinweis und Schreib-Knöpfe für Argumente; Wörterbücher de/en/es/fr
- [x] T004 Datenschutzerklärung, Handbuch, README
- [x] T005 Tests, Typprüfung, Lint, Build; Browser 360/800 px (en/fr/de) mit Test-Abstimmung, danach samt Übersetzungen gelöscht
- [x] T006 Gepusht (CI grün), live geprüft (Übersetzungen auf Englisch, Hinweis und Schreib-Knöpfe bei offener Abstimmung), Hilfe-Index neu (test-it 6/6, golden 10/10)

# 020 – Organisator-Bereich in Schritten

**Stand**: 2026-12-12 · **Wunsch**: „Nach dem Erstellen einer Abstimmung ist die Administrator-Seite sehr unübersichtlich. Sortiere es in Schritte, wie das erste Menü des Administrators auch schon ist. Also mit der Übersicht, auf welcher Seite man gerade ist. Und man kann hin und her navigieren.“ (Vorbild: [017](../017-erstellen-in-schritten/spec.md))

## Anforderungen

- **FR-001**: Der Organisator-Bereich auf der Abstimmungsseite ist in fünf Schritte geteilt:
  1. **Teilen**: Teilnahme-Link, Admin-Link, Zwischenstand/Ergebnis teilen
  2. **Ablauf**: offen/geheim, Ende, Ergebnis-Mail
  3. **Aussehen**: Überschrift, Logo, Hintergrundbild
  4. **Moderation**: eigene Filterwörter (mit geltender Liste), Gesperrte
  5. **KI & Hilfe**: eigener OpenAI-Schlüssel, Hilfe fragen
- **FR-002**: Oben eine Schrittanzeige wie beim Erstellen (nummerierte Kreise, auf dem Handy nur Nummern, „Schritt x von 5“, Balken). Jeder Schritt ist direkt anwählbar – es gibt keine Pflichtreihenfolge, darum auch keine Haken.
- **FR-003**: Unten „Zurück“ und „Weiter: <nächster Schritt>“.
- **FR-004**: Beim Wechsel bekommt die Überschrift des Schritts den Fokus; alle Schritte bleiben im DOM (halb Eingetipptes geht beim Wechsel nicht verloren).
- **FR-005**: Der offene Schritt bleibt nach Speichern, automatischem Neuladen und Neuladen der Seite erhalten (sessionStorage je Abstimmung).
- **FR-006**: Der Teilnahme-Link steht für den Organisator nur noch in Schritt 1, nicht zusätzlich darüber.
- **FR-007**: Alle vier Sprachen; Überschriften-Hierarchie h2 (Organisator) → h3 (Schritt) → h4 (Einstellung).

## Umsetzung

- [lib/organizer-steps.ts](../../lib/organizer-steps.ts), [components/organizer-steps.tsx](../../components/organizer-steps.tsx), [components/organizer-box.tsx](../../components/organizer-box.tsx)
- Tests: [tests/unit/organizer-steps.test.ts](../../tests/unit/organizer-steps.test.ts)

## Aufgaben

- [x] T001 Schritte, Navigation, Merken des Schritts
- [x] T002 Inhalte verteilt, Überschriften h4, Wörterbücher de/en/es/fr, Handbuch
- [x] T003 Tests, Typprüfung, Lint, Build; Browser 360/800 px mit Test-Abstimmung (danach gelöscht)
- [x] T004 Gepusht (CI grün), live mit Test-Abstimmung geprüft (danach gelöscht), Hilfe-Index neu (test-it 6/6, golden 10/10)
- [x] T005 Nachtrag: Personen im Standard-Hintergrundbild verpixelt (public/images/hintergrund.jpg)

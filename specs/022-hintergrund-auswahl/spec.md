# 022 – Hintergrund wählen: kein Bild, 4 Motive oder eigenes Bild

## Wunsch

Statt des festen Hintergrundbilds mit dem veganen Essen soll der Organisator den Hintergrund optional wählen: eines von 4 vordefinierten Motiven oder ein eigenes hochgeladenes Bild. Ohne Wahl gibt es kein Hintergrundbild.

## Anforderungen

- **FR-001** Ohne Wahl zeigt jede Seite nur die Grundfarbe (`--color-frost`). Das alte Standardbild `public/images/hintergrund.jpg` ist entfernt, auch auf der Startseite.
- **FR-002** Im Organisator-Bereich (Schritt 3, Aussehen) stehen als Kacheln mit Vorschau zur Wahl: „Kein Bild“, Abendrot, Nebelwald, Lichterabend und Pastellwellen. Die gewählte Kachel ist markiert (Häkchen, `aria-pressed`).
- **FR-003** Ein Tipp auf eine Kachel speichert sofort (nur der Organisator, mit Schreib-Limit) und gilt für alle Teilnehmer.
- **FR-004** Ein eigenes Bild lässt sich wie bisher hochladen (011). Eigenes Bild und Motiv schließen sich aus: Hochladen setzt das Motiv zurück, ein Motiv oder „Kein Bild“ löscht das eigene Bild. Gibt es beides doch, hat das eigene Bild Vorrang.
- **FR-005** Die Motive sind berechnet (`make_backgrounds.py` in diesem Ordner), zeigen keine Personen und brauchen keine fremden Rechte. Jedes ist ein JPG mit 1920×1200 Pixeln und unter 400 KB.
- **FR-006** Alle Texte gibt es in Deutsch, Englisch, Spanisch und Französisch.

## Umsetzung

- Migration `supabase/migrations/0024_poll_background_preset.sql`: `polls.background_preset` (null oder einer der 4 Namen).
- `lib/background-presets.ts`: Liste, Prüfung, `backgroundUrl()` und `backgroundChoice()`.
- `setBackgroundPresetAction` in `app/poll/[token]/actions.ts`. Der Upload-POST in `lib/poll-image-route.ts` setzt das Motiv auf null.
- `components/background-picker.tsx` enthält die Kacheln und darunter `ImageUpload` (`bare`).
- Test: `tests/unit/background-presets.test.ts`.

## Aufgaben

- [x] T001 Motive erzeugen (`public/images/hintergruende/`)
- [x] T002 Migration 0024 eingespielt
- [x] T003 Auswahl im Organisator-Bereich, Standardbild entfernt
- [x] T004 Texte (4 Sprachen), Handbuch, README, DESIGN.md
- [x] T005 Test, Typprüfung, Lint, Build
- [x] T006 Gepusht (CI grün), live geprüft (neue Motive erreichbar, altes Bild 404, Motiv auf der Seite, Kacheln im Organisator-Bereich), Hilfe-Index neu (6/6, 10/10); Version v3.0

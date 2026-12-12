# 023 – Neutrales Logo

## Wunsch

Das Standard-Logo zeigte noch das Logo einer echten Gruppe. Es soll ein eigenes, neutrales Logo zum Thema werden.

## Anforderungen

- **FR-001** Das neue Logo zeigt einen runden Tisch von oben mit sechs Plätzen und einem Haken in der Mitte („abgestimmt“). Einer der Plätze ist warm hervorgehoben („deine Stimme“). Es enthält keine Schrift und keine Marke, die Farben passen zur Kopfzeile.
- **FR-002** Das Logo steht oben rechts (`public/images/logo.png`, 512×512) und dient zugleich als Tab-Symbol (`app/icon.png`, 256×256). Die alten Dateien `logo.jpg` und `icon.jpg` sind entfernt.
- **FR-003** Der Alt-Text beschreibt das Bild in allen 4 Sprachen und nennt keine echte Gruppe.
- **FR-004** Ein eigenes Logo pro Abstimmung (012) funktioniert weiter wie bisher.

## Umsetzung

- `make_logo.py` in diesem Ordner berechnet beide Dateien.
- Test: `tests/unit/neutral-logo.test.ts`.

## Aufgaben

- [x] T001 Logo und Tab-Symbol erzeugen und einbauen
- [x] T002 Alt-Texte (4 Sprachen), DESIGN.md
- [x] T003 Test, Typprüfung, Lint, Build, Browsertest (360/800 px)
- [x] T004 Gepusht (CI grün), live geprüft (logo.png da, logo.jpg 404, neuer Alt-Text, neues Tab-Symbol); Version v3.1

# Feature Specification: Automatisch aktualisieren

**Feature Branch**: `010-auto-aktualisieren`

**Created**: 2026-09-29

**Status**: Draft

**Input**: User description: "Mache automatisch aktualisieren als nächstes."

## Geltungsbereich

Die Abstimmungsseite zeigt neue Stimmen, Vorschläge, Argumente, Zustimmungen, Löschungen, Sperren und Änderungen am Ende anderer Teilnehmer ohne manuelles Neuladen. Bisher (001) aktualisierte sich die Anzeige nur beim Laden.

**Gesetzte Standards**: alle 20 Sekunden; nur solange die Seite sichtbar ist (kein Abruf im Hintergrund-Tab); beim Zurückkehren in den Tab sofort; kein Echtzeit-Kanal (WebSockets) nötig.

## User Scenarios & Testing *(mandatory)*

### US1 – Neues ohne Neuladen (P1)

1. **Given** zwei Teilnehmer haben die Seite offen, **When** der eine einen Vorschlag ergänzt oder abstimmt, **Then** sieht der andere die Änderung spätestens nach 20 Sekunden ohne Neuladen
2. **Given** ein Teilnehmer tippt gerade ein Argument oder einen Vorschlag, hat Argumente aufgeklappt oder Häkchen noch nicht gespeichert, **When** die Seite sich aktualisiert, **Then** bleiben Text, Aufklapp-Zustand und ungespeicherte Häkchen erhalten
3. **Given** die Seite liegt in einem Hintergrund-Tab, **When** Zeit vergeht, **Then** wird nichts abgerufen; beim Zurückwechseln sofort aktualisiert
4. **Given** die Seite, **When** sie angezeigt wird, **Then** steht beim Ranking der Hinweis "aktualisiert sich automatisch"

## Requirements *(mandatory)*

- **FR-001**: Die Abstimmungsseite MUSS ihren Stand alle 20 Sekunden neu vom Server holen, solange sie sichtbar ist
- **FR-002**: Beim Sichtbarwerden der Seite MUSS sofort aktualisiert werden
- **FR-003**: Eingaben, Aufklapp-Zustände und ungespeicherte Auswahl DÜRFEN dabei nicht verloren gehen; Argumente springen nicht um (002/FR-023)
- **FR-004**: Hinweis "aktualisiert sich automatisch" beim Ranking

## Success Criteria *(mandatory)*

- **SC-001**: Änderungen anderer erscheinen spätestens 25 Sekunden später
- **SC-002**: Kein Eingabeverlust in 100 % der Aktualisierungen

## Assumptions

- Die Last ist unkritisch: je sichtbarer Seite ein Abruf pro 20 Sekunden; die Bremse (005) zählt nur Einträge, keine Seitenaufrufe.

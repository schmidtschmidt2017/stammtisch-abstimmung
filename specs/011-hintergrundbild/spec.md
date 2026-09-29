# Feature Specification: Eigenes Hintergrundbild

**Feature Branch**: `011-hintergrundbild`

**Created**: 2026-09-29

**Status**: Draft

**Input**: User description: "Der Organisator soll die Möglichkeit haben, ein eigenes Hintergrundbild hochzuladen, das dann gleich bei ihm erscheint."

## Mit dem Nutzer abgestimmt

- Das Bild gilt für **alle Teilnehmer dieser Abstimmung** und ersetzt dort den Standard-Hintergrund.

## Gesetzte Standards

1. Nur der Organisator kann ein Bild hochladen, ersetzen oder entfernen (dann wieder Standard-Hintergrund).
2. Erlaubt: JPG, PNG, WebP (auch Handy-Fotos). Das Bild wird vor dem Hochladen im Browser verkleinert (längste Seite höchstens 1920 px) und als JPG gespeichert, höchstens 1 MB.
3. Der Organisator sieht das Bild sofort nach dem Hochladen; die anderen beim nächsten Laden bzw. automatischen Aktualisieren (010).
4. Inhalte bleiben auf der weißen Karte lesbar; das Bild liegt nur dahinter.
5. Das Bild wird mit der Abstimmung gelöscht (003); die Datenschutzerklärung nennt es.
6. Für den Inhalt des Bildes ist der Organisator verantwortlich (Hinweis beim Hochladen).

## User Scenarios & Testing *(mandatory)*

1. **Given** der Organisator-Bereich, **When** der Organisator ein Foto auswählt, **Then** wird es hochgeladen und erscheint sofort als Hintergrund seiner Abstimmung
2. **Given** ein Hintergrundbild, **When** ein Teilnehmer die Abstimmung öffnet, **Then** sieht er dieses Bild statt des Standard-Hintergrunds; andere Abstimmungen bleiben beim Standard
3. **Given** ein Hintergrundbild, **When** der Organisator "Bild entfernen" wählt, **Then** ist wieder der Standard-Hintergrund zu sehen
4. **Given** eine Datei, die kein Bild ist oder zu groß bleibt, **When** hochgeladen wird, **Then** Meldung, nichts gespeichert
5. **Given** ein Mitglied, **When** es ein Bild hochladen will, **Then** gibt es keine Steuerung und der Server lehnt ab

## Requirements *(mandatory)*

- **FR-001**: Nur der Organisator DARF ein Hintergrundbild hochladen, ersetzen und entfernen (serverseitig geprüft)
- **FR-002**: Der Server MUSS nur echte JPG/PNG/WebP-Dateien bis 1 MB annehmen (Dateikopf geprüft)
- **FR-003**: Das Bild MUSS allen Besuchern dieser Abstimmung als Hintergrund angezeigt werden, nur dieser Abstimmung
- **FR-004**: Nach Hochladen oder Entfernen MUSS der Organisator die Änderung sofort sehen
- **FR-005**: Das Bild MUSS mit der Abstimmung gelöscht werden; Datenschutzerklärung ergänzen

## Success Criteria *(mandatory)*

- **SC-001**: Ein typisches Handy-Foto (4–8 MB) lässt sich ohne Fehlermeldung hochladen
- **SC-002**: Mitglieder können kein Bild ändern

## Assumptions

- Speicherung in der Datenbank (Tabelle `poll_backgrounds`, Base64), Auslieferung über `/poll/{token}/hintergrund` mit Versions-Parameter fürs Caching.

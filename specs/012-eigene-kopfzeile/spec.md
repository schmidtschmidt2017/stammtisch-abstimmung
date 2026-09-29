# Feature Specification: Eigene Kopfzeile (Überschrift, Tab-Titel, Logo)

**Feature Branch**: `012-eigene-kopfzeile`

**Created**: 2026-09-29

**Status**: Draft

**Input**: User description: "Der Grünfarbton, um seine eigenen Vorschläge zu erkennen, soll dunkler werden. Das Logo soll wie das Hintergrundbild auch zum Auswechseln hochgeladen werden können. Der Titel im Browser-Tab sowie die Überschrift ‚Stammtisch Abstimmung' sollen nur Default sein und als Organisator am Anfang festgelegt werden können. Außerdem soll die Überschrift in der Mitte stehen."

## Mit dem Nutzer abgestimmt

- Überschrift und Tab-Titel werden beim Erstellen festgelegt und können **später im Organisator-Bereich geändert** werden.
- Kopfzeile: **Überschrift in der Mitte, Logo rechts**.

## Gesetzte Standards

1. Ein Feld für beides: Die Überschrift ist zugleich der Titel im Browser-Tab dieser Abstimmung. Leer = „Stammtisch-Abstimmung“, höchstens 60 Zeichen.
2. Das Logo gilt wie das Hintergrundbild (011) nur für diese Abstimmung und für alle Teilnehmer; ohne eigenes Logo das Standard-Logo. Es wird im Browser auf höchstens 512 px verkleinert und als PNG gespeichert (Transparenz bleibt), höchstens 1 MB.
3. Alle anderen Seiten (Start, Impressum, Datenschutz, Betreiber) behalten die Standard-Kopfzeile.
4. Die Überschrift läuft durch den Wortfilter (008), wie alle Texte.
5. Eigene Beiträge (009) bekommen einen dunkleren Grünton; grauer Text darauf bleibt gut lesbar (Kontrast ≥ 4,5:1).

## User Scenarios & Testing *(mandatory)*

1. **Given** das Erstell-Formular, **When** der Organisator eine Überschrift einträgt, **Then** steht sie in der Kopfzeile und im Browser-Tab der Abstimmung
2. **Given** eine Abstimmung, **When** der Organisator die Überschrift ändert oder „Standard wiederherstellen“ wählt, **Then** sieht er die Änderung sofort, die anderen beim nächsten Laden/Aktualisieren
3. **Given** der Organisator-Bereich, **When** der Organisator ein Logo hochlädt oder entfernt, **Then** erscheint es sofort oben rechts bzw. das Standard-Logo ist zurück
4. **Given** ein Mitglied, **When** es Überschrift oder Logo ändern will, **Then** gibt es keine Steuerung und der Server lehnt ab
5. **Given** ein schmaler Bildschirm und eine lange Überschrift, **Then** bleibt sie mittig, bricht um und nichts läuft über

## Requirements *(mandatory)*

- **FR-001**: Beim Erstellen KANN eine Überschrift (≤ 60 Zeichen) angegeben werden; leer = Standard
- **FR-002**: Der Browser-Tab einer Abstimmung MUSS ihre Überschrift zeigen
- **FR-003**: Nur der Organisator DARF Überschrift und Logo ändern bzw. zurücksetzen (serverseitig geprüft)
- **FR-004**: Die Überschrift MUSS in der Kopfzeile mittig stehen, das Logo rechts
- **FR-005**: Das Logo MUSS allen Besuchern dieser Abstimmung angezeigt und mit der Abstimmung gelöscht werden; Datenschutzerklärung ergänzen
- **FR-006**: Der Hintergrund eigener Beiträge MUSS dunkler werden, Text darauf mindestens 4,5:1

## Success Criteria *(mandatory)*

- **SC-001**: Eine Abstimmung ohne eigene Werte sieht aus wie bisher (nur Titel mittig)
- **SC-002**: Mitglieder können Überschrift und Logo nicht ändern

## Assumptions

- `polls.site_title` (null = Standard), Tabelle `poll_logos` wie `poll_backgrounds`, Auslieferung über `/poll/{token}/logo?v=…`. Die Kopfzeile kommt aus `app/(standard)/layout.tsx` bzw. `app/poll/[token]/layout.tsx`.

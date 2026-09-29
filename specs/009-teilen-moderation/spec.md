# Feature Specification: Ergebnis teilen, Zusammenfassung, Moderation, eigene Beiträge

**Feature Branch**: `009-teilen-moderation`

**Created**: 2026-09-29

**Status**: Draft

**Input**: User description: "E3 (Ergebnis als Text teilen). Ein Text zur Zusammenfassung über die Abstimmung nach Ende der Abstimmung, unter 'Die Abstimmung wurde beendet' anzeigen. Es soll nicht Gewinner heißen, sondern alle aufgelistet mit Stimmen. Der Organisator soll Einträge jeglicher Art löschen können. Und Teilnehmer der Abstimmung weiter blockieren können. Eigene Beiträge von Teilnehmern sollen durch ein leichtes Anheben der Hintergrundfarbe kenntlich werden."

## Mit dem Nutzer abgestimmte Entscheidungen

1. **Zusammenfassung** nach dem Ende für **alle** sichtbar, direkt unter dem Hinweis "Diese Abstimmung ist beendet": alle Vorschläge mit Stimmen, **ohne "Gewinner"**.
2. **Teilen** (Text kopieren, per WhatsApp) **nur für den Organisator** – nach dem Ende als Ergebnis, vorher als Zwischenstand.
3. **Blockieren**: bisherige Beiträge der Person **bleiben sichtbar**; die Person kann **weiter lesen, aber nichts mehr eintragen** und sieht einen Hinweis.
4. Der Organisator kann **jeden Vorschlag und jedes Argument löschen**.
5. **Eigene Beiträge** leicht farbig hervorgehoben.

## Gesetzte Standards

1. Gleichstand bekommt denselben Platz ("1., 1., 3."); Wortfilter (008) gilt auch im geteilten Text.
2. Einen Vorschlag löschen entfernt auch seine Stimmen und Argumente (mit Sicherheitsabfrage).
3. Der Organisator darf auch nach dem Ende löschen (Spam aus dem Ergebnis entfernen) und blockieren.
4. Blockiert wird die Browser-Identität des Verfassers eines Beitrags; wer Cookies löscht, ist wieder frei (bekannte Grenze ohne Login, 001 Risiko 1). Der Organisator kann sich nicht selbst blockieren und gibt Gesperrte über eine Liste wieder frei.
5. Eigene Beiträge: leicht angehobener Hintergrund **und** Zusatz "(du)" beim Namen, damit es nicht nur an der Farbe hängt.
6. Startvorschläge und Beiträge vor 004 haben keine bekannte Browser-Identität – dort gibt es kein "Blockieren", nur "Löschen".

## User Scenarios & Testing *(mandatory)*

### US1 – Zusammenfassung nach dem Ende (P1)

1. **Given** die Abstimmung ist beendet, **When** jemand die Seite öffnet, **Then** steht unter dem Hinweis "Ergebnis" mit allen Vorschlägen in Rangfolge und Stimmenzahl ("1. Italiener – 5 Stimmen"), bei Gleichstand mit gleichem Platz
2. **Given** die Abstimmung läuft noch, **When** jemand die Seite öffnet, **Then** gibt es keine Zusammenfassung

### US2 – Teilen für den Organisator (P1)

1. **Given** der Organisator, **When** er "Text kopieren" wählt, **Then** liegt ein Text mit Titel, Stand (Ergebnis bzw. Zwischenstand mit Uhrzeit), allen Vorschlägen mit Stimmen und dem Link in der Zwischenablage
2. **Given** der Organisator am Handy, **When** er "Per WhatsApp teilen" wählt, **Then** öffnet sich WhatsApp mit diesem Text
3. **Given** ein Mitglied, **When** es die Seite ansieht, **Then** gibt es keine Teilen-Knöpfe

### US3 – Organisator löscht Beiträge (P1)

1. **Given** der Organisator, **When** er bei einem Vorschlag "Vorschlag löschen" bestätigt, **Then** verschwindet der Vorschlag samt Stimmen und Argumenten für alle
2. **Given** der Organisator, **When** er bei einem fremden Argument "Löschen" bestätigt, **Then** verschwindet es
3. **Given** ein Mitglied, **When** es einen fremden Beitrag löschen will, **Then** gibt es keinen Knopf und der Server lehnt ab

### US4 – Organisator blockiert Teilnehmer (P1)

1. **Given** ein Beitrag eines Mitglieds, **When** der Organisator "Verfasser blockieren" bestätigt, **Then** kann dieses Mitglied nichts mehr eintragen (Vorschlag, Stimmen, Argument, Zustimmung, Löschen eigener Argumente) und sieht "Du wurdest vom Organisator für diese Abstimmung gesperrt."; seine Beiträge bleiben
2. **Given** eine gesperrte Person, **When** sie trotzdem absendet (alter Tab), **Then** lehnt der Server mit derselben Meldung ab
3. **Given** der Organisator, **When** er in "Gesperrte Teilnehmer" auf "Freigeben" tippt, **Then** kann die Person wieder mitmachen
4. **Given** ein eigener Beitrag des Organisators oder ein Startvorschlag, **When** der Organisator die Seite ansieht, **Then** gibt es dort kein "Blockieren"

### US5 – Eigene Beiträge erkennbar (P2)

1. **Given** ein Teilnehmer hat einen Vorschlag oder ein Argument geschrieben, **When** er die Seite ansieht, **Then** haben seine Beiträge einen leicht anderen Hintergrund und "(du)" beim Namen; bei anderen nicht

## Requirements *(mandatory)*

- **FR-001**: Nach dem Ende MUSS die Seite allen eine Zusammenfassung aller Vorschläge in Rangfolge mit Stimmenzahl zeigen (kein "Gewinner")
- **FR-002**: Der Organisator MUSS den Text (Ergebnis bzw. Zwischenstand) kopieren und per WhatsApp teilen können; nur er sieht die Knöpfe
- **FR-003**: Der Organisator MUSS jeden Vorschlag und jedes Argument löschen können; der Server prüft die Rolle
- **FR-004**: Der Organisator MUSS die Verfasser von Beiträgen blockieren und wieder freigeben können; Browser-Kennungen verlassen dabei nie den Server
- **FR-005**: Gesperrte DÜRFEN nichts mehr eintragen (serverseitig), sehen aber alles und einen Hinweis
- **FR-006**: Eigene Vorschläge und Argumente MÜSSEN leicht hervorgehoben und mit "(du)" gekennzeichnet sein
- **FR-007**: Wortfilter gilt in Zusammenfassung und geteiltem Text

## Success Criteria *(mandatory)*

- **SC-001**: 100 % der Eintragungsversuche Gesperrter werden abgelehnt
- **SC-002**: Mitglieder sehen nie Teilen-, Lösch- (fremd) oder Blockier-Knöpfe
- **SC-003**: Der geteilte Text enthält alle Vorschläge mit korrekter Stimmenzahl

## Assumptions

- WhatsApp-Teilen über `https://wa.me/?text=…` (öffnet App oder WhatsApp Web).

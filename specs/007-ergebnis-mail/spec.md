# Feature Specification: Ergebnis-Mail an den Organisator

**Feature Branch**: `007-ergebnis-mail`

**Created**: 2026-09-28

**Status**: Draft

**Input**: User description: "Im Organisations-Bereich soll eine E-Mail-Adresse eingetragen werden können, optional. Am Ende soll eine E-Mail mit dem Ergebnis der Abstimmung an den Organisator der Abstimmung geschickt werden." Dazu zwei Layout-Korrekturen: "Der Hinweis zum Zuklappen überschneidet das Contra" und "Die Jetzt-Uhrzeit soll vor/über der Enduhrzeit stehen."

## Geltungsbereich

Erweitert 004 (Organisator) und 006 (Ende). Regeln aus 001–006 gelten weiter.

**Mit dem Nutzer abgestimmte Entscheidungen**:

1. Die E-Mail-Adresse ist **optional** und wird **im Organisator-Bereich** eingetragen.
2. Die Mail enthält **Ranking und Argumente**: Titel, Endzeit, alle Vorschläge nach Stimmen sortiert mit Stimmenzahl, je Vorschlag die Contra- und Pro-Argumente mit Zustimmungen, Link zur Abstimmung.
3. Der Absender läuft über eine **bestätigte eigene Domain** bei Resend; bis dahin kommen Mails nur an die Adresse des Resend-Kontos an.

**Gesetzte Standards**:

1. Die Mail geht **spätestens 5 Minuten** nach dem Ende raus; bei "Jetzt beenden" sofort.
2. Jede Mail wird **höchstens einmal je Ende** verschickt. Öffnet der Organisator die Abstimmung wieder und sie endet erneut, kommt eine neue Mail.
3. Fehlgeschlagene Versuche werden wiederholt, höchstens 5-mal.
4. Die Adresse sieht nur der Organisator; sie wird mit der Abstimmung gelöscht (003: 6 Monate).
5. Ohne Ende keine Mail (Hinweis im Organisator-Bereich).

**Explizit NICHT Teil**: Mails an Mitglieder, Bestätigung der Adresse (Double-Opt-in), Erinnerungen vor dem Ende, Ergebnis als Text teilen (E3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Adresse hinterlegen (Priority: P1)

Der Organisator trägt im Organisator-Bereich seine E-Mail-Adresse ein, kann sie ändern oder entfernen.

**Acceptance Scenarios**:

1. **Given** der Organisator-Bereich, **When** eine gültige Adresse gespeichert wird, **Then** steht dort "Ergebnis geht an {Adresse}"
2. **Given** eine ungültige Adresse, **When** gespeichert wird, **Then** Meldung "Bitte gib eine gültige E-Mail-Adresse ein.", nichts gespeichert
3. **Given** ein Mitglied, **When** es die Seite ansieht, **Then** sieht es weder Feld noch Adresse; der Server lehnt Änderungen von Mitgliedern ab
4. **Given** kein Ende festgelegt, **When** eine Adresse gespeichert ist, **Then** steht der Hinweis "Die Mail wird verschickt, sobald die Abstimmung endet – lege dafür ein Ende fest."

### User Story 2 - Ergebnis-Mail am Ende (Priority: P1)

Ist das Ende erreicht und eine Adresse hinterlegt, bekommt der Organisator eine Mail mit dem Ergebnis.

**Acceptance Scenarios**:

1. **Given** Adresse und Ende, **When** das Ende erreicht ist, **Then** kommt innerhalb von 5 Minuten eine Mail "Ergebnis: {Titel}" mit Ranking, Argumenten und Link
2. **Given** "Jetzt beenden", **When** bestätigt, **Then** geht die Mail sofort raus
3. **Given** die Mail wurde verschickt, **When** weiter Zeit vergeht, **Then** kommt keine zweite Mail; der Organisator-Bereich zeigt "Ergebnis-Mail verschickt am …"
4. **Given** die Abstimmung wird nach dem Versand wieder geöffnet und endet erneut, **When** das neue Ende erreicht ist, **Then** kommt eine neue Mail mit dem neuen Stand
5. **Given** keine Adresse, **When** das Ende erreicht ist, **Then** wird nichts verschickt

### User Story 3 - Layout (Priority: P2)

1. **Given** ein schmaler Bildschirm (ab 320 px), **When** die Argument-Zusammenfassung angezeigt wird, **Then** überlappen "Aufklappen/Zuklappen" und "… Contra · … Pro" nicht, sondern umbrechen sauber
2. **Given** eine Abstimmung mit Ende, **When** die Seite lädt, **Then** steht die aktuelle Uhrzeit über der Endzeit (offen und beendet)

### Edge Cases

- Mail-Dienst nicht erreichbar oder lehnt ab → nächster Versuch beim nächsten Lauf, höchstens 5 Versuche, dann aufgeben (protokolliert).
- Zwei Läufe gleichzeitig → die Mail wird trotzdem nur einmal verschickt (atomares Vormerken).
- Adresse nach dem Versand geändert → keine neue Mail, außer die Abstimmung endet erneut.
- Abstimmung vor 004 ohne Organisator → kein Organisator-Bereich, keine Mail.

## Requirements *(mandatory)*

- **FR-001**: Der Organisator-Bereich MUSS ein optionales E-Mail-Feld mit Speichern und Entfernen bieten; nur der Organisator darf es ändern (serverseitig geprüft)
- **FR-002**: Adressen MÜSSEN eine plausible Form haben (höchstens 254 Zeichen)
- **FR-003**: Die Adresse DARF nur dem Organisator angezeigt werden
- **FR-004**: Nach Erreichen des Endes MUSS spätestens nach 5 Minuten genau eine Ergebnis-Mail an die hinterlegte Adresse gehen; bei "Jetzt beenden" sofort
- **FR-005**: Inhalt: Titel, Endzeit (deutsche Zeit), Vorschläge nach Stimmen mit Stimmenzahl, je Vorschlag Contra- und Pro-Argumente mit Zustimmungen und Verfasser, Link zur Abstimmung
- **FR-006**: Ein geändertes Ende MUSS den Versandstatus zurücksetzen (neue Mail beim neuen Ende)
- **FR-007**: Fehlgeschlagener Versand MUSS erneut versucht werden, höchstens 5-mal
- **FR-008**: Der zeitgesteuerte Auslöser DARF nur mit einem geheimen Schlüssel aufrufbar sein
- **FR-009**: Datenschutzerklärung ergänzen (Zweck, Speicherdauer, Empfänger Resend)
- **FR-010**: Layout aus US3

## Success Criteria *(mandatory)*

- **SC-001**: In 100 % der Fälle mit Adresse und Ende kommt genau eine Mail je Ende, spätestens 5 Minuten danach
- **SC-002**: Kein Mitglied sieht jemals die Adresse des Organisators
- **SC-003**: Bei 320 px Breite überlappen keine Texte in der Argument-Zusammenfassung

## Assumptions

- Die Domain des Betreibers wird bei Resend bestätigt; danach wird der Absender (`NOTIFY_FROM`) auf diese Domain gesetzt.
- Supabase `pg_cron` + `pg_net` rufen alle 2 Minuten einen geschützten Endpunkt der App auf.

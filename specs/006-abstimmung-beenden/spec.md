# Feature Specification: Abstimmung beenden (Endzeitpunkt)

**Feature Branch**: `006-abstimmung-beenden`

**Created**: 2026-09-28

**Status**: Draft

**Input**: User description: "Abstimmung abschließen als nächstes. Der Admin kann am Anfang ein Datum eingeben mit Uhrzeit. Dieser Zeitpunkt wird mit dem aktuellen Datum und Uhrzeit auf der Abstimmungsseite mit angezeigt. Ist die Endzeit überschritten, kann keine weitere Abstimmung mehr gemacht werden. Auch kein Argument mehr abgegeben oder bewertet werden und auch kein neuer Vorschlag mehr gemacht werden. Es kann aber noch alles eingesehen werden, mit einer Anzeige, die erklärt, dass das Ende zu diesem Datum schon erreicht wurde, mit Anzeige des aktuellen Datums und der Endzeit."

## Geltungsbereich

Setzt Backlog **E2** (Abstimmung schließen) um. Erweitert 001–005; deren Regeln gelten weiter.

**Mit dem Nutzer abgestimmte Entscheidungen**:

1. Das Enddatum mit Uhrzeit ist beim Erstellen **optional**; ohne Ende läuft die Abstimmung unbegrenzt.
2. Der Organisator kann das Ende später **ändern, nachträglich setzen, entfernen oder die Abstimmung sofort beenden**; ein späteres Ende öffnet eine beendete Abstimmung wieder.
3. Nach dem Ende sieht jeder mit dem Link alles **ohne Namensabfrage**.
4. Die Seite reagiert **live**: Die aktuelle Uhrzeit läuft mit, beim Erreichen des Endes sperrt sich die Seite ohne Neuladen.

**Gesetzte Standards**:

1. Alle Zeiten gelten und erscheinen in deutscher Zeit (Europe/Berlin, Sommer-/Winterzeit automatisch), Format z. B. "Mo., 29.09.2026, 19:30 Uhr".
2. Bestehende Abstimmungen haben kein Ende.
3. Ein neu gewähltes Ende muss in der Zukunft liegen und höchstens 6 Monate entfernt sein (danach wird die Abstimmung ohnehin gelöscht, 003); sofortiges Beenden geht über einen eigenen Knopf.
4. Nach dem Ende ist auch das Löschen eigener Argumente und das Setzen eines Namens gesperrt – der Stand bleibt eingefroren.
5. Die angezeigte aktuelle Uhrzeit richtet sich nach der Serverzeit, nicht nach einer falsch gehenden Geräteuhr.

**Explizit NICHT Teil**: Ergebnis als Text teilen (E3), automatische Benachrichtigung beim Ende, Countdown-Erinnerungen.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Ende beim Erstellen festlegen und anzeigen (Priority: P1)

Der Organisator gibt beim Erstellen optional Datum und Uhrzeit für das Ende ein. Auf der Abstimmungsseite sehen alle "Endet am …" und die aktuelle Uhrzeit.

**Independent Test**: Abstimmung mit Ende in 1 Stunde anlegen → Seite zeigt Ende und laufende aktuelle Uhrzeit; ohne Ende angelegt → Hinweis "Kein Ende festgelegt" fehlt nicht störend, sondern es steht nichts von einem Ende da.

**Acceptance Scenarios**:

1. **Given** das Erstellformular, **When** der Organisator Datum und Uhrzeit in der Zukunft wählt und erstellt, **Then** zeigt die Abstimmungsseite "Endet am {Ende}" und "Jetzt: {aktuelle Zeit}", die aktuelle Zeit läuft mit
2. **Given** das Erstellformular, **When** das Endfeld leer bleibt, **Then** wird die Abstimmung ohne Ende angelegt und es erscheint keine Endanzeige
3. **Given** ein Ende in der Vergangenheit oder mehr als 6 Monate in der Zukunft, **When** der Organisator erstellt, **Then** wird nichts angelegt, eine Meldung erscheint, die Eingaben bleiben

### User Story 2 - Nach dem Ende nur noch ansehen (Priority: P1)

Ist das Ende erreicht, kann niemand mehr abstimmen, Vorschläge machen, Argumente schreiben, zustimmen oder löschen. Alles bleibt sichtbar, mit einem Hinweis auf das Ende.

**Independent Test**: Abstimmung mit Ende in 2 Minuten; Seite offen lassen → nach Ablauf sind Felder und Knöpfe ohne Neuladen gesperrt und der Hinweis erscheint; ein Absenden aus einem alten Tab wird vom Server abgelehnt; ein Besucher ohne Namen sieht Ranking und Argumente sofort.

**Acceptance Scenarios**:

1. **Given** das Ende ist erreicht, **When** jemand die Seite öffnet, **Then** sieht er den Hinweis "Diese Abstimmung ist beendet. Ende war am {Ende} – jetzt ist {aktuelle Zeit}. Alles bleibt sichtbar, eintragen ist nicht mehr möglich.", das Ranking, alle Vorschläge und Argumente, aber keine Eingabefelder, Häkchen, Zustimmen- oder Löschen-Knöpfe, die funktionieren
2. **Given** die Seite ist offen und das Ende wird erreicht, **When** die Uhr die Endzeit überschreitet, **Then** erscheint der Hinweis und alle Eingaben sperren sich ohne Neuladen
3. **Given** das Ende ist erreicht, **When** trotzdem etwas abgeschickt wird (alter Tab, Skript), **Then** speichert der Server nichts und antwortet mit "Diese Abstimmung ist beendet – es kann nichts mehr eingetragen werden."
4. **Given** das Ende ist erreicht und der Besucher hat keinen Namen gesetzt, **When** er den Link öffnet, **Then** sieht er alles ohne Namensabfrage
5. **Given** das Ende ist erreicht, **When** der Organisator die Seite öffnet, **Then** gelten für ihn dieselben Sperren; nur das Ende ändern kann er weiterhin

### User Story 3 - Organisator ändert das Ende (Priority: P2)

Im Organisator-Bereich kann der Organisator das Ende setzen, verschieben, entfernen oder die Abstimmung sofort beenden.

**Independent Test**: Als Organisator Ende setzen → Anzeige für alle aktualisiert; "Jetzt beenden" → sofort gesperrt; neues Ende in der Zukunft → wieder offen; "Ende entfernen" → unbegrenzt; Mitglied sieht diese Steuerung nicht und kann sie serverseitig nicht auslösen.

**Acceptance Scenarios**:

1. **Given** der Organisator, **When** er ein gültiges neues Ende speichert, **Then** zeigt die Seite das neue Ende; war die Abstimmung beendet und das Ende liegt jetzt in der Zukunft, ist sie wieder offen
2. **Given** der Organisator, **When** er "Jetzt beenden" bestätigt, **Then** ist die Abstimmung sofort beendet (Ende = jetzt)
3. **Given** der Organisator, **When** er "Ende entfernen" wählt, **Then** läuft die Abstimmung ohne Ende
4. **Given** ein Mitglied oder eine Abstimmung ohne Organisator (vor 004), **When** es versucht, das Ende zu ändern, **Then** lehnt der Server ab; die Steuerung wird gar nicht angezeigt

### Edge Cases

- **Sommer-/Winterzeit**: Eingabe "29.03.2026 02:30" (existiert nicht) wird auf die nächste gültige Zeit gelegt; Anzeige immer in deutscher Zeit.
- **Falsche Geräteuhr**: Anzeige und Live-Sperre richten sich nach der Serverzeit (Abweichung beim Laden ausgeglichen).
- **Genau zur Endzeit**: Ab dem Endzeitpunkt (≥) gilt die Abstimmung als beendet.
- **Stimmen speichern kurz vor Ende, Ankunft danach**: Der Server entscheidet nach seiner Uhr – abgelehnt.
- **Abstimmung ohne Organisator (vor 004)**: kein Ende setzbar, läuft unbegrenzt.
- **Bremse (005)**: Das Ändern des Endes zählt als Eintrag.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Das Erstellformular MUSS ein optionales Feld für Datum und Uhrzeit des Endes (deutsche Zeit) anbieten
- **FR-002**: Ein Ende MUSS in der Zukunft und höchstens 6 Monate nach jetzt liegen; sonst wird nichts gespeichert und eine Meldung erscheint, Eingaben bleiben
- **FR-003**: Die Abstimmungsseite MUSS bei gesetztem Ende "Endet am {Ende}" bzw. nach dem Ende "Beendet am {Ende}" sowie die laufend aktualisierte aktuelle Zeit zeigen (deutsche Zeit, Serverzeit als Grundlage)
- **FR-004**: Ab dem Endzeitpunkt MUSS der Server Stimmen speichern, Vorschlag hinzufügen, Argument schreiben, Zustimmung setzen/aufheben, Argument löschen und Namen setzen ablehnen (Meldung aus US2/AC3)
- **FR-005**: Nach dem Ende MUSS die Seite alle Inhalte ohne Namensabfrage zeigen und keine bedienbaren Eingaben anbieten; stattdessen der Hinweis aus US2/AC1
- **FR-006**: Erreicht die Zeit das Ende, während die Seite offen ist, MÜSSEN Hinweis und Sperre ohne Neuladen erscheinen
- **FR-007**: Nur der Organisator (004) DARF das Ende setzen, ändern, entfernen oder sofort beenden; der Server prüft das bei jedem Versuch
- **FR-008**: Ein späteres Ende MUSS eine beendete Abstimmung wieder öffnen
- **FR-009**: Bestehende Abstimmungen haben kein Ende und bleiben unverändert

### Key Entities

- **Abstimmung** (erweitert): optionaler Endzeitpunkt

## Success Criteria *(mandatory)*

- **SC-001**: Nach dem Ende werden 100 % der Eintragungsversuche abgelehnt, auch aus bereits offenen Seiten
- **SC-002**: Die Sperre erscheint auf einer offenen Seite spätestens 2 Sekunden nach dem Endzeitpunkt
- **SC-003**: Angezeigte Zeiten stimmen mit der deutschen Uhrzeit überein, auch über den Wechsel Sommer-/Winterzeit
- **SC-004**: Ein Besucher ohne Namen sieht nach dem Ende das vollständige Ergebnis mit einem Aufruf

## Assumptions

- Die Serverzeit ist korrekt (Hoster).
- Die 6-Monats-Grenze entspricht der Löschfrist aus 003.

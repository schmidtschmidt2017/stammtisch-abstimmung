# Feature Specification: Tricider Clone – Kern-Flow

**Feature Branch**: `001-tricider-kern-flow`

**Created**: 2026-09-22

**Status**: Draft

**Input**: User description: "Tricider Clone: Kern-Flow – Abstimmung erstellen → Link teilen → ohne Login teilnehmen → Optionen sehen/ergänzen → abstimmen → Ranking sehen. Aus dem MVP-Backlog entspricht das den Activities A (ohne A4), B, D und E1 – Slice 1 + Slice 2."

## Geltungsbereich

Dieses Dokument spezifiziert nur den Kern-Flow, mit dem die erste echte Testsession möglich wird: Abstimmung erstellen → Link teilen → ohne Login teilnehmen → Optionen sehen/ergänzen → abstimmen → Ranking sehen.

**Explizit NICHT Teil dieses Dokuments**: F1/F2 (Impressum, Datenschutz) bleiben laut MVP-Backlog Blocker vor echtem öffentlichem Betrieb. Sie fehlen hier nur, weil dieses Dokument sich auf die Funktionalität beschränkt – nicht, weil sie entfallen.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Abstimmung erstellen und teilen (Priority: P1)

Ein Organisator legt auf der Startseite eine neue Abstimmung mit Titel und Startoptionen an und erhält danach einen teilbaren Link.

**Why this priority**: Ohne eine erstellte Abstimmung mit gültigem Teilnahme-Link kann keiner der nachfolgenden Flows stattfinden – das ist die Grundvoraussetzung für jede Testsession.

**Independent Test**: Kann vollständig getestet werden, indem ein Organisator eine Abstimmung mit Titel und zwei Startoptionen anlegt und prüft, dass eine Detailansicht mit kopierbarem Link erscheint.

**Acceptance Scenarios**:

1. **Given** ein Organisator ist auf der Startseite, **When** er einen Titel mit 3–120 Zeichen einträgt und "Erstellen" klickt, **Then** wird eine neue Abstimmung angelegt und der Organisator zur Detailansicht weitergeleitet
2. **Given** der Organisator lässt das Titelfeld leer oder es enthält nur Leerzeichen, **When** er "Erstellen" klickt, **Then** wird keine Abstimmung angelegt und eine Fehlermeldung erscheint
3. **Given** der Organisator befindet sich im Erstellungsformular, **When** er 2 Startoptionen einträgt und "Erstellen" klickt, **Then** sind beide Optionen sofort Teil der Optionsliste, sichtbar bevor der Link geteilt wird
4. **Given** eine Abstimmung wurde erfolgreich erstellt, **When** die Detailansicht lädt, **Then** zeigt das System einen kopierbaren Teilnahme-Link mit gültigem Token an

---

### User Story 2 - Ohne Login teilnehmen und Optionen sehen/ergänzen (Priority: P1)

Ein Mitglied öffnet den Teilnahme-Link, setzt einmalig einen Anzeigenamen und sieht danach alle vorhandenen Optionen, kann selbst eigene Optionen hinzufügen.

**Why this priority**: Ohne barrierefreie Teilnahme (kein Login) und sichtbare/erweiterbare Optionsliste gibt es keine Diskussionsgrundlage für die Abstimmung – zusammen mit Story 1 bildet dies das nutzbare Minimum.

**Independent Test**: Kann vollständig getestet werden, indem ein Mitglied den Link öffnet, einen Anzeigenamen setzt, alle Optionen sieht und eine eigene Option hinzufügt, die für alle sichtbar wird.

**Acceptance Scenarios**:

1. **Given** ein Mitglied hat den Teilnahme-Link erhalten, **When** es den Link öffnet, **Then** werden die Abstimmungsinhalte angezeigt (bzw. zunächst die Namensabfrage), ohne dass Login-Daten verlangt werden
2. **Given** im Browser ist noch kein Name für diese Abstimmung gespeichert, **When** die Seite lädt, **Then** fragt das System vor jeder weiteren Interaktion nach einem Anzeigenamen
3. **Given** im Browser ist bereits ein Name für diese Abstimmung gespeichert, **When** das Mitglied den Link erneut öffnet, **Then** wird der gespeicherte Name automatisch verwendet, ohne erneute Abfrage
4. **Given** eine Abstimmung enthält 5 Optionen, **When** ein beliebiges Mitglied die Seite öffnet, **Then** sieht es alle 5 Optionen mit Optionstext und Ersteller-Name
5. **Given** ein Mitglied hat einen Anzeigenamen gesetzt, **When** es einen Optionstext einträgt und "Hinzufügen" klickt, **Then** erscheint die neue Option für alle Teilnehmer mit dem eigenen Namen als Ersteller
6. **Given** das Eingabefeld für die Option ist leer oder enthält nur Leerzeichen, **When** das Mitglied "Hinzufügen" klickt, **Then** wird keine Option gespeichert und eine Fehlermeldung erscheint

---

### User Story 3 - Abstimmen und Ranking sehen (Priority: P1)

Ein Mitglied stimmt für eine oder mehrere Optionen, kann seine Stimme ändern, und alle Teilnehmer sehen ein nach Stimmen sortiertes Ranking.

**Why this priority**: Das Abstimmen und das Ranking sind der eigentliche Zweck des Tools – ohne diesen Schritt liefert die Anwendung kein Ergebnis.

**Independent Test**: Kann vollständig getestet werden, indem mehrere Mitglieder für unterschiedliche Optionen stimmen und geprüft wird, dass das Ranking korrekt absteigend sortiert angezeigt wird.

**Acceptance Scenarios**:

1. **Given** eine Abstimmung ist offen, **When** ein Mitglied die Checkboxen von 2 Optionen aktiviert und bestätigt, **Then** wird für beide Optionen je eine Stimme dieses Mitglieds gezählt
2. **Given** ein Mitglied hat bereits für Option A gestimmt, **When** es die Checkbox von Option A deaktiviert und bestätigt, **Then** wird die Stimme entfernt und der Zähler von Option A sinkt um 1
3. **Given** mehrere Mitglieder haben für unterschiedliche Optionen gestimmt, **When** ein Teilnehmer die Seite lädt, **Then** sieht er alle Optionen absteigend sortiert nach aktueller Stimmenzahl

---

### Edge Cases

- Was passiert, wenn ein Mitglied versucht, ein und dieselbe Option doppelt hinzuzufügen (identischer Optionstext)? Das System verhindert dies nicht explizit; Duplikate sind zulässig, da keine Deduplizierungsregel spezifiziert wurde.
- Wie reagiert das System, wenn der Teilnahme-Link mit einem ungültigen oder abgelaufenen Token aufgerufen wird? Es wird eine Fehlerseite/-meldung angezeigt, keine Abstimmungsinhalte.
- Was passiert, wenn zwei Mitglieder gleichzeitig für dieselbe Option stimmen (Race Condition)? Beide Stimmen werden gezählt; der Zähler wird serverseitig atomar aktualisiert.
- Wie verhält sich das System, wenn ein Mitglied den Anzeigenamen-Cookie löscht und die Seite erneut lädt? Es wird erneut nach einem Anzeigenamen gefragt (wie beim ersten Besuch), vorherige Stimmen unter dem alten Namen bleiben bestehen und werden nicht dem neuen Namen zugeordnet.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUSS Organisatoren erlauben, eine neue Abstimmung mit einem Titel (3–120 Zeichen) zu erstellen
- **FR-002**: System MUSS die Erstellung verhindern und eine Fehlermeldung anzeigen, wenn der Titel leer ist oder nur aus Leerzeichen besteht
- **FR-003**: System MUSS es erlauben, beim Erstellen mindestens 2 Startoptionen anzugeben, die sofort Teil der Optionsliste sind
- **FR-004**: System MUSS nach erfolgreicher Erstellung einen kopierbaren Teilnahme-Link mit einem zufälligen, nicht sequenziellen Token anzeigen
- **FR-005**: System MUSS Teilnehmern den Zugriff auf eine Abstimmung über den Teilnahme-Link ermöglichen, ohne Login, Account oder Passwort zu verlangen
- **FR-006**: System MUSS bei erstem Besuch eines Browsers auf einer bestimmten Abstimmung nach einem Anzeigenamen fragen, bevor weitere Interaktionen (Optionen hinzufügen, abstimmen) möglich sind
- **FR-007**: System MUSS den einmal gesetzten Anzeigenamen für wiederkehrende Besuche derselben Abstimmung im selben Browser automatisch wiederverwenden
- **FR-008**: System MUSS allen Teilnehmern alle vorhandenen Optionen mit Optionstext und Name des jeweiligen Erstellers anzeigen
- **FR-009**: System MUSS es Mitgliedern mit gesetztem Anzeigenamen erlauben, eigene Optionen mit Freitext hinzuzufügen
- **FR-010**: System MUSS das Hinzufügen einer Option verhindern und eine Fehlermeldung anzeigen, wenn der Optionstext leer ist oder nur aus Leerzeichen besteht
- **FR-011**: System MUSS Mitgliedern erlauben, für mehrere Optionen gleichzeitig zu stimmen (Mehrfachauswahl über Checkboxen)
- **FR-012**: System MUSS es einem Mitglied erlauben, eine bereits abgegebene Stimme für eine Option zu entfernen, wodurch sich der Stimmenzähler dieser Option um 1 verringert
- **FR-013**: System MUSS allen Teilnehmern die Optionen absteigend sortiert nach aktueller Stimmenzahl anzeigen (Ranking)
- **FR-014**: System MUSS die Anzeige beim Laden/Neuladen der Seite aktualisieren; Echtzeit-Updates (z. B. via WebSockets) sind nicht erforderlich
- **FR-015**: System MUSS die gesamte Nutzeroberfläche ausschließlich auf Deutsch bereitstellen
- **FR-016**: System MUSS auf Bildschirmbreiten ab 360px alle Kernfunktionen nutzbar halten (mobile-first)
- **FR-017**: System DARF KEINE E-Mail-Verifizierung, keinen externen LLM-Aufruf oder sonstigen zwingend erforderlichen kostenpflichtigen Drittdienst für diesen Funktionsumfang voraussetzen

### Key Entities *(include if feature involves data)*

- **Abstimmung (Vote/Poll)**: Repräsentiert eine einzelne Abstimmungssitzung; Attribute: Titel, Erstellungszeitpunkt, zufälliges Zugriffs-Token für den Teilnahme-Link
- **Option**: Eine wählbare Option innerhalb einer Abstimmung; Attribute: Optionstext, Name des Erstellers, Zugehörigkeit zu genau einer Abstimmung
- **Mitglied/Teilnehmer (im Browser-Kontext)**: Kein Benutzerkonto, sondern ein pro Abstimmung im Browser gespeicherter Anzeigename, der Optionen und Stimmen zuordnet
- **Stimme (Vote/Ballot)**: Verknüpfung zwischen einem Anzeigenamen (Teilnehmer) und einer Option innerhalb einer Abstimmung; ein Teilnehmer kann für mehrere Optionen gleichzeitig stimmen und einzelne Stimmen unabhängig voneinander entfernen

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Ein Organisator kann eine neue Abstimmung inklusive zweier Startoptionen in unter 2 Minuten erstellen und einen Teilnahme-Link erhalten
- **SC-002**: Ein neues Mitglied kann vom Öffnen des Teilnahme-Links bis zur ersten abgegebenen Stimme in unter 1 Minute gelangen, ohne Login-Schritte
- **SC-003**: 100 % der Ranking-Ansichten zeigen die Optionen korrekt absteigend nach aktueller Stimmenzahl sortiert
- **SC-004**: Die Kernfunktionen (Abstimmung erstellen, teilnehmen, Option hinzufügen, abstimmen, Ranking sehen) sind auf einem Gerät mit 360px Bildschirmbreite vollständig bedienbar
- **SC-005**: Eine vollständige Testsession mit ca. 130 Mitgliedern kann durchgeführt werden, ohne dass ein kostenpflichtiger Drittdienst zwingend erforderlich ist

## Assumptions

- Die Zielgruppe (Stammtisch-Mitglieder) verhält sich kooperativ; kein böswilliger Missbrauch in der ersten Testphase erwartet
- Ein Gerät pro Teilnehmer während einer Abstimmung; kein Geräte-Wechsel mitten in der Session erwartet
- Deutsch ist die einzige benötigte Sprache
- Die Hosting-Umgebung unterstützt Cookies zuverlässig; Sonderfälle wie Safari ITP werden in diesem Dokument nicht behandelt
- Impressum/Datenschutz (F1/F2) sind bewusst außerhalb dieses Dokuments, gelten aber weiterhin als Blocker vor echtem öffentlichem Betrieb

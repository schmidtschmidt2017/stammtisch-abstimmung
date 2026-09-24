# Feature Specification: Pro- und Contra-Argumente zu Abstimmungsoptionen

**Feature Branch**: `002-pro-contra-argumente`

**Created**: 2026-09-23

**Status**: Draft

**Input**: User description: "Zu der Abstimmungsoption kann jeder Contra- oder Pro-Argumente darunter schreiben. Und jeder kann zu jedem Contra- oder Pro-Argument durch Klicken zustimmen. Neben den Argumenten soll die Anzahl der Zustimmungen zu sehen sein. Jede Person kann nur einmal zu einem Argument zustimmen. Es soll, falls man sich verklickt hat, wieder aufhebbar sein."

## Geltungsbereich

Dieses Dokument erweitert den Kern-Flow aus [001-tricider-kern-flow](../001-tricider-kern-flow/spec.md) um Pro- und Contra-Argumente je Option und um Zustimmungen zu diesen Argumenten. Alle Regeln aus 001 gelten unverändert weiter – insbesondere Teilnahme ohne Login über einen pro Abstimmung im Browser gespeicherten Anzeigenamen und die Namensabfrage vor jeder weiteren Interaktion (001/FR-005 bis 001/FR-007).

**Mit dem Nutzer abgestimmte Entscheidungen**:

1. Der Verfasser kann sein eigenes Argument **löschen, aber nicht bearbeiten**; Zustimmungen dazu verschwinden mit.
2. Argumente werden nach **Anzahl der Zustimmungen absteigend** sortiert, bei Gleichstand das ältere zuerst.
3. Argumente stehen **aufklappbar** unter jeder Option: eingeklappt nur eine Zusammenfassung (z. B. „1 Contra · 3 Pro“), aufgeklappt die Argumente mit Zustimmungszahl und ein Eingabefeld mit Wahl Contra/Pro.
4. Angezeigt wird **nur die Anzahl** der Zustimmungen, nicht wer zugestimmt hat.

**Gesetzte Standards** (dem Nutzer mitgeteilt, nicht einzeln entschieden):

1. Schreiben und Zustimmen nur mit gesetztem Anzeigenamen (FR-007, FR-013, FR-018).
2. Eine Zustimmung wirkt sofort, ohne Speichern-Knopf (FR-013).
3. Zustimmungen zu Pro- und Contra-Argumenten werden unabhängig gezählt; auch dem eigenen Argument darf man zustimmen (FR-017).
4. Argumente beeinflussen das Ranking der Optionen nicht (FR-019).
5. Keine E-Mail zu Argumenten (FR-021).
6. Argumenttext 1–300 Zeichen (FR-008).
7. „Einmal pro Person“ heißt einmal pro Teilnehmer-Identität des Browsers (FR-014).

**Zusätzlich in der Spec-Prüfung festgelegt**: Der Verfassername steht am Argument (FR-003). Beim Löschen gibt es eine Sicherheitsabfrage (FR-010). Pro und Contra stehen in zwei Blöcken untereinander (FR-004). Die Reihenfolge ändert sich erst beim Neuladen, nicht direkt nach dem eigenen Klick (FR-023). Keine Seite (Pro/Contra) ist vorausgewählt (FR-007). Ohne Anzeigenamen sieht man – wie bisher in 001 – nur die Namensabfrage (FR-006).

**Explizit NICHT Teil dieses Dokuments**: Bearbeiten von Argumenten, Antworten/Kommentare auf Argumente, Ablehnen („Daumen runter“) von Argumenten, Moderation fremder Argumente durch den Organisator, Einfluss von Argumenten auf das Ranking der Optionen, E-Mail-Benachrichtigungen zu Argumenten, Echtzeit-Aktualisierung, Lesen der Abstimmung ohne Anzeigenamen.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pro- und Contra-Argumente schreiben und sehen (Priority: P1)

Ein Teilnehmer klappt unter einer Option die Argumente auf, liest die vorhandenen Pro- und Contra-Argumente und schreibt ein eigenes Argument, das er als Pro oder Contra kennzeichnet. Alle Teilnehmer sehen das neue Argument mit dem Namen des Verfassers.

**Why this priority**: Ohne geschriebene Argumente gibt es nichts, dem man zustimmen könnte – diese Story liefert allein schon Mehrwert, weil die Gruppe ihre Gründe für und gegen eine Option festhalten kann.

**Independent Test**: Kann vollständig getestet werden, indem ein Teilnehmer mit Namen unter einer Option ein Pro- und ein Contra-Argument schreibt und ein zweiter Teilnehmer beide nach dem Neuladen mit Verfassername und korrekter Kennzeichnung sieht.

**Acceptance Scenarios**:

1. **Given** eine Option hat 3 Pro- und 1 Contra-Argument, **When** ein Teilnehmer mit Namen die Abstimmungsseite öffnet, **Then** sieht er unter der Option eingeklappt die als aufklappbar erkennbare Zusammenfassung „Argumente · 1 Contra · 3 Pro“ mit „Aufklappen“, aber noch nicht die Argumente selbst
2. **Given** die Argumente einer Option sind eingeklappt, **When** der Teilnehmer auf die Zusammenfassung klickt, **Then** klappen die Argumente dieser Option auf und zeigen je Argument Kennzeichnung (Pro/Contra), Text, Verfassername und Zustimmungszahl; die Argumente anderer Optionen bleiben eingeklappt; ein weiterer Klick auf die Zusammenfassung klappt sie wieder zu
3. **Given** ein Teilnehmer mit Namen hat die Argumente einer Option aufgeklappt, **When** er „Pro“ wählt, einen Text mit 1–300 Zeichen einträgt und absendet, **Then** erscheint das Argument als Pro-Argument mit seinem Namen als Verfasser und 0 Zustimmungen, die Zusammenfassung erhöht sich entsprechend, und Feld und Seitenwahl sind wieder leer
4. **Given** ein Teilnehmer mit Namen hat die Argumente einer Option aufgeklappt, **When** er „Contra“ wählt und ein gültiges Argument absendet, **Then** erscheint es als Contra-Argument, klar unterscheidbar von Pro-Argumenten
5. **Given** der Teilnehmer hat keine Seite gewählt oder das Feld ist leer, enthält nur Leerzeichen oder mehr als 300 Zeichen, **When** er absendet, **Then** wird kein Argument gespeichert, die passende Meldung aus FR-008 erscheint, und seine Eingabe bleibt erhalten
6. **Given** ein Besucher hat für diese Abstimmung noch keinen Anzeigenamen gesetzt, **When** er den Teilnahme-Link öffnet, **Then** sieht er wie in 001 zunächst nur die Namensabfrage – keine Optionen, Argumente oder Zustimmungszahlen; erst nach Eingabe des Namens erscheinen die Optionen mit ihren Argument-Zusammenfassungen
7. **Given** eine Option hat noch keine Argumente, **When** ein Teilnehmer die Zusammenfassung „Argumente · 0 Contra · 0 Pro“ aufklappt, **Then** sieht er den Hinweis „Noch keine Argumente“ und das Eingabefeld
8. **Given** die Argumente von Option A sind aufgeklappt und ein Argumenttext ist eingetippt, aber nicht abgeschickt, **When** der Teilnehmer „Stimmen speichern“ drückt und A dadurch im Ranking nach oben rückt, **Then** sind die Argumente von A weiterhin aufgeklappt, und der eingetippte Text samt Seitenwahl steht noch im Feld

---

### User Story 2 - Argumenten zustimmen und Zustimmung aufheben (Priority: P1)

Ein Teilnehmer stimmt einem überzeugenden Argument mit einem Klick zu. Neben dem Argument steht die Anzahl der Zustimmungen. Hat er sich verklickt, hebt ein erneuter Klick an derselben Stelle seine Zustimmung wieder auf. Beim nächsten Laden der Seite stehen die überzeugendsten Argumente oben.

**Why this priority**: Die Zustimmungen machen sichtbar, welche Gründe die Gruppe teilt – das ist der Kern des Wunsches und unterscheidet Argumente von bloßen Kommentaren.

**Independent Test**: Kann vollständig getestet werden, indem zwei Teilnehmer demselben Argument zustimmen (Zähler 2), einer seine Zustimmung wieder aufhebt (Zähler 1) und geprüft wird, dass Doppelklicks eines Teilnehmers genau eine Zustimmung ergeben.

**Acceptance Scenarios**:

1. **Given** ein Argument hat 2 Zustimmungen und der Teilnehmer hat noch nicht zugestimmt, **When** er auf „Zustimmen“ klickt, **Then** zeigt das Argument sofort (ohne separaten Speichern-Schritt) 3 Zustimmungen und ist für ihn sichtbar – nicht nur farblich – als „von mir zugestimmt“ markiert
2. **Given** der Teilnehmer hat einem Argument bereits zugestimmt, **When** er erneut darauf klickt, **Then** wird seine Zustimmung aufgehoben, der Zähler sinkt um 1 und die Markierung verschwindet
3. **Given** ein Argument hat 2 Zustimmungen und der Teilnehmer hat noch nicht zugestimmt, **When** er schnell zweimal hintereinander auf „Zustimmen“ klickt, **Then** zählt genau eine Zustimmung (Zähler 3, als „von mir zugestimmt“ markiert), und nach dem Neuladen zeigt die Seite denselben Stand
4. **Given** der Teilnehmer lädt die Seite neu, **When** er die Argumente aufklappt, **Then** sieht er weiterhin, welchen Argumenten er selbst zugestimmt hat
5. **Given** eine Option hat Pro-Argumente mit 1, 5 und 3 Zustimmungen und Contra-Argumente mit 2 und 4 Zustimmungen, **When** ein Teilnehmer die Seite lädt und die Argumente aufklappt, **Then** stehen oben die Contra-Argumente in der Reihenfolge 4, 2 und darunter die Pro-Argumente in der Reihenfolge 5, 3, 1; bei gleicher Zustimmungszahl steht das ältere Argument oben
6. **Given** unter einer Option stehen ein fremdes Pro-Argument, ein fremdes Contra-Argument und ein eigenes Argument des Teilnehmers mit je 0 Zustimmungen, **When** er allen drei zustimmt, **Then** zeigt jedes der drei 1 Zustimmung und ist als „von mir zugestimmt“ markiert
7. **Given** Option A hat kein Häkchen und Option B hat ein gesetztes, noch nicht gespeichertes Häkchen, **When** der Teilnehmer die Argumente von A aufklappt, „Pro“ wählt, ein Argument mit der Enter-Taste absendet, einem Argument zustimmt, sein eigenes Argument löscht und wieder zuklappt, **Then** hat A weiterhin kein Häkchen, B behält sein Häkchen, und seine gespeicherten Stimmen sind unverändert
8. **Given** ein Argument steht an dritter Stelle seines Blocks, **When** der Teilnehmer ihm zustimmt und es dadurch die meisten Zustimmungen hat, **Then** bleibt es bis zum Neuladen an dritter Stelle, und ein erneuter Klick an derselben Stelle hebt genau diese Zustimmung auf

---

### User Story 3 - Eigenes Argument löschen (Priority: P2)

Der Verfasser eines Arguments kann es wieder löschen, etwa nach einem Tippfehler, und es anschließend neu schreiben. Fremde Argumente kann er nicht löschen.

**Why this priority**: Wichtig für Fehlerkorrektur, aber Stories 1 und 2 sind auch ohne Löschen nutzbar.

**Independent Test**: Kann vollständig getestet werden, indem ein Teilnehmer ein eigenes Argument mit Zustimmungen löscht und geprüft wird, dass es samt Zustimmungen für alle verschwunden ist, während bei fremden Argumenten keine Löschmöglichkeit angezeigt wird.

**Acceptance Scenarios**:

1. **Given** ein Teilnehmer hat ein Argument verfasst, **When** er es aufgeklappt sieht, **Then** wird ihm bei diesem Argument eine Löschmöglichkeit angezeigt, bei fremden Argumenten nicht
2. **Given** der Verfasser wählt „Löschen“, **When** er die Sicherheitsabfrage bestätigt, **Then** verschwindet das Argument samt aller Zustimmungen für alle Teilnehmer, und die Zusammenfassung verringert sich entsprechend
3. **Given** der Verfasser wählt „Löschen“, **When** er die Sicherheitsabfrage abbricht, **Then** bleibt das Argument unverändert erhalten
4. **Given** ein Argument wurde in einem anderen Browser verfasst (auch unter gleichem Anzeigenamen), **When** eine Löschanfrage dafür eingeht, **Then** lehnt das System sie ab, und das Argument bleibt samt Zustimmungen erhalten

---

### Edge Cases

- **Gleicher Anzeigename, anderer Browser**: Anzeigenamen sind nicht eindeutig. Löschrecht und „einmal zustimmen“ hängen deshalb an der Teilnehmer-Identität des Browsers, nicht am Namen. Wer denselben Namen in einem anderen Browser verwendet, kann das Argument nicht löschen und zählt als eigene Person.
- **Browserdaten gelöscht oder anderes Gerät**: Der Teilnehmer gilt als neue Person (wie bei den Stimmen der bestehenden App). Er kann einem Argument dann erneut zustimmen und seine früheren Argumente nicht mehr löschen. Diese Einschränkung ist bekannt und akzeptiert. Werden die Browserdaten gelöscht, während die Seite noch offen ist, lehnt das System weitere Aktionen ab und verweist auf die Namenseingabe (FR-018).
- **Argument wurde inzwischen gelöscht**: Klickt jemand auf „Zustimmen“ bei einem Argument, das der Verfasser zwischenzeitlich gelöscht hat, erscheint kein Fehlerbildschirm, sondern der Hinweis aus FR-024, und das Argument verschwindet aus der Liste.
- **Gleichzeitige Zustimmungen**: Stimmen mehrere Teilnehmer gleichzeitig demselben Argument zu, werden alle Zustimmungen gezählt, ohne dass eine verloren geht.
- **Speichern schlägt fehl** (z. B. Funkloch): Das System zeigt wieder den gespeicherten Stand und eine Fehlermeldung; ein eingetippter Argumenttext bleibt erhalten (FR-024).
- **Doppelte Argumente**: Identische Argumenttexte (auch vom selben Verfasser) sind zulässig, analog zu doppelten Optionen in 001.
- **Lange Wörter oder Links** im Argumenttext werden umgebrochen und verschieben die Seite nicht seitlich (wie bei Optionen seit v1.1).
- **Viele Argumente**: Auch bei vielen Argumenten je Option bleibt die Seite im eingeklappten Zustand kompakt (eine Zusammenfassungszeile pro Option) und im aufgeklappten Zustand vollständig scrollbar.
- **Fremde oder nicht vorhandene Option bzw. Argument**: Schreiben, Zustimmen, Aufheben und Löschen werden nur für Optionen und Argumente der über den Link geöffneten Abstimmung angenommen und immer mit der Teilnehmer-Identität genau dieser Abstimmung ausgeführt. Andere Versuche werden abgelehnt.

## Requirements *(mandatory)*

### Functional Requirements

**Argumente anzeigen**

- **FR-001**: System MUSS zu jeder Option die Anzahl ihrer Pro- und Contra-Argumente als eingeklappte, erkennbar aufklappbare Zusammenfassung anzeigen – als umrandeter Knopf mit Aktionswort „Aufklappen“/„Zuklappen“ und Pfeil (z. B. „Argumente · 1 Contra · 3 Pro  Aufklappen ⌄“); ohne Argumente lautet sie „Argumente · 0 Contra · 0 Pro“, aufgeklappt erscheint dann „Noch keine Argumente“
- **FR-002**: System MUSS die Argumente einer Option per Klick auf die Zusammenfassung auf- und wieder zuklappen lassen, unabhängig von anderen Optionen. Beim Laden der Seite sind alle Argumente eingeklappt. Aufgeklappte Argumente bleiben nach Schreiben, Zustimmen, Aufheben, Löschen, „Stimmen speichern“ und „Option hinzufügen“ aufgeklappt und bleiben bei ihrer Option, auch wenn diese im Ranking die Position wechselt. Ein noch nicht abgeschickter Argumenttext geht dabei samt Pro/Contra-Wahl nicht verloren
- **FR-003**: System MUSS je Argument die Kennzeichnung Pro oder Contra (nicht nur über Farbe unterscheidbar, z. B. mit „+“/„−“ oder Beschriftung), den Text, den Anzeigenamen des Verfassers und – direkt am Zustimmen-Knopf neben dem Argument – die Anzahl der Zustimmungen anzeigen. Die Zustimmungszahl muss sich optisch von der Stimmenzahl der Option unterscheiden
- **FR-004**: System MUSS die Argumente einer Option in zwei Blöcken untereinander anzeigen – zuerst alle Contra-Argumente, darunter alle Pro-Argumente, auch auf schmalen Bildschirmen. Innerhalb jedes Blocks wird absteigend nach Anzahl der Zustimmungen sortiert, bei Gleichstand steht das früher geschriebene Argument oben. Ein Block ohne Argumente entfällt
- **FR-005**: System DARF NICHT anzeigen, welche Teilnehmer einem Argument zugestimmt haben – nur die Anzahl
- **FR-006**: System MUSS Argumente und Zustimmungszahlen allen Teilnehmern mit gesetztem Anzeigenamen anzeigen. Ohne Anzeigenamen gilt 001/FR-006 unverändert (nur Namensabfrage)

**Argumente schreiben und löschen**

- **FR-007**: System MUSS Teilnehmern mit gesetztem Anzeigenamen erlauben, zu jeder Option der Abstimmung ein Argument zu schreiben und dabei Contra oder Pro zu wählen (Auswahlknöpfe in dieser Reihenfolge). Keine Seite ist vorausgewählt. Nach erfolgreichem Absenden ist das Feld leer und keine Seite mehr gewählt; das Eingabefeld steht am Ende der aufgeklappten Argumente
- **FR-008**: System MUSS das Speichern verhindern, wenn keine Seite gewählt ist („Bitte wähle Contra oder Pro.“), wenn der Text ohne führende und abschließende Leerzeichen leer ist („Bitte gib ein Argument ein.“) oder wenn er länger als 300 Zeichen ist („Das Argument darf höchstens 300 Zeichen lang sein.“). Ein zu langer Text wird nicht stillschweigend gekürzt; das Feld zeigt einen Zähler „n/300“. Nach einer Fehlermeldung bleiben Text und Seitenwahl erhalten. Gespeichert wird der Text ohne führende und abschließende Leerzeichen
- **FR-009**: System MUSS ein neues Argument mit dem Anzeigenamen des Verfassers und 0 Zustimmungen für alle Teilnehmer sichtbar machen
- **FR-010**: System MUSS dem Verfasser – erkannt an seiner Teilnehmer-Identität, nicht am Anzeigenamen – das Löschen seines eigenen Arguments nach einer Sicherheitsabfrage erlauben
- **FR-011**: System MUSS beim Löschen eines Arguments auch alle Zustimmungen zu diesem Argument entfernen
- **FR-012**: System MUSS das Löschen fremder Argumente verweigern und DARF KEIN Bearbeiten von Argumenten anbieten

**Zustimmen**

- **FR-013**: System MUSS Teilnehmern mit gesetztem Anzeigenamen erlauben, einem Argument mit einem einzigen Klick zuzustimmen; die Zustimmung wird ohne separaten Speichern-Schritt wirksam
- **FR-014**: System MUSS sicherstellen, dass jede Teilnehmer-Identität einem Argument höchstens einmal zustimmen kann – auch bei schnellen Mehrfachklicks oder gleichzeitigem Zustimmen aus mehreren geöffneten Tabs
- **FR-015**: System MUSS eine bestehende eigene Zustimmung durch erneuten Klick aufheben, wodurch sich der Zähler um 1 verringert
- **FR-016**: System MUSS dem Teilnehmer anzeigen, welchen Argumenten er selbst zugestimmt hat, auch nach dem Neuladen der Seite; der Zustand „von mir zugestimmt“ ist nicht nur an der Farbe erkennbar (z. B. „Zugestimmt ✓“ statt „Zustimmen“)
- **FR-017**: System MUSS Zustimmungen zu verschiedenen Argumenten unabhängig voneinander zählen – auch für Pro- und Contra-Argumente derselben Option und für eigene Argumente
- **FR-018**: System MUSS Schreiben, Zustimmen, Aufheben und Löschen ablehnen, wenn für diese Abstimmung kein Anzeigename oder keine Teilnehmer-Identität vorliegt (z. B. Browserdaten gelöscht, während die Seite noch offen war); dabei wird nichts gespeichert, und es erscheint ein Hinweis auf die Namenseingabe

**Aktualisierung und Fehlerverhalten**

- **FR-023**: System MUSS nach eigenen Aktionen Zähler, Markierung und Zusammenfassung sofort aktualisieren; andere Teilnehmer sehen Änderungen beim Neuladen, Echtzeit-Updates sind nicht erforderlich (analog 001/FR-014). Eigenes Zustimmen oder Aufheben verschiebt ein Argument NICHT – es bleibt bis zum Neuladen der Seite an seiner Stelle, damit man einen Verklicker an derselben Stelle rückgängig machen kann. Ein neues eigenes Argument erscheint am Ende seines Blocks
- **FR-024**: Solange ein Argument, eine Zustimmung, eine Aufhebung oder eine Löschung gespeichert wird, MUSS der betreffende Knopf gesperrt sein; weitere Klicks darauf werden ignoriert, ein Doppelklick erzeugt also höchstens ein Argument bzw. eine Zustimmungsänderung. Schlägt das Speichern fehl, MUSS das System wieder den gespeicherten Stand zeigen (Zähler, Markierung, Argument) und die Meldung „Speichern fehlgeschlagen. Bitte versuche es erneut.“ anzeigen; ein eingegebener Argumenttext bleibt samt Pro/Contra-Wahl im Feld. Wurde das Argument inzwischen gelöscht, erscheint statt einer Fehlermeldung der Hinweis „Dieses Argument wurde inzwischen gelöscht.“, und das Argument verschwindet aus der Liste

**Abgrenzung zum bestehenden Kern-Flow**

- **FR-019**: Argumente und Zustimmungen DÜRFEN das Ranking der Optionen (001/FR-013) und die Stimmen für Optionen NICHT verändern
- **FR-020**: Keine Bedienung im Argumentbereich DARF ein Häkchen einer Option setzen oder entfernen, noch nicht gespeicherte Häkchen zurücksetzen oder „Stimmen speichern“ auslösen. Das gilt für Auf- und Zuklappen, Pro/Contra wählen, Text eingeben, Absenden per Knopf oder Enter-Taste, Zustimmen, Aufheben, Löschen sowie Bestätigen oder Abbrechen der Sicherheitsabfrage
- **FR-021**: System DARF für Argumente und Zustimmungen KEINE E-Mail-Benachrichtigung verschicken
- **FR-022**: System MUSS die Funktionen dieses Dokuments auf Bildschirmbreiten ab 360px (wie 001/FR-016) vollständig bedienbar halten, ohne seitliches Verschieben der Seite, und die gesamte Oberfläche auf Deutsch bereitstellen (analog 001/FR-015)

### Key Entities *(include if feature involves data)*

- **Argument**: Eine Begründung für oder gegen genau eine Option; Attribute: Seite (Pro oder Contra), Text (1–300 Zeichen), Anzeigename des Verfassers, Teilnehmer-Identität des Verfassers (für das Löschrecht, nicht öffentlich angezeigt), Erstellungszeitpunkt (für die Sortierung bei Gleichstand). Gehört zu genau einer Option; wird eine Option entfernt, entfallen ihre Argumente.
- **Zustimmung**: Verknüpfung zwischen einer Teilnehmer-Identität und genau einem Argument; höchstens eine pro Teilnehmer und Argument; entfällt, wenn das Argument gelöscht oder die Zustimmung aufgehoben wird. Wer zugestimmt hat, wird nicht öffentlich angezeigt.
- **Teilnehmer-Identität (aus 001)**: Beim ersten Setzen des Anzeigenamens erzeugt das System je Abstimmung und Browser eine zufällige, nicht angezeigte Kennung (in 001 als Client-ID umgesetzt, siehe [001/data-model.md](../001-tricider-kern-flow/data-model.md)). Sie unterscheidet Personen mit gleichem Namen, bestimmt das Löschrecht und das „einmal zustimmen“ und wird unverändert wiederverwendet.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Ein Teilnehmer mit Namen kann vom Aufklappen der Argumente einer Option bis zum sichtbaren eigenen Argument in unter 30 Sekunden gelangen
- **SC-002**: Zustimmen und Aufheben erfordern jeweils genau einen Klick; der geänderte Zähler ist für den Klickenden in unter 1 Sekunde sichtbar
- **SC-003**: In 100 % der Fälle zählt pro Teilnehmer und Argument höchstens eine Zustimmung, auch bei 10 schnellen Klicks oder bei gleichzeitigem Zustimmen aus zwei geöffneten Tabs; der nach dem letzten Klick angezeigte Stand stimmt mit dem Stand nach dem Neuladen überein
- **SC-004**: 100 % der Argumentlisten sind beim Laden der Seite korrekt nach Zustimmungen (absteigend) und bei Gleichstand nach Alter sortiert, getrennt nach Pro- und Contra-Block
- **SC-005**: Bei einer Abstimmung mit 10 Optionen und je 10 Argumenten nimmt jede Option im eingeklappten Zustand nur eine zusätzliche Zeile für die Zusammenfassung ein, und auf einem 360px breiten Bildschirm entsteht kein seitliches Scrollen
- **SC-006**: Nach Einführung der Argumente bleiben Stimmenzahlen und Ranking aller bestehenden Abstimmungen unverändert, und alle Abnahmeszenarien aus 001 sind weiterhin erfüllt

## Assumptions

- Die Stammtisch-Gruppe verhält sich kooperativ; Moderation fremder Argumente (auch durch den Organisator) ist in diesem Umfang nicht nötig
- „Eine Person“ bedeutet – wie bei den Stimmen der bestehenden App – eine Teilnehmer-Identität pro Browser und Abstimmung; ein Geräte- oder Browserwechsel erzeugt eine neue Person
- 300 Zeichen reichen für ein prägnantes Argument; längere Diskussionen sind nicht Ziel der Funktion
- Die Sicherheitsabfrage beim Löschen schützt vor versehentlichem Löschen; ein Wiederherstellen gelöschter Argumente ist nicht vorgesehen
- Bestehende Abstimmungen erhalten keine Argumente automatisch (Anzeige siehe FR-001)
- Es gibt weiterhin keine Funktion zum Löschen von Optionen; die Regel „entfallen mit der Option“ betrifft nur künftige Erweiterungen
- Die bestehende E-Mail-Benachrichtigung beim Eintragen des Namens (v1.2) bleibt unverändert

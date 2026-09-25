# Feature Specification: Organisator-Rechte und Limits für Mitglieder

**Feature Branch**: `004-organisator-limits`

**Created**: 2026-09-25

**Status**: Draft

**Input**: User description: "Nur der Organisator kann beliebig viele Abstimmungen und Argumente anlegen. Die anderen Benutzer dürfen nur 8 Vorschläge zur Abstimmung machen. Und maximal 10 contra und 10 pro argumente pro Vorschlag abgeben."

## Geltungsbereich

Dieses Dokument erweitert [001-tricider-kern-flow](../001-tricider-kern-flow/spec.md) und [002-pro-contra-argumente](../002-pro-contra-argumente/spec.md) um eine Unterscheidung zwischen **Organisator** und **Mitgliedern** einer Abstimmung. Mitglieder bekommen Obergrenzen für eigene Vorschläge und Argumente, der Organisator nicht. Damit der Organisator erkannt werden kann, bekommt er einen **Admin-Link** (Backlog A4). Alle übrigen Regeln aus 001, 002 und [003-rechtliches](../003-rechtliches/spec.md) gelten unverändert.

"Vorschlag" meint in diesem Dokument eine Option innerhalb einer Abstimmung (001: "Option"). Eine neue Abstimmung anlegen darf weiterhin jeder; wer sie anlegt, ist ihr Organisator.

**Mit dem Nutzer abgestimmte Entscheidungen**:

1. Ein Mitglied darf **pro Person je Abstimmung höchstens 8 eigene Vorschläge** machen.
2. Ein Mitglied darf **pro Person je Vorschlag höchstens 10 Contra- und 10 Pro-Argumente** schreiben; gelöschte Argumente geben den Platz wieder frei.
3. Der Organisator wird über einen **geheimen Admin-Link** erkannt, der auf jedem Gerät funktioniert.
4. **Bestehende Abstimmungen** (angelegt vor dieser Änderung, ohne gespeicherten Organisator) bleiben **ohne Limits** wie bisher.
5. Die **Startvorschläge** beim Erstellen zählen nicht zum Limit.

**Gesetzte Standards** (dem Nutzer mitgeteilt, nicht einzeln entschieden):

1. "Pro Person" heißt pro Teilnehmer-Identität des Browsers, wie in 001/002 (Cookie löschen oder Gerät wechseln = neue Person, 001 Risiko 1).
2. Der Admin-Link wird direkt nach dem Erstellen und danach auf jedem Organisator-Gerät auf der Abstimmungsseite angezeigt, mit einem deutlichen Hinweis, ihn nicht zu teilen.
3. Wer den Admin-Link öffnet, bleibt auf diesem Gerät Organisator, bis er die Cookies löscht.
4. Der Organisator hat in diesem Dokument keine weiteren Sonderrechte (kein Löschen fremder Beiträge, kein Schließen).
5. Mitglieder sehen, wie viele Vorschläge und Argumente sie noch machen dürfen.

**Explizit NICHT Teil dieses Dokuments**: Abstimmung schließen (E2), Ergebnis als Text teilen (E3), Rate-Limiting (F4), Moderation oder Löschen fremder Vorschläge/Argumente durch den Organisator, Löschen eigener Vorschläge, neuen Admin-Link erzeugen oder alten sperren, mehrere Organisatoren, Limits für Stimmen oder Zustimmungen, nachträglich einen Organisator für bestehende Abstimmungen festlegen.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Organisator erhält Admin-Link und wird wiedererkannt (Priority: P1)

Der Organisator legt eine Abstimmung an. Danach sieht er neben dem Teilnahme-Link einen Admin-Link, den er für sich aufbewahrt. Öffnet er den Admin-Link später auf einem anderen Gerät, erkennt die App ihn dort ebenfalls als Organisator.

**Why this priority**: Ohne erkannten Organisator lässt sich nicht unterscheiden, für wen die Limits gelten. Diese Story ist die Voraussetzung für alle anderen.

**Independent Test**: Abstimmung anlegen, Admin-Link notieren, in einem zweiten Browser öffnen und prüfen, dass dort der Hinweis "Du bist Organisator" erscheint, während ein dritter Browser mit dem Teilnahme-Link ihn nicht sieht.

**Acceptance Scenarios**:

1. **Given** ein Besucher legt eine neue Abstimmung an, **When** die Abstimmungsseite erscheint, **Then** sieht er den Teilnahme-Link zum Teilen, darunter getrennt einen Admin-Link mit Kopier-Knopf und dem Hinweis, dass jeder mit diesem Link Organisator ist und er ihn nicht teilen, sondern für sich aufbewahren soll, sowie die Kennzeichnung "Du bist Organisator"
2. **Given** eine Abstimmung mit Admin-Link, **When** jemand den Admin-Link in einem anderen Browser öffnet, **Then** landet er auf der normalen Abstimmungsseite, gilt dort als Organisator und sieht Kennzeichnung und Admin-Link; die Adresszeile zeigt danach den normalen Teilnahme-Link
3. **Given** ein Mitglied öffnet die Abstimmung über den Teilnahme-Link, **When** die Seite lädt, **Then** sieht es weder den Admin-Link noch die Kennzeichnung "Du bist Organisator"
4. **Given** jemand öffnet einen Admin-Link mit richtigem Abstimmungs-Teil, aber falschem oder verändertem Geheimnis, **When** die Seite lädt, **Then** erhält er keine Organisator-Rechte und sieht die Meldung "Dieser Admin-Link ist ungültig." mit einem Verweis auf die normale Abstimmungsseite
5. **Given** der Organisator hat auf einem Gerät noch keinen Anzeigenamen gesetzt, **When** er die Abstimmung (über Admin-Link oder direkt nach dem Erstellen) öffnet, **Then** fragt die App wie in 001 zuerst nach dem Namen; Kennzeichnung und Admin-Link sind trotzdem schon sichtbar

---

### User Story 2 - Mitglieder dürfen höchstens 8 eigene Vorschläge machen (Priority: P1)

Ein Mitglied ergänzt Vorschläge. Es sieht, wie viele es noch machen darf. Nach dem achten eigenen Vorschlag kann es keine weiteren mehr hinzufügen. Der Organisator kann beliebig viele Vorschläge ergänzen.

**Why this priority**: Das ist der Kern des Wunsches – die Liste soll nicht durch einzelne Mitglieder überflutet werden.

**Independent Test**: Als Mitglied 8 Vorschläge ergänzen; der 9. wird abgelehnt. Als Organisator in derselben Abstimmung 9 oder mehr Vorschläge ergänzen; alle werden gespeichert.

**Acceptance Scenarios**:

1. **Given** ein Mitglied hat in dieser Abstimmung 3 eigene Vorschläge gemacht, **When** es die Seite ansieht, **Then** steht beim Eingabefeld "Du kannst noch 5 von 8 Vorschlägen machen."
2. **Given** ein Mitglied hat 7 eigene Vorschläge gemacht, **When** es einen weiteren gültigen Vorschlag hinzufügt, **Then** wird er gespeichert und das Eingabefeld wird durch den Hinweis "Du hast alle 8 Vorschläge gemacht." ersetzt
3. **Given** ein Mitglied hat 8 eigene Vorschläge gemacht, **When** es trotzdem einen weiteren Vorschlag absendet (z. B. aus einem zweiten offenen Tab), **Then** wird nichts gespeichert und die Meldung "Du hast bereits 8 Vorschläge gemacht – mehr sind nicht möglich." erscheint
4. **Given** der Organisator hat bereits 8 oder mehr Vorschläge ergänzt, **When** er einen weiteren gültigen Vorschlag hinzufügt, **Then** wird er gespeichert; beim Organisator erscheint kein Zähler
5. **Given** die Abstimmung wurde mit 5 Startvorschlägen angelegt, **When** ein Mitglied (oder der Organisator) die Seite ansieht, **Then** zählen diese 5 Startvorschläge für niemanden zum Limit

---

### User Story 3 - Mitglieder dürfen je Vorschlag höchstens 10 Contra- und 10 Pro-Argumente schreiben (Priority: P2)

Ein Mitglied schreibt Argumente zu einem Vorschlag. Je Seite (Contra/Pro) darf es pro Vorschlag höchstens 10 eigene Argumente haben. Löscht es eines, ist wieder Platz. Der Organisator ist nicht begrenzt.

**Why this priority**: Argumente sind schon heute auf 300 Zeichen begrenzt und stehen eingeklappt; eine Flut ist weniger störend als bei Vorschlägen. Trotzdem ausdrücklich gewünscht.

**Independent Test**: Als Mitglied unter einem Vorschlag 10 Contra-Argumente schreiben; das 11. Contra-Argument wird abgelehnt, ein Pro-Argument und ein Contra-Argument unter einem anderen Vorschlag gehen weiterhin. Ein eigenes Contra-Argument löschen; danach geht wieder eines.

**Acceptance Scenarios**:

1. **Given** ein Mitglied hat unter Vorschlag A 10 eigene Contra- und 2 eigene Pro-Argumente, **When** es die Argumente von A aufklappt, **Then** ist die Auswahl "Contra" gesperrt und ein Hinweis nennt, dass es hier noch 0 Contra- und 8 Pro-Argumente schreiben kann
2. **Given** ein Mitglied hat unter Vorschlag A 10 eigene Contra-Argumente, **When** es ein Contra-Argument unter Vorschlag B schreibt, **Then** wird es gespeichert (das Limit gilt je Vorschlag)
3. **Given** ein Mitglied hat unter Vorschlag A 10 eigene Contra-Argumente, **When** es eines davon löscht, **Then** kann es sofort wieder ein Contra-Argument unter A schreiben
4. **Given** ein Mitglied hat unter A 10 eigene Contra-Argumente, **When** es trotzdem ein weiteres Contra-Argument absendet (z. B. aus einem zweiten Tab), **Then** wird nichts gespeichert, die Meldung "Du hast hier bereits 10 Contra-Argumente geschrieben – mehr sind nicht möglich." erscheint, und der eingegebene Text bleibt stehen
5. **Given** der Organisator hat unter A bereits 10 Contra-Argumente, **When** er ein weiteres schreibt, **Then** wird es gespeichert; beim Organisator erscheint kein Hinweis auf Limits
6. **Given** ein Mitglied hat unter A 4 eigene Contra- und 0 Pro-Argumente, **When** es die Argumente von A aufklappt, **Then** steht beim Eingabefeld "Du kannst hier noch 6 Contra- und 10 Pro-Argumente schreiben."

---

### User Story 4 - Bestehende Abstimmungen bleiben unverändert (Priority: P2)

Abstimmungen, die vor dieser Änderung angelegt wurden, haben keinen gespeicherten Organisator. Dort gilt alles wie bisher: keine Limits, kein Admin-Link, keine Kennzeichnung.

**Why this priority**: Laufende Abstimmungen des Stammtischs dürfen durch die Änderung nicht plötzlich eingeschränkt werden.

**Independent Test**: Eine vor der Änderung angelegte Abstimmung öffnen, mehr als 8 Vorschläge und mehr als 10 Contra-Argumente je Vorschlag anlegen; alles wird gespeichert, es erscheinen weder Zähler noch Admin-Link.

**Acceptance Scenarios**:

1. **Given** eine Abstimmung ohne gespeicherten Organisator, **When** ein Teilnehmer die Seite öffnet, **Then** sieht er keine Zähler, keinen Admin-Link und keine Organisator-Kennzeichnung
2. **Given** eine Abstimmung ohne gespeicherten Organisator, **When** ein Teilnehmer seinen 9. Vorschlag oder sein 11. Contra-Argument unter einem Vorschlag absendet, **Then** wird es gespeichert

### Edge Cases

- **Admin-Link versehentlich geteilt**: Jeder, der ihn öffnet, wird Organisator und unterliegt keinen Limits. Das ist bekannt und wird über den Warnhinweis am Admin-Link abgefangen; Sperren oder Neu-Erzeugen ist nicht Teil dieses Dokuments.
- **Admin-Link verloren**: Solange noch ein Gerät als Organisator erkannt wird, kann der Admin-Link dort erneut angezeigt und kopiert werden. Sind alle Organisator-Geräte weg, ist der Organisator ein normales Mitglied; eine Wiederherstellung gibt es nicht.
- **Organisator öffnet den Teilnahme-Link auf einem fremden Gerät**: Dort ist er ein Mitglied mit Limits (001 Edge Case 7 bleibt für dieses Gerät gültig).
- **Organisator-Status geht auf einem Gerät verloren** (Cookies gelöscht): Vorschläge und Argumente, die er vorher auf diesem Gerät als Organisator gemacht hat, zählen nicht mit, wenn er dort als Mitglied mit neuer Teilnehmer-Identität weitermacht (Cookies löschen = neue Person).
- **Mitglied wird Organisator** (öffnet den Admin-Link auf seinem Gerät): Ab dann gilt kein Limit mehr für dieses Gerät.
- **Zwei Tabs gleichzeitig**: Die Limits werden beim Speichern geprüft, nicht nur in der Anzeige. Schickt jemand aus zwei Tabs praktisch gleichzeitig ab, darf das Limit um höchstens einen Beitrag überschritten werden (bekanntes Restrisiko, siehe Assumptions).
- **Vorschläge können nicht gelöscht werden** (001): Ein einmal gemachter Vorschlag bleibt im Limit.
- **Admin-Link einer unbekannten oder gelöschten Abstimmung**: Wie 001 Edge Case 4 – "Abstimmung nicht gefunden".
- **Admin-Link einer bestehenden Abstimmung ohne Organisator**: Gilt als ungültiger Admin-Link (siehe US1/AC4).
- **Link-Vorschau in Messengern** (Messenger ruft den Admin-Link zur Vorschau selbst ab): Gibt keinem Menschen Rechte; nur der Browser, der den Link öffnet, wird Organisator.

## Requirements *(mandatory)*

### Functional Requirements

**Organisator und Admin-Link**

- **FR-001**: Das System MUSS beim Anlegen einer Abstimmung einen geheimen Admin-Schlüssel erzeugen, der mindestens so schwer zu erraten ist wie der Teilnahme-Token (001/FR-003), und daraus einen Admin-Link bilden, der Teilnahme-Token und Admin-Schlüssel enthält
- **FR-002**: Das System DARF den Admin-Schlüssel NICHT im Klartext speichern oder an Mitglieder ausliefern; gespeichert wird nur ein nicht umkehrbarer Fingerabdruck, mit dem sich ein vorgelegter Schlüssel prüfen lässt
- **FR-003**: Das System MUSS den Browser, in dem die Abstimmung angelegt wurde, sofort als Organisator dieser Abstimmung merken
- **FR-004**: Das System MUSS einen Browser als Organisator merken, wenn dort ein gültiger Admin-Link geöffnet wird, und anschließend auf den normalen Teilnahme-Link weiterleiten, sodass der Admin-Schlüssel nicht in der Adresszeile stehen bleibt
- **FR-005**: Bei einem Admin-Link mit falschem Schlüssel, oder für eine Abstimmung ohne gespeicherten Organisator, MUSS das System die Meldung "Dieser Admin-Link ist ungültig." mit einem Verweis auf die Abstimmungsseite anzeigen und keine Rechte vergeben
- **FR-006**: Das System MUSS den Organisator-Status bei jedem Aufruf und jeder Aktion neu gegen den gespeicherten Fingerabdruck prüfen; ein manipulierter Organisator-Vermerk im Browser darf keine Rechte verschaffen
- **FR-007**: Das System MUSS einem als Organisator erkannten Browser auf der Abstimmungsseite die Kennzeichnung "Du bist Organisator" sowie den Admin-Link mit Kopier-Knopf zeigen, getrennt vom Teilnahme-Link und mit dem Hinweis: "Mit diesem Link bist du auf jedem Gerät Organisator. Teile ihn nicht – nur den Teilnahme-Link oben."
- **FR-008**: Das System DARF Mitgliedern weder den Admin-Link noch die Organisator-Kennzeichnung zeigen

**Limits für Mitglieder**

- **FR-009**: In Abstimmungen mit gespeichertem Organisator MUSS das System jedem Mitglied (jede Teilnehmer-Identität, die nicht als Organisator erkannt ist) höchstens 8 eigene Vorschläge je Abstimmung erlauben. Gezählt werden alle Vorschläge, die diese Teilnehmer-Identität in dieser Abstimmung angelegt hat
- **FR-010**: Startvorschläge aus dem Erstellen einer Abstimmung DÜRFEN für niemanden zum Limit zählen
- **FR-011**: In Abstimmungen mit gespeichertem Organisator MUSS das System jedem Mitglied je Vorschlag höchstens 10 eigene Contra-Argumente und höchstens 10 eigene Pro-Argumente erlauben. Gezählt werden die aktuell vorhandenen eigenen Argumente; gelöschte zählen nicht
- **FR-012**: Das System MUSS die Limits beim Speichern prüfen (nicht nur in der Anzeige) und Beiträge über dem Limit ablehnen, ohne sie zu speichern
- **FR-013**: Der Organisator DARF keinen Limits unterliegen – weder bei Vorschlägen noch bei Argumenten
- **FR-014**: In Abstimmungen ohne gespeicherten Organisator (vor dieser Änderung angelegt) DÜRFEN keine Limits gelten; Anzeige und Verhalten bleiben wie bisher

**Anzeige der Limits**

- **FR-015**: Das System MUSS einem Mitglied beim Eingabefeld für Vorschläge die verbleibende Anzahl zeigen ("Du kannst noch {n} von 8 Vorschlägen machen."). Bei 0 verbleibenden ersetzt der Hinweis "Du hast alle 8 Vorschläge gemacht." das Eingabefeld
- **FR-016**: Das System MUSS einem Mitglied im aufgeklappten Argumentbereich eines Vorschlags die verbleibenden Contra- und Pro-Argumente zeigen ("Du kannst hier noch {c} Contra- und {p} Pro-Argumente schreiben.") und die Auswahl einer Seite sperren, deren Limit erreicht ist. Sind beide Seiten erreicht, ersetzt der Hinweis "Du hast hier alle 10 Contra- und 10 Pro-Argumente geschrieben." das Eingabefeld
- **FR-017**: Die verbleibenden Argumente MÜSSEN sich direkt nach dem eigenen Schreiben oder Löschen eines Arguments aktualisieren, ohne Neuladen; die verbleibenden Vorschläge spätestens mit dem Neuladen nach dem Hinzufügen (wie die Vorschlagsliste selbst, 001/FR-008)
- **FR-018**: Lehnt das System einen Beitrag wegen des Limits ab, MUSS es eine verständliche Meldung zeigen – "Du hast bereits 8 Vorschläge gemacht – mehr sind nicht möglich." bzw. "Du hast hier bereits 10 {Contra|Pro}-Argumente geschrieben – mehr sind nicht möglich." – und eingegebenen Text sowie die Seitenwahl erhalten
- **FR-019**: Beim Organisator DÜRFEN keine Zähler oder Limit-Hinweise erscheinen

**Datenschutz**

- **FR-020**: Die Datenschutzerklärung (003) MUSS um den neuen, technisch notwendigen Organisator-Vermerk im Browser ergänzt werden und darauf hinweisen, dass eigene Vorschläge jetzt ebenfalls der zufälligen Teilnehmer-Kennung zugeordnet werden

### Key Entities

- **Abstimmung** (erweitert): zusätzlich der Fingerabdruck des Admin-Schlüssels; leer bei Abstimmungen, die vor dieser Änderung angelegt wurden (= "ohne gespeicherten Organisator", keine Limits)
- **Vorschlag / Option** (erweitert): zusätzlich die Teilnehmer-Identität der Person, die ihn angelegt hat; leer bei Startvorschlägen und bei Vorschlägen aus der Zeit vor dieser Änderung
- **Organisator-Vermerk**: im Browser gespeicherter Nachweis, dass dieser Browser den Admin-Link kennt; gilt je Abstimmung
- **Argument** (unverändert): trägt bereits die Teilnehmer-Identität des Verfassers und die Seite (Contra/Pro), daraus werden die Argument-Limits gezählt

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In 100 % der Versuche lehnt das System den 9. eigenen Vorschlag eines Mitglieds und das 11. eigene Argument einer Seite je Vorschlag ab, auch wenn es aus einem zweiten, schon länger offenen Tab abgeschickt wird
- **SC-002**: Der Organisator kann in einer Abstimmung mindestens 20 Vorschläge und je Vorschlag mindestens 20 Argumente pro Seite anlegen, ohne eine Limit-Meldung zu sehen
- **SC-003**: Ein Organisator, der den Admin-Link auf einem zweiten Gerät öffnet, wird dort beim ersten Aufruf ohne weitere Schritte als Organisator erkannt
- **SC-004**: Kein Mitglied kann aus dem, was die App ihm anzeigt oder ausliefert, den Admin-Link ableiten
- **SC-005**: In bestehenden Abstimmungen ändert sich nach der Einführung nichts: dieselben Beiträge, die vorher möglich waren, bleiben möglich, und es erscheinen keine neuen Hinweise
- **SC-006**: Ein Mitglied sieht vor jedem Beitrag, wie viele Vorschläge bzw. Argumente es noch machen darf, und die Anzeige stimmt nach jedem eigenen Beitrag oder Löschen

## Assumptions

- Die Teilnahme bleibt ohne Login; "Person" ist die Teilnehmer-Identität des Browsers wie in 001/002. Wer Cookies löscht oder das Gerät wechselt, bekommt neue Kontingente (001 Risiko 1, bewusst akzeptiert).
- Wie bisher sind die Schreibwege der Datenbank für die öffentliche App offen und die fachlichen Regeln werden serverseitig in der App durchgesetzt (002 research.md Punkt 7). Wer die App umgeht, kann die Limits umgehen – das ist dasselbe bekannte Restrisiko wie bisher und wird mit Rate-Limiting (F4) angegangen.
- Gleichzeitiges Absenden aus zwei Tabs darf das Limit um höchstens einen Beitrag überschreiten; für eine kooperative Stammtisch-Gruppe ist das vertretbar.
- Der Admin-Link hat die Form `https://<domain>/poll/{token}/admin/{admin-schlüssel}`.
- Der Organisator-Vermerk im Browser läuft wie die übrigen Cookies nach 1 Jahr ab; Abstimmungen werden ohnehin nach 6 Monaten gelöscht (003).
- Die E-Mail-Benachrichtigung an den Betreiber (003) bleibt unverändert; der Admin-Link wird nicht verschickt.
- Die Datenbank-Änderung wird vor dem Veröffentlichen des neuen Codes eingespielt.

# Feature Specification: Missbrauchsschutz (Rate-Limiting und gesperrter Datenbankzugang)

**Feature Branch**: `005-missbrauchsschutz`

**Created**: 2026-09-25

**Status**: Draft

**Input**: User description: "Dann mache als nächstes F4." (Backlog F4: Rate-Limiting). Mit dem Nutzer geklärt: "Bremse + Schloss" und Grenzen "Normal".

## Geltungsbereich

Dieses Dokument setzt Backlog-Punkt **F4** um und schließt die bekannte Lücke aus [002](../002-pro-contra-argumente/spec.md) (research.md Punkt 7) und [004](../004-organisator-limits/spec.md) (Assumptions): Wer die App umgeht, konnte bisher mit dem öffentlichen Schlüssel direkt in die Datenbank schreiben und lesen, also beliebig viele Einträge anlegen, alle Limits umgehen und die Liste aller Abstimmungen samt Links abrufen.

**Mit dem Nutzer abgestimmte Entscheidungen**:

1. **Bremse**: Pro IP-Adresse gelten Obergrenzen für Aktionen in kurzer Zeit.
2. **Schloss**: Die Datenbank beantwortet nur noch Anfragen der App selbst. Direkte Zugriffe von außen mit dem öffentlichen Schlüssel werden abgewiesen, lesend wie schreibend.
3. **Grenzen "Normal"**: höchstens **5 neue Abstimmungen pro Stunde** und höchstens **30 Einträge pro Minute** je IP-Adresse. Einträge sind Namen setzen, Vorschlag hinzufügen, Stimmen speichern, Argument schreiben, Zustimmen/Aufheben und Argument löschen.

**Gesetzte Standards** (dem Nutzer mitgeteilt, nicht einzeln entschieden):

1. Die IP-Adresse wird nicht im Klartext gespeichert, sondern nur als nicht umkehrbarer Fingerabdruck, und nach spätestens 2 Stunden gelöscht.
2. Fällt die Zählung aus technischen Gründen aus, wird die Aktion **zugelassen** (die Bremse darf die App nicht lahmlegen); das Schloss bleibt davon unberührt.
3. Das Öffnen von Seiten (Lesen) wird nicht gebremst, nur Aktionen.
4. Die Grenzen gelten für alle gleich, auch für den Organisator.

**Explizit NICHT Teil dieses Dokuments**: CAPTCHA, Sperrlisten, Konten/Login, Schutz gegen verteilte Angriffe über viele IP-Adressen (dafür wäre die Firewall des Hosters zuständig), Abstimmung schließen (E2), Ergebnis teilen (E3).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Datenbank nur noch über die App erreichbar (Priority: P1)

Jemand kennt den öffentlichen Schlüssel der App (er steht im ausgelieferten JavaScript) und versucht, direkt in der Datenbank Abstimmungen aufzulisten oder massenhaft Vorschläge einzutragen. Das schlägt fehl. Über die App funktioniert alles wie bisher.

**Why this priority**: Ohne Schloss lässt sich jede Bremse und jedes Limit aus 004 umgehen. Außerdem sind heute alle Abstimmungs-Links für jeden abrufbar, obwohl der Link das Einzige ist, was eine Abstimmung schützt.

**Independent Test**: Mit dem öffentlichen Schlüssel direkt an die Datenbank-Schnittstelle: Liste der Abstimmungen abfragen → leer; Vorschlag einfügen → abgewiesen. Danach über die App eine Abstimmung anlegen, Namen setzen, Vorschlag, Stimme, Argument, Zustimmung → alles funktioniert.

**Acceptance Scenarios**:

1. **Given** das Schloss ist aktiv, **When** jemand mit dem öffentlichen Schlüssel direkt Abstimmungen, Vorschläge, Stimmen, Argumente oder Zustimmungen abfragt, **Then** erhält er keine Daten
2. **Given** das Schloss ist aktiv, **When** jemand mit dem öffentlichen Schlüssel direkt etwas einfügen oder löschen will, **Then** wird es abgewiesen und nichts verändert
3. **Given** das Schloss ist aktiv, **When** Teilnehmer die App normal benutzen (alle Abläufe aus 001–004), **Then** funktioniert alles wie vorher
4. **Given** das Schloss ist aktiv, **When** der nächtliche Löschlauf für abgelaufene Abstimmungen (003) läuft, **Then** löscht er weiterhin

---

### User Story 2 - Bremse gegen massenhafte Einträge (Priority: P1)

Jemand schickt über die App in kurzer Zeit sehr viele Aktionen, zum Beispiel mit einem Skript oder indem er immer wieder die Cookies löscht. Nach 30 Einträgen innerhalb einer Minute werden weitere für kurze Zeit abgelehnt, mit einer verständlichen Meldung. Wer normal mitmacht, merkt nichts.

**Why this priority**: Das ist der eigentliche Punkt F4. Die Limits aus 004 gelten pro Browser und lassen sich durch Cookie-Löschen zurücksetzen, die Bremse pro IP-Adresse nicht.

**Independent Test**: Von einer IP-Adresse aus innerhalb einer Minute 31 Einträge machen → der 31. wird mit der Meldung abgelehnt; nach Ablauf der Minute geht es wieder.

**Acceptance Scenarios**:

1. **Given** von einer IP-Adresse wurden in der letzten Minute 30 Einträge gemacht, **When** ein weiterer Eintrag abgeschickt wird, **Then** wird nichts gespeichert und die Meldung "Zu viele Aktionen in kurzer Zeit. Bitte warte einen Moment und versuche es erneut." erscheint; eingegebener Text bleibt stehen
2. **Given** die Bremse hat gegriffen, **When** eine Minute seit dem ältesten gezählten Eintrag vergangen ist, **Then** werden neue Einträge wieder angenommen
3. **Given** jemand löscht zwischen den Einträgen seine Cookies, **When** er weitere Einträge macht, **Then** zählen sie weiter zur selben IP-Adresse
4. **Given** zwei Personen mit unterschiedlicher IP-Adresse, **When** die eine die Bremse auslöst, **Then** kann die andere normal weitermachen
5. **Given** eine Zustimmung wird von der Bremse abgelehnt, **When** die Meldung erscheint, **Then** springt die Anzeige auf den gespeicherten Stand zurück (wie bei anderen Fehlern, 002/FR-024)

---

### User Story 3 - Begrenzte Anzahl neuer Abstimmungen (Priority: P2)

Von einer IP-Adresse aus lassen sich höchstens 5 Abstimmungen pro Stunde anlegen. Wer mehr will, bekommt eine Meldung und kann es später erneut versuchen.

**Why this priority**: Neue Abstimmungen erzeugen jeweils neue Organisator-Rechte ohne Limits. Ohne diese Grenze ließe sich die Bremse für Vorschläge über viele neue Abstimmungen umgehen. Für den Stammtisch sind 5 pro Stunde mehr als genug.

**Independent Test**: Von einer IP-Adresse aus 6 Abstimmungen in einer Stunde anlegen → die 6. wird abgelehnt, die eingegebenen Daten bleiben im Formular.

**Acceptance Scenarios**:

1. **Given** von einer IP-Adresse wurden in der letzten Stunde 5 Abstimmungen angelegt, **When** eine weitere angelegt werden soll, **Then** wird keine angelegt und die Meldung "Du hast in der letzten Stunde schon 5 Abstimmungen erstellt. Bitte versuche es später noch einmal." erscheint
2. **Given** die Grenze ist erreicht, **When** eine Stunde seit der ältesten gezählten Abstimmung vergangen ist, **Then** geht es wieder

### Edge Cases

- **Viele Personen im selben WLAN** (gleiche IP-Adresse, z. B. im Vereinsheim): Sie teilen sich die 30 Einträge pro Minute. Bei normaler Nutzung (Namen setzen, abstimmen, ein paar Vorschläge) reicht das; wird es knapp, lassen sich die Grenzen zentral anpassen (siehe Assumptions).
- **Zählung fällt aus** (Datenbank kurz nicht erreichbar): Die Aktion wird zugelassen, der Fehler wird protokolliert.
- **IP-Adresse nicht ermittelbar** (lokale Entwicklung): Alle Anfragen zählen zu einer gemeinsamen Kennung "unbekannt".
- **Doppelklick / gleichzeitige Anfragen**: Die Zählung ist atomar, gleichzeitige Anfragen können die Grenze nicht überschreiten.
- **Geheimer Schlüssel fehlt oder ist falsch** (Fehlkonfiguration): Die App kann nicht mehr auf die Datenbank zugreifen und zeigt "Abstimmung nicht gefunden" bzw. Speicherfehler. Wird beim Veröffentlichen geprüft (plan.md → Deployment-Reihenfolge).
- **Admin-Link öffnen** und **Seiten ansehen** zählen nicht zur Bremse.

## Requirements *(mandatory)*

### Functional Requirements

**Schloss**

- **FR-001**: Die Datenbank DARF Anfragen mit dem öffentlichen Schlüssel ohne den geheimen App-Schlüssel weder Daten der Abstimmungen, Vorschläge, Stimmen, Argumente und Zustimmungen liefern noch Änderungen daran erlauben
- **FR-002**: Der geheime App-Schlüssel DARF nur auf dem Server liegen (nie im Browser, nie im Repository) und in der Datenbank nur als nicht umkehrbarer Fingerabdruck gespeichert sein
- **FR-003**: Alle bestehenden Abläufe aus 001–004 MÜSSEN mit aktivem Schloss unverändert funktionieren, einschließlich des automatischen Löschlaufs (003)
- **FR-004**: Die Einführung MUSS ohne Ausfall der Online-App möglich sein: erst Datenbank-Funktionen und Schlüssel, dann Code, dann das Schloss

**Bremse**

- **FR-005**: Das System MUSS je IP-Adresse höchstens 5 neue Abstimmungen in einem gleitenden Zeitraum von 60 Minuten zulassen
- **FR-006**: Das System MUSS je IP-Adresse höchstens 30 Einträge in einem gleitenden Zeitraum von 60 Sekunden zulassen. Einträge sind: Namen setzen, Vorschlag hinzufügen, Stimmen speichern (ein Speichern = ein Eintrag), Argument schreiben, Zustimmung setzen oder aufheben, Argument löschen
- **FR-007**: Die Zählung MUSS serverseitig und atomar erfolgen, sodass gleichzeitige Anfragen die Grenze nicht überschreiten
- **FR-008**: Abgelehnte Aktionen DÜRFEN nichts speichern und MÜSSEN die Meldung aus US2/AC1 bzw. US3/AC1 zeigen; eingegebene Texte und Auswahlen bleiben erhalten
- **FR-009**: Fällt die Zählung technisch aus, MUSS die Aktion zugelassen und der Fehler serverseitig protokolliert werden
- **FR-010**: Seitenaufrufe und das Öffnen des Admin-Links DÜRFEN nicht gezählt werden
- **FR-011**: Die Grenzwerte MÜSSEN an einer zentralen Stelle änderbar sein

**Datenschutz**

- **FR-012**: Die IP-Adresse DARF für die Bremse nur als nicht umkehrbarer, mit dem geheimen App-Schlüssel gebildeter Fingerabdruck gespeichert werden und MUSS nach spätestens 2 Stunden gelöscht sein
- **FR-013**: Die Datenschutzerklärung MUSS die Verarbeitung (Zweck Missbrauchsschutz, Rechtsgrundlage berechtigtes Interesse, Speicherdauer) nennen

### Key Entities

- **App-Schlüssel**: geheimer Wert, nur auf dem Server; die Datenbank kennt nur seinen Fingerabdruck und lässt nur Anfragen zu, die ihn mitschicken
- **Zähl-Eintrag**: Art der Aktion (neue Abstimmung / Eintrag), Fingerabdruck der IP-Adresse, Zeitpunkt; wird nach Ablauf gelöscht

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100 % der direkten Lese- und Schreibversuche mit dem öffentlichen Schlüssel ohne App-Schlüssel liefern keine Daten bzw. werden abgewiesen
- **SC-002**: Alle Browser-Testszenarien aus 001–004 laufen mit aktivem Schloss ohne Fehler durch
- **SC-003**: Der 31. Eintrag innerhalb einer Minute und die 6. Abstimmung innerhalb einer Stunde von derselben IP-Adresse werden in 100 % der Versuche abgelehnt, auch bei gleichzeitigem Absenden
- **SC-004**: Eine Person mit normaler Nutzung (bis 10 Einträge pro Minute) sieht nie eine Bremsen-Meldung
- **SC-005**: Kein Zähl-Eintrag ist älter als 2 Stunden

## Assumptions

- Der Hoster (Vercel) liefert die echte IP-Adresse des Besuchers in einem vertrauenswürdigen Kopfeintrag, den Besucher nicht fälschen können.
- Die Grenzwerte stehen zentral in der App (`lib/limits.ts`) und lassen sich bei Bedarf ändern (z. B. wenn viele im selben WLAN sitzen).
- Der geheime App-Schlüssel wird als geschützte Umgebungsvariable beim Hoster hinterlegt; lokal steht er in `.env.local` (nicht im Repository).
- Integrationstests gegen eine lokale Datenbank brauchen denselben Schlüssel (Umgebungsvariable).

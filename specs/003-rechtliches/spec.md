# Feature Specification: Rechtliches – Impressum und Datenschutz

**Feature Branch**: `003-rechtliches`

**Created**: 2026-09-24

**Status**: Draft

**Input**: User description: "Setze Slice F Rechtliches um." – MVP-Backlog Activity F: F1 Impressum, F2 Datenschutz; laut [001](../001-tricider-kern-flow/spec.md) Blocker vor echtem öffentlichem Betrieb.

## Geltungsbereich

Dieses Dokument macht die App rechtlich vorzeigbar für den öffentlichen Betrieb: Impressum, Datenschutzerklärung, Hinweise an den Stellen, an denen personenbezogene Daten eingegeben werden, eine feste Speicherdauer und eine Verarbeitung möglichst nah an der EU.

**Mit dem Nutzer abgestimmte Entscheidungen**:

1. **Betreiber** (Verantwortlicher, Anbieter): Privatperson Jürgen Schmidt, Eberlestr. 3, 86157 Augsburg, E-Mail schmidt@schmidtschmidt.de.
2. **Speicherdauer**: Abstimmungen werden samt aller zugehörigen Daten **6 Monate nach Erstellung automatisch gelöscht**.
3. **Hinweis beim Eintragen des Namens** (und beim Erstellen einer Abstimmung) mit Link zur Datenschutzerklärung.
4. **Serverseitige Verarbeitung in Frankfurt** statt in den USA. Die Datenbank liegt in London (Vereinigtes Königreich).

**Hinweis**: Die Texte werden nach bestem Wissen passend zur tatsächlichen Verarbeitung der App erstellt. Sie ersetzen keine Rechtsberatung.

**Explizit NICHT Teil dieses Dokuments**: Cookie-Banner (es werden nur technisch notwendige Cookies gesetzt), Nutzungsbedingungen/AGB, Löschfunktion für einzelne Teilnehmer in der Oberfläche (Löschwünsche laufen über die E-Mail des Betreibers), Umzug der Datenbank in die EU, Abschluss der Verträge zur Auftragsverarbeitung mit den Dienstleistern (Aufgabe des Betreibers, siehe Assumptions).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Impressum und Datenschutz jederzeit erreichen (Priority: P1)

Ein Besucher – ob auf der Startseite, in einer Abstimmung oder noch vor der Namensabfrage – findet am Seitenende Links zu Impressum und Datenschutzerklärung und kann dort nachlesen, wer die App betreibt und was mit seinen Daten passiert.

**Why this priority**: Anbieterkennzeichnung und Datenschutzinformation müssen leicht erkennbar und ständig verfügbar sein; ohne sie ist kein öffentlicher Betrieb möglich (Blocker laut Backlog).

**Independent Test**: Kann vollständig getestet werden, indem man jede Seite der App öffnet, am Seitenende auf „Impressum“ und „Datenschutz“ klickt und prüft, dass die Seiten die geforderten Angaben enthalten.

**Acceptance Scenarios**:

1. **Given** ein Besucher ist auf der Startseite, einer Abstimmung (mit oder ohne gesetzten Namen) oder der Fehlerseite „Abstimmung nicht gefunden“, **When** er zum Seitenende scrollt, **Then** sieht er Links „Impressum“ und „Datenschutz“
2. **Given** ein Besucher klickt auf „Impressum“, **Then** sieht er Name, ladungsfähige Anschrift und E-Mail-Adresse des Betreibers, und die E-Mail-Adresse ist anklickbar
3. **Given** ein Besucher klickt auf „Datenschutz“, **Then** sieht er eine Datenschutzerklärung mit allen Pflichtangaben aus FR-005 bis FR-013
4. **Given** ein Besucher ist auf Impressum oder Datenschutz, **When** er zurück zur App will, **Then** führt ein Link zur Startseite zurück, und der Link zur jeweils anderen Rechtsseite ist ebenfalls vorhanden
5. **Given** ein Besucher nutzt ein Handy mit 360px Breite, **Then** sind beide Seiten ohne seitliches Scrollen lesbar

---

### User Story 2 - Beim Eingeben von Daten informiert werden (Priority: P1)

Wer seinen Namen für eine Abstimmung eingibt oder eine Abstimmung erstellt, sieht direkt am Formular, dass der Name gespeichert und für andere sichtbar ist und – beim Eintragen – der Betreiber per E-Mail informiert wird, mit Link zur Datenschutzerklärung.

**Why this priority**: Die Information muss zum Zeitpunkt der Erhebung erfolgen (Art. 13 DSGVO). Die E-Mail an den Betreiber ist für Teilnehmende sonst nicht erkennbar.

**Independent Test**: Kann getestet werden, indem man eine Abstimmung ohne gesetzten Namen öffnet bzw. die Startseite aufruft und prüft, dass unter dem Namensfeld der Hinweis mit funktionierendem Link steht.

**Acceptance Scenarios**:

1. **Given** ein Besucher hat für eine Abstimmung noch keinen Namen gesetzt, **When** die Namensabfrage erscheint, **Then** steht darunter: der Name wird gespeichert, ist für alle Teilnehmenden mit dem Link sichtbar, der Betreiber erhält eine E-Mail mit Name und Uhrzeit, ein Pseudonym ist möglich – mit Link „Datenschutz“
2. **Given** ein Organisator ist auf der Startseite, **When** er das Formular „Neue Abstimmung erstellen“ sieht, **Then** steht beim Absenden-Knopf ein Hinweis, dass Titel, Optionen und Name gespeichert und für alle mit dem Link sichtbar sind und die Abstimmung nach 6 Monaten automatisch gelöscht wird – mit Link „Datenschutz“
3. **Given** der Besucher klickt im Hinweis auf „Datenschutz“, **Then** öffnet sich die Datenschutzerklärung, ohne dass bereits eingegebene Formulardaten verloren gehen (Öffnen in neuem Tab)

---

### User Story 3 - Automatische Löschung nach 6 Monaten (Priority: P2)

Abstimmungen verschwinden 6 Monate nach ihrer Erstellung automatisch mitsamt Optionen, Stimmen, Argumenten und Zustimmungen. Danach führt der Link zur Meldung „Abstimmung nicht gefunden“.

**Why this priority**: Die Datenschutzerklärung nennt eine feste Speicherdauer; sie muss tatsächlich eingehalten werden. Für den Betrieb der nächsten Monate ist sie aber weniger dringend als Story 1 und 2.

**Independent Test**: Kann getestet werden, indem eine Test-Abstimmung mit einem Erstellungszeitpunkt älter als 6 Monate angelegt, die Löschroutine ausgeführt und geprüft wird, dass sie samt aller zugehörigen Daten verschwunden ist, während eine jüngere Test-Abstimmung erhalten bleibt.

**Acceptance Scenarios**:

1. **Given** eine Abstimmung wurde vor mehr als 6 Monaten erstellt, **When** die tägliche Löschung läuft, **Then** sind die Abstimmung und alle zugehörigen Optionen, Stimmen, Argumente und Zustimmungen gelöscht
2. **Given** eine Abstimmung ist jünger als 6 Monate, **When** die Löschung läuft, **Then** bleibt sie unverändert erhalten
3. **Given** eine Abstimmung wurde gelöscht, **When** jemand ihren Link öffnet, **Then** erscheint „Abstimmung nicht gefunden“

---

### User Story 4 - Verarbeitung nahe der EU (Priority: P3)

Die serverseitige Verarbeitung der App (Seitenaufbau, Speichern, E-Mail-Auslösung) läuft in Frankfurt am Main statt in den USA, damit personenbezogene Daten auf dem Weg zur Datenbank in London die USA nicht durchlaufen.

**Why this priority**: Verbessert Datenschutz und Antwortzeit, ist aber keine Voraussetzung dafür, dass Impressum und Datenschutz korrekt sind – die Datenschutzerklärung beschreibt den dann gültigen Stand.

**Independent Test**: Kann getestet werden, indem nach der Umstellung die Angabe der Verarbeitungsregion der laufenden Version geprüft wird.

**Acceptance Scenarios**:

1. **Given** die neue Version ist veröffentlicht, **Then** weist die Hosting-Plattform Frankfurt als Region der serverseitigen Verarbeitung aus
2. **Given** die Umstellung ist erfolgt, **Then** funktionieren Erstellen, Eintragen, Abstimmen, Argumente und die E-Mail-Benachrichtigung unverändert

---

### Edge Cases

- **Aufruf der Rechtsseiten ohne jede Abstimmung**: Impressum und Datenschutz sind ohne Link, ohne Namen und ohne Cookies erreichbar und setzen selbst keine Cookies.
- **Abstimmung wird während der Nutzung gelöscht** (Ablauf der 6 Monate): Der nächste Seitenaufruf zeigt „Abstimmung nicht gefunden“; bereits offene Seiten melden beim nächsten Speichern einen Fehler statt abzustürzen (bestehendes Verhalten).
- **Cookies im Browser bleiben länger als die Abstimmung**: Cookies einer gelöschten Abstimmung laufen nach spätestens 1 Jahr ab und enthalten nur Name und Zufallskennung; die Datenschutzerklärung weist darauf hin, dass man sie im Browser löschen kann.
- **Ausfall der täglichen Löschung**: Fällt ein Durchlauf aus, holt der nächste Durchlauf alle überfälligen Abstimmungen nach (Löschkriterium ist das Alter, nicht der Tag).
- **Sehr lange Rechtstexte auf dem Handy**: Überschriften gliedern den Text; Links und E-Mail-Adressen brechen um und verschieben die Seite nicht seitlich.

## Requirements *(mandatory)*

### Functional Requirements

**Erreichbarkeit**

- **FR-001**: System MUSS auf jeder Seite der App (Startseite, Abstimmung inkl. Namensabfrage, Fehlerseite, Impressum, Datenschutz) am Seitenende Links „Impressum“ und „Datenschutz“ anzeigen
- **FR-002**: System MUSS Impressum und Datenschutzerklärung unter festen, sprechenden Adressen bereitstellen, die ohne Anmeldung, ohne Abstimmungslink und ohne Cookies erreichbar sind

**Impressum**

- **FR-003**: Das Impressum MUSS enthalten: vollständigen Namen „Jürgen Schmidt“, ladungsfähige Anschrift „Eberlestr. 3, 86157 Augsburg“, E-Mail-Adresse „schmidt@schmidtschmidt.de“ (als anklickbarer Mail-Link) sowie den Hinweis, dass Inhalte der Abstimmungen (Titel, Optionen, Argumente) von den Teilnehmenden stammen
- **FR-004**: Das Impressum MUSS auf die Datenschutzerklärung verweisen

**Datenschutzerklärung** (Art. 13 DSGVO)

- **FR-005**: Die Datenschutzerklärung MUSS den Verantwortlichen mit Name, Anschrift und E-Mail nennen (identisch mit dem Impressum)
- **FR-006**: Sie MUSS je Verarbeitung Zweck, Rechtsgrundlage und Speicherdauer nennen, mindestens für: (a) Aufruf der Seiten (technische Zugriffsdaten beim Hosting-Anbieter), (b) Anzeigename und Teilnehmer-Kennung in Cookies, (c) Inhalte einer Abstimmung (Titel, Optionen, Argumente, jeweils mit Anzeigename), (d) Stimmen und Zustimmungen, (e) E-Mail-Benachrichtigung an den Betreiber mit Name, Uhrzeit, Abstimmungstitel und Link
- **FR-007**: Sie MUSS die Cookies einzeln beschreiben: Name bzw. Muster, Inhalt (Anzeigename bzw. zufällige Kennung), Zweck, Laufzeit (1 Jahr), und dass sie technisch notwendig sind und daher keine Einwilligung erfordern
- **FR-008**: Sie MUSS erklären, wer welche Daten sieht: Anzeigenamen bei Optionen und Argumenten sind für alle mit dem Link sichtbar; bei Stimmen und Zustimmungen wird nur die Anzahl angezeigt; der Betreiber erhält beim Eintragen eine E-Mail
- **FR-009**: Sie MUSS alle Empfänger bzw. Auftragsverarbeiter mit Sitz und Verarbeitungsort nennen: Hosting (Verarbeitung in Frankfurt am Main, Anbieter mit Sitz in den USA), Datenbank (Speicherort London, Vereinigtes Königreich; Anbieter mit Sitz in den USA), E-Mail-Versand (USA) – jeweils mit Grundlage der Übermittlung in Drittländer (Angemessenheitsbeschluss für das Vereinigte Königreich; für die USA EU-U.S. Data Privacy Framework bzw. Standardvertragsklauseln)
- **FR-010**: Sie MUSS die Speicherdauer „automatische Löschung 6 Monate nach Erstellung der Abstimmung“ nennen, ebenso die Laufzeit der Cookies und die Aufbewahrung der Benachrichtigungs-E-Mails beim Betreiber (höchstens 6 Monate)
- **FR-011**: Sie MUSS die Betroffenenrechte nennen (Auskunft, Berichtigung, Löschung, Einschränkung, Datenübertragbarkeit, Widerspruch nach Art. 21 DSGVO) und erklären, wie man sie ohne Konto ausübt (E-Mail an den Betreiber mit Link der Abstimmung und verwendetem Namen)
- **FR-012**: Sie MUSS das Beschwerderecht bei einer Aufsichtsbehörde nennen, konkret das Bayerische Landesamt für Datenschutzaufsicht (BayLDA), Promenade 18, 91522 Ansbach
- **FR-013**: Sie MUSS angeben: keine Pflicht zur Bereitstellung (ohne Namen keine Teilnahme, Pseudonym möglich), kein Tracking, keine Analyse- oder Werbedienste, keine extern geladenen Schriften, keine automatisierte Entscheidungsfindung; sowie ein Datum „Stand: …“

**Hinweise am Formular**

- **FR-014**: Unter dem Namensfeld der Namensabfrage MUSS ein Hinweis stehen: Name wird gespeichert und ist für alle mit dem Link sichtbar, der Betreiber erhält eine E-Mail mit Name und Uhrzeit, ein Pseudonym ist möglich – mit Link „Datenschutz“
- **FR-015**: Im Formular zum Erstellen einer Abstimmung MUSS ein Hinweis stehen: Titel, Optionen und Name werden gespeichert und sind für alle mit dem Link sichtbar, die Abstimmung wird nach 6 Monaten automatisch gelöscht – mit Link „Datenschutz“
- **FR-016**: Links aus Formular-Hinweisen MÜSSEN in einem neuen Tab öffnen, damit Eingaben erhalten bleiben

**Speicherdauer**

- **FR-017**: System MUSS mindestens einmal täglich alle Abstimmungen löschen, deren Erstellung mehr als 6 Monate zurückliegt, samt aller zugehörigen Optionen, Stimmen, Argumente und Zustimmungen
- **FR-018**: Die Löschung DARF jüngere Abstimmungen NICHT berühren und MUSS ausgefallene Durchläufe beim nächsten Durchlauf nachholen

**Verarbeitungsort**

- **FR-019**: Die serverseitige Verarbeitung der App MUSS in Frankfurt am Main stattfinden
- **FR-020**: Alle bestehenden Funktionen (001, 002, E-Mail-Benachrichtigung) MÜSSEN nach der Umstellung unverändert funktionieren

**Allgemein**

- **FR-021**: Alle Texte MÜSSEN auf Deutsch sein und auf Bildschirmbreiten ab 360px ohne seitliches Scrollen lesbar sein
- **FR-022**: Die Rechtsseiten DÜRFEN keine Cookies setzen und keine externen Inhalte nachladen

### Key Entities *(include if feature involves data)*

- **Abstimmung (aus 001)**: erhält eine feste Lebensdauer von 6 Monaten ab Erstellungszeitpunkt; ihr Löschen entfernt alle abhängigen Daten (Optionen, Stimmen, Argumente, Zustimmungen).
- **Rechtsseiten**: statische Inhalte ohne Datenverarbeitung; Angaben zum Betreiber an einer Stelle gepflegt, damit Impressum und Datenschutzerklärung nicht auseinanderlaufen.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Von jeder Seite der App sind Impressum und Datenschutzerklärung mit höchstens einem Klick erreichbar (100 % der Seiten)
- **SC-002**: Die Datenschutzerklärung deckt 100 % der tatsächlich stattfindenden Verarbeitungen ab (Abgleich mit Cookies, gespeicherten Daten, E-Mail-Versand und Dienstleistern)
- **SC-003**: Es gibt 0 Stellen, an denen personenbezogene Daten eingegeben werden, ohne dass direkt daneben ein Hinweis mit Link zur Datenschutzerklärung steht
- **SC-004**: Nach einem Löschdurchlauf existiert keine Abstimmung, die älter als 6 Monate ist, und 0 jüngere Abstimmungen wurden entfernt
- **SC-005**: Beide Rechtsseiten sind auf einem 360px breiten Bildschirm ohne seitliches Scrollen lesbar
- **SC-006**: Nach der Umstellung auf Frankfurt bestehen alle Abnahmeszenarien aus 001 und 002 weiterhin

## Assumptions

- Der Betreiber betreibt die App als Privatperson ohne Gewinnerzielungsabsicht; das Impressum wird dennoch vollständig nach § 5 DDG bereitgestellt
- Der Betreiber ist mit der Veröffentlichung seiner Anschrift im Impressum einverstanden (ausdrücklich angegeben)
- Der Betreiber schließt mit den Dienstleistern (Hosting, Datenbank, E-Mail-Versand) die jeweils angebotenen Verträge zur Auftragsverarbeitung ab bzw. akzeptiert sie; die Datenschutzerklärung setzt dies voraus
- Der Betreiber löscht Benachrichtigungs-E-Mails in seinem Postfach spätestens nach 6 Monaten
- Zuständige Aufsichtsbehörde für einen privaten Verantwortlichen in Bayern ist das BayLDA
- Die Datenbank bleibt in London (UK); für das Vereinigte Königreich gilt ein Angemessenheitsbeschluss der EU-Kommission
- Die Texte werden nach bestem Wissen erstellt und ersetzen keine Rechtsberatung; eine Prüfung vor großflächiger Veröffentlichung wird empfohlen

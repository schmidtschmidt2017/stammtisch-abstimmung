# Feature Specification: Wortfilter (Zensur anstößiger Wörter)

**Feature Branch**: `008-wortfilter`

**Created**: 2026-09-28

**Status**: Draft

**Input**: User description: "Es soll eine Liste von Wörtern auf Englisch und Deutsch geben, die zensiert werden müssen und dann auf der Seite nur mit Sternchen angezeigt werden. Zum Beispiel: 'scheiße' wird zu '*****'. Die Liste soll erweiterbar sein für den Admin und weiter gespeichert werden, und auf Verlangen einsehbar sein."

## Geltungsbereich

Gilt für alle Abstimmungen (001–007).

**Mit dem Nutzer abgestimmte Entscheidungen**:

1. **Zwei Ebenen**: eine Grundliste (Deutsch + Englisch) für alle Abstimmungen, gepflegt vom **Betreiber** über eine geschützte Betreiber-Seite; zusätzlich kann jeder **Organisator** für seine Abstimmung eigene Wörter ergänzen.
2. Zensiert wird **überall**: Titel, Vorschläge, Argumente, Anzeigenamen – auf der Seite und in der Ergebnis-Mail (007).
3. Erkennung **auch in Wortteilen**, ohne Rücksicht auf Groß-/Kleinschreibung; "ß" = "ss", "ä/ö/ü" = "ae/oe/ue".
4. ~~Jeder mit dem Link kann die Liste einsehen~~ – **geändert am 2026-09-29: nur der Organisator** sieht die Liste über "Gefilterte Wörter anzeigen"; Teilnehmer bekommen sie weder angezeigt noch ausgeliefert.

**Gesetzte Standards**:

1. Jeder Buchstabe des Treffers wird durch ein Sternchen ersetzt ("scheiße" → "*******").
2. Gespeichert wird der Originaltext; gefiltert wird bei der Anzeige. Neue Wörter wirken dadurch sofort auch auf alte Beiträge, entfernte Wörter geben sie wieder frei.
3. Die Grundliste enthält nur eindeutige Schimpfwörter, um Fehltreffer in harmlosen Wörtern zu vermeiden (z. B. nicht "arsch" wegen "Barsch", nicht "dick" wegen "dick" = beleibt).
4. Filterwörter: 2–40 Zeichen; je Abstimmung höchstens 50 eigene Wörter.
5. Zugang zur Betreiber-Seite über einen geheimen Betreiber-Link (Muster wie der Admin-Link aus 004).

**Explizit NICHT Teil**: Blockieren des Absendens, automatische Erkennung ohne Liste, Leetspeak ("sch31ss3"), Moderation/Löschen fremder Beiträge.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Anzeige mit Sternchen (Priority: P1)

**Acceptance Scenarios**:

1. **Given** "scheiße" steht auf der Liste, **When** ein Vorschlag "Das ist Scheiße!" lautet, **Then** zeigt die Seite "Das ist *******!"
2. **Given** "scheiße" steht auf der Liste, **When** ein Argument "scheissegal" lautet, **Then** zeigt die Seite "********gal"
3. **Given** ein Wort steht auf der Liste, **When** es in Titel, Name oder Ergebnis-Mail vorkommt, **Then** erscheint es dort ebenfalls mit Sternchen
4. **Given** ein neues Argument mit Filterwort wird geschrieben, **When** es erscheint, **Then** sofort mit Sternchen (auch beim Verfasser)

### User Story 2 - Organisator ergänzt eigene Wörter (Priority: P1)

**Acceptance Scenarios**:

1. **Given** der Organisator-Bereich, **When** er "Pizza" hinzufügt, **Then** erscheint "Pizza" in seiner Liste und überall in dieser Abstimmung als "*****" – in anderen Abstimmungen nicht
2. **Given** ein eigenes Wort, **When** er es entfernt, **Then** wird es wieder normal angezeigt
3. **Given** ein Mitglied, **When** es Wörter ergänzen will, **Then** gibt es keine Steuerung und der Server lehnt ab
4. **Given** ein ungültiges Wort (1 Zeichen, > 40 Zeichen, doppelt) oder schon 50 eigene Wörter, **When** er speichert, **Then** Meldung, nichts gespeichert

### User Story 3 - Betreiber pflegt die Grundliste (Priority: P2)

**Acceptance Scenarios**:

1. **Given** der Betreiber hat den Betreiber-Link geöffnet, **When** er die Betreiber-Seite aufruft, **Then** sieht er die Grundliste und kann Wörter hinzufügen und entfernen; das wirkt in allen Abstimmungen
2. **Given** jemand ohne gültigen Betreiber-Zugang, **When** er die Betreiber-Seite aufruft, **Then** sieht er nur "Kein Zugang" und der Server lehnt Änderungen ab

### User Story 4 - Liste einsehen (Priority: P2)

1. **Given** eine Abstimmung, **When** jemand "Gefilterte Wörter anzeigen" öffnet, **Then** sieht er die Grundliste und die Ergänzungen dieser Abstimmung (getrennt beschriftet)

### Edge Cases

- Filterwort enthält Sonderzeichen (z. B. "a.b") → wird wörtlich gesucht, nicht als Muster
- Überlappende Treffer ("fuck" und "fucking") → der längere Treffer gewinnt, alles Betroffene wird gesternt
- Leerer Text / keine Treffer → unverändert
- Wort nur aus Leerzeichen → abgelehnt

## Requirements *(mandatory)*

- **FR-001**: Anzeige aller Texte (Titel, Vorschläge, Argumente, Namen) auf der Abstimmungsseite und in der Ergebnis-Mail MUSS Filterwörter durch gleich viele Sternchen ersetzen
- **FR-002**: Die Erkennung MUSS Groß-/Kleinschreibung ignorieren, Wortteile treffen und ß/ss sowie ä/ae, ö/oe, ü/ue gleich behandeln
- **FR-003**: Es MUSS eine Grundliste für alle Abstimmungen geben; nur der Betreiber DARF sie ändern
- **FR-004**: Der Organisator MUSS eigene Wörter für seine Abstimmung ergänzen und entfernen können (2–40 Zeichen, höchstens 50, keine Dubletten); nur er
- **FR-005**: Nur der Organisator DARF die geltende Liste einsehen (geändert 2026-09-29); Teilnehmern wird sie nicht ausgeliefert
- **FR-006**: Originaltexte bleiben gespeichert; Änderungen der Liste wirken sofort auf alle Anzeigen
- **FR-007**: Die Betreiber-Seite MUSS über einen geheimen Zugang geschützt sein

## Success Criteria *(mandatory)*

- **SC-001**: 100 % der Vorkommen eines Listenworts (in allen Schreibweisen aus FR-002) erscheinen mit Sternchen
- **SC-002**: Harmlose Beispielwörter ("Barsch", "Klassiker", "Dickens", "Cocktail") bleiben unverändert
- **SC-003**: Ein neu ergänztes Wort ist beim nächsten Laden überall gesternt

## Assumptions

- Filtern bei der Anzeige reicht; die Datenbank ist nur über die App erreichbar (005), Originaltexte sieht niemand direkt.

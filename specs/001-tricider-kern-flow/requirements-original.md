# requirements.md – Tricider Clone: Kern-Flow (Original-Backlog)

> Quelldokument, aus dem [spec.md](spec.md) abgeleitet wurde. Hinweis: Der hier genannte Stack (PHP + MySQL) wurde im Projekt durch Next.js + Supabase ersetzt, siehe [TECH_STACK.md](../../TECH_STACK.md).

## Geltungsbereich

Dieses Dokument spezifiziert **nur den Kern-Flow**, mit dem die erste echte Testsession möglich wird:
Abstimmung erstellen → Link teilen → ohne Login teilnehmen → Optionen sehen/ergänzen → abstimmen → Ranking sehen.

Aus dem MVP-Backlog entspricht das den **Activities A (ohne A4), B, D und E1** – Slice 1 + Slice 2.

### Explizit NICHT Teil dieses Dokuments

| Ausgeschlossen | Backlog-Referenz | Warum hier draußen |
| --- | --- | --- |
| Pro-/Contra-Argumente | Activity C, Slice 3 | eigener funktionaler Block, eigenes requirements.md |
| Abstimmung schließen, Admin-Link, Ergebnis als Text teilen | A4, E2, E3, Slice 4 | Organisator-Komfort, nicht Kern-Flow |
| Impressum, Datenschutzerklärung, Rate-Limiting | F1–F4, Slice 5 | rechtliche/Betriebs-Anforderungen, eigenständig zu spezifizieren |

> ⚠️ F1/F2 (Impressum, Datenschutz) bleiben laut MVP-Backlog **Blocker vor echtem öffentlichem Betrieb**. Sie fehlen hier nur, weil dieses Dokument sich auf die Funktionalität beschränkt – nicht, weil sie entfallen.

### Begriffe

| Begriff | Bedeutung |
| --- | --- |
| Abstimmung | Eine per Link erreichbare Frage mit Optionen (entspricht "Session") |
| Option | Ein Vorschlag innerhalb einer Abstimmung |
| Teilnehmer | Jede Person mit dem Link, identifiziert über einen clientseitig gespeicherten Anzeigenamen |
| Organisator | Die Person, die die Abstimmung angelegt hat – in diesem Dokument sonst ohne Sonderrechte |
| Token | Zufälliger String, der eine Abstimmung im Link eindeutig und nicht erratbar macht |

## 1. User Stories

| ID | Rolle | Story |
| --- | --- | --- |
| US-A1 | Organisator | Als Organisator möchte ich eine Abstimmung mit Titel erstellen, damit ich schnell eine Frage in die Gruppe geben kann. |
| US-A2 | Organisator | Als Organisator möchte ich beim Erstellen optional Startoptionen angeben, damit die Liste nicht leer startet. |
| US-A3 | Organisator | Als Organisator möchte ich nach dem Erstellen einen Teilnahme-Link erhalten, damit ich ihn in WhatsApp teilen kann. |
| US-B1 | Mitglied | Als Mitglied möchte ich die Abstimmung über den Link ohne Login öffnen, damit ich ohne Hürde teilnehme. |
| US-B2 | Mitglied | Als Mitglied möchte ich einen Anzeigenamen festlegen, damit meine Beiträge zuordenbar sind. |
| US-B3 | Mitglied | Als Mitglied möchte ich alle vorhandenen Optionen sehen, bevor ich abstimme oder etwas ergänze. |
| US-B4 | Mitglied | Als Mitglied möchte ich eine eigene Option hinzufügen, weil das der Hauptgrund ist, warum wir nicht mehr WhatsApp nutzen. |
| US-D1 | Mitglied | Als Mitglied möchte ich für mehrere Optionen gleichzeitig stimmen, weil bei Terminen oft mehrere passen. |
| US-D2 | Mitglied | Als Mitglied möchte ich meine Stimme nachträglich ändern, falls ich es mir anders überlege. |
| US-E1 | Alle | Als Teilnehmer möchte ich jederzeit ein aktuelles Ranking sehen, um den Stand zu kennen. |

## 2. Funktionale Anforderungen

| FR | Bezug | Anforderung |
| --- | --- | --- |
| FR1 | US-A1 | Das System muss ein Formularfeld für den Titel bereitstellen (Pflichtfeld, 3–120 Zeichen nach Trim). |
| FR2 | US-A2 | Das System muss 0–10 optionale Startoptionen beim Erstellen erlauben (je 1–120 Zeichen nach Trim). |
| FR3 | US-A3 | Nach dem Erstellen muss das System einen Link im Format https://&lt;domain&gt;/s/{token} anzeigen, mit token ≥ 16 zufälligen alphanumerischen Zeichen. |
| FR4 | US-B1 | Der Aufruf des Links darf keine Registrierung, kein Login und kein Passwort verlangen. |
| FR5 | US-B2 | Ist kein Anzeigename für diese Abstimmung im Browser gespeichert, muss das System ihn vor jeder weiteren Interaktion abfragen (Pflichtfeld, 1–40 Zeichen nach Trim). |
| FR6 | US-B2 | Anzeigename und eine Teilnehmer-Kennung müssen clientseitig (z. B. Cookie) für die jeweilige Abstimmung gespeichert werden, damit spätere Aktionen zugeordnet werden können. |
| FR7 | US-B3 | Das System muss alle Optionen einer Abstimmung mit Optionstext und Ersteller-Name anzeigen. |
| FR8 | US-B4 | Jeder Teilnehmer muss eine neue Option (1–120 Zeichen nach Trim) hinzufügen können; sie erscheint für alle Teilnehmer beim nächsten Laden der Seite. |
| FR9 | US-D1 | Jeder Teilnehmer muss gleichzeitig für mehrere Optionen stimmen können (Mehrfachauswahl, keine Obergrenze). |
| FR10 | US-D2 | Ein Teilnehmer muss eine eigene Stimme für eine Option jederzeit entfernen oder erneut abgeben können, solange die Abstimmung offen ist. |
| FR11 | US-E1 | Das System muss zu jeder Option die aktuelle Stimmenzahl anzeigen, Liste absteigend nach Stimmenzahl sortiert. |
| FR12 | – | Alle Ansichten müssen ab 360 px Bildschirmbreite ohne horizontales Scrollen bedienbar sein. |

## 3. Akzeptanzkriterien (Given / When / Then)

### US-A1 – Abstimmung erstellen

**AC1 – Erfolgsfall**
- Given ein Organisator ist auf der Startseite
- When er einen Titel mit 3–120 Zeichen einträgt und „Erstellen" klickt
- Then wird eine neue Abstimmung angelegt und der Organisator zur Detailansicht weitergeleitet

**AC2 – Leerer Titel**
- Given der Organisator lässt das Titelfeld leer oder es enthält nur Leerzeichen
- When er „Erstellen" klickt
- Then wird keine Abstimmung angelegt und eine Fehlermeldung erscheint

### US-A2 – Startoptionen setzen

**AC1**
- Given der Organisator befindet sich im Erstellungsformular
- When er 2 Startoptionen einträgt und „Erstellen" klickt
- Then sind beide Optionen sofort Teil der Optionsliste, sichtbar bevor der Link geteilt wird

### US-A3 – Link erhalten

**AC1**
- Given eine Abstimmung wurde erfolgreich erstellt
- When die Detailansicht lädt
- Then zeigt das System einen kopierbaren Teilnahme-Link mit gültigem Token an

### US-B1 – Ohne Login teilnehmen

**AC1**
- Given ein Mitglied hat den Teilnahme-Link erhalten
- When es den Link öffnet
- Then werden die Abstimmungsinhalte angezeigt (bzw. zunächst die Namensabfrage aus US-B2), ohne dass Login-Daten verlangt werden

### US-B2 – Anzeigename setzen

**AC1 – Erster Besuch**
- Given im Browser ist noch kein Name für diese Abstimmung gespeichert
- When die Seite lädt
- Then fragt das System vor jeder weiteren Interaktion nach einem Anzeigenamen

**AC2 – Wiederkehrender Besuch**
- Given im Browser ist bereits ein Name für diese Abstimmung gespeichert
- When das Mitglied den Link erneut öffnet
- Then wird der gespeicherte Name automatisch verwendet, ohne erneute Abfrage

### US-B3 – Optionen sehen

**AC1**
- Given eine Abstimmung enthält 5 Optionen
- When ein beliebiges Mitglied die Seite öffnet
- Then sieht es alle 5 Optionen mit Optionstext und Ersteller-Name

### US-B4 – Eigene Option ergänzen

**AC1 – Erfolgsfall**
- Given ein Mitglied hat einen Anzeigenamen gesetzt
- When es einen Optionstext einträgt und „Hinzufügen" klickt
- Then erscheint die neue Option für alle Teilnehmer mit dem eigenen Namen als Ersteller

**AC2 – Leere Eingabe**
- Given das Eingabefeld für die Option ist leer oder enthält nur Leerzeichen
- When das Mitglied „Hinzufügen" klickt
- Then wird keine Option gespeichert und eine Fehlermeldung erscheint

### US-D1 – Für mehrere Optionen stimmen

**AC1**
- Given eine Abstimmung ist offen
- When ein Mitglied die Checkboxen von 2 Optionen aktiviert und bestätigt
- Then wird für beide Optionen je eine Stimme dieses Mitglieds gezählt

### US-D2 – Stimme ändern

**AC1**
- Given ein Mitglied hat bereits für Option A gestimmt
- When es die Checkbox von Option A deaktiviert und bestätigt
- Then wird die Stimme entfernt und der Zähler von Option A sinkt um 1

### US-E1 – Ranking sehen

**AC1**
- Given mehrere Mitglieder haben für unterschiedliche Optionen gestimmt
- When ein Teilnehmer die Seite lädt
- Then sieht er alle Optionen absteigend sortiert nach aktueller Stimmenzahl

## 4. Constraints

- Backend: PHP + MySQL. Frontend: HTML/CSS/JavaScript ohne Framework – passend zum bestehenden Projekt-Stack.
- Kein Login, keine Accounts, keine Passwörter in diesem Scope.
- Keine E-Mail-Verifizierung, kein externer Service (kein LLM-Aufruf) in diesem Scope.
- Keine Echtzeit-Updates (WebSockets) erforderlich – Anzeige aktualisiert sich beim Laden/Neuladen der Seite.
- UI-Sprache: ausschließlich Deutsch.
- Tokens müssen zufällig und nicht sequenziell sein (keine fortlaufenden IDs im Link).
- Mobile-first: Kernfunktionen müssen ab 360 px Breite nutzbar sein.
- Kein bezahlpflichtiger Drittdienst darf für diesen Funktionsumfang zwingend erforderlich sein.

## 5. Edge Cases

| # | Fall | Erwartetes Verhalten |
| --- | --- | --- |
| 1 | Titel/Option/Name besteht nur aus Leerzeichen | Serverseitig trimmen, als leer behandeln, Fehlermeldung |
| 2 | Zwei Mitglieder fügen eine inhaltlich identische Option hinzu | Beide Einträge werden gespeichert; keine automatische Deduplizierung in diesem Scope |
| 3 | Zeichenlimit überschritten (z. B. > 120 Zeichen bei Option) | Eingabe wird clientseitig begrenzt, serverseitig zusätzlich validiert/abgewiesen |
| 4 | Unbekannter oder ungültiger Token in der URL | Fehlerseite anzeigen, keine automatische Weiterleitung auf eine andere Abstimmung |
| 5 | Mitglied löscht Cookies oder wechselt Gerät | Gilt als neuer Teilnehmer, kann erneut einen Namen setzen und erneut abstimmen |
| 6 | Sehr viele Optionen (z. B. > 30) | Liste wird lang, aber vollständig angezeigt; keine Paginierung in diesem Scope |
| 7 | Organisator öffnet den eigenen Teilnahme-Link | Wird in dieser Ansicht wie ein normales Mitglied behandelt |
| 8 | Mitglied stimmt für alle vorhandenen Optionen gleichzeitig | Zulässig, keine Obergrenze für Mehrfachauswahl |

## 6. Risiken & Annahmen

### Risiken

| # | Risiko | Auswirkung | Umgang in diesem Scope |
| --- | --- | --- | --- |
| 1 | Cookie-basierte Identität ist manipulierbar (Cookie löschen = neue Stimme) | Ergebnis theoretisch verzerrbar | Bewusst akzeptiert für eine bekannte Gruppe; kein Gegenmittel in diesem Dokument |
| 2 | Keine Rate-Limiting in diesem Slice (folgt erst mit F4) | Spam bei bekanntem Link möglich | Out of Scope, siehe Abschnitt 0 |
| 3 | Ohne Schließen-Funktion (E2 ist Slice 4) läuft eine Abstimmung unbegrenzt weiter | Ergebnis kann sich nach der eigentlichen Entscheidung noch ändern | Muss vor echtem Einsatz entweder toleriert oder durch Slice 4 ergänzt werden |
| 4 | Layout bei sehr vielen Optionen auf kleinen Bildschirmen ungetestet | Bedienbarkeit sinkt | Manuelles Testen auf echtem Gerät vor Rollout empfohlen |

### Annahmen

- Die Zielgruppe (Stammtisch-Mitglieder) verhält sich kooperativ; kein böswilliger Missbrauch in der ersten Testphase erwartet.
- Ein Gerät pro Teilnehmer während einer Abstimmung; kein Geräte-Wechsel mitten in der Session erwartet.
- Deutsch ist die einzige benötigte Sprache.
- Die Hosting-Umgebung unterstützt Cookies zuverlässig; Sonderfälle wie Safari ITP werden in diesem Dokument nicht behandelt.

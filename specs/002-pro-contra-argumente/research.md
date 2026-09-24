# Phase 0 Research: Pro- und Contra-Argumente

Im Technical Context gab es keine offenen „NEEDS CLARIFICATION“-Punkte – der Stack ist aus 001 gesetzt. Die folgenden Entscheidungen klären die Stellen, an denen die Spec besondere Anforderungen an die Umsetzung stellt.

## 1. Datenmodell für Zustimmungen

**Decision**: Eigene Tabelle `argument_agreements` mit `unique (argument_id, client_id)`; Zustimmen = Insert, Aufheben = Delete. Die Zustimmungszahl wird beim Laden gezählt, keine Zählerspalte.

**Rationale**: Gleiches, bewährtes Muster wie `votes` in 001. Der Unique-Constraint garantiert FR-014 („höchstens einmal“) auch bei parallelen Anfragen aus mehreren Tabs – die Datenbank ist die letzte Verteidigungslinie, nicht die Anwendungslogik. Zählen per Aggregation ist bei < 200 Zustimmungen je Abstimmung unkritisch.

**Alternatives considered**: Zählerspalte auf `arguments` mit Trigger – schneller zu lesen, aber Inkonsistenzrisiko und Trigger-Wartung ohne Bedarf. Array von Client-IDs am Argument – nicht atomar erweiterbar, kein Unique-Schutz.

## 2. Zustimmen: „Zielzustand setzen“ statt „umschalten“

**Decision**: Die Server Action erhält den **gewünschten Zustand** (`agree: true | false`), nicht „toggle“. `true` fügt ein (bei bestehender Zustimmung kein Fehler, Upsert mit `ignoreDuplicates`), `false` löscht (bei fehlender Zustimmung kein Fehler). Der Client sperrt den Knopf während der Anfrage (FR-024).

**Rationale**: Ein serverseitiges Toggle wäre bei Doppelklick bzw. wiederholter Anfrage nicht idempotent: zwei Toggles heben sich auf, obwohl der Nutzer „zustimmen“ wollte. Mit Zielzustand ist jede Anfrage idempotent, Wiederholungen nach Netzfehlern sind sicher, und US2/AC3 (Doppelklick = genau eine Zustimmung) ist erfüllt, weil der zweite Klick während der Sperre ignoriert wird.

**Alternatives considered**: Toggle mit Client-Debounce – fragil (Timing), kein Schutz bei Netzwiederholungen.

## 3. Keine Neusortierung nach eigenen Aktionen (FR-023)

**Decision**: Argument-Actions rufen **kein** `revalidatePath` auf. Das `ArgumentPanel` hält eine lokale Liste, aktualisiert Zähler/Markierung optimistisch und übernimmt nach der Serverantwort den autoritativen Zähler. Kommen später neue Server-Daten (z. B. nach „Stimmen speichern“ oder „Option hinzufügen“, die weiterhin neu validieren), werden sie mit `mergeArguments(prev, next)` zusammengeführt: bekannte Argumente behalten ihre Position, neue werden am Ende ihres Blocks angehängt, verschwundene entfernt, Zähler aus den neuen Daten übernommen. Erst ein echtes Neuladen sortiert neu.

**Rationale**: Würde die Seite nach jedem Klick neu validiert, sortierte der Server die Liste sofort um – das Argument spränge unter dem Finger weg, und der Verklicker ließe sich nicht an derselben Stelle rückgängig machen (US2/AC8). Optimistisches Update erfüllt zugleich SC-002 (< 1 s).

**Alternatives considered**: `revalidatePath` + clientseitiges Einfrieren der Reihenfolge – doppelte Arbeit und dennoch sichtbares Flackern. Reine Server-Neuladung – verletzt FR-023.

## 4. Argumentbereich außerhalb von `<label>` und Stimm-Formular (FR-020)

**Decision**: `OptionList` wird umgebaut: Jede Option ist eine Karte (`<div>`, `key={option.id}`) aus (a) dem bisherigen `<label>` mit Text, Stimmenzahl, Checkbox und Balken und (b) darunter dem `ArgumentPanel`. Das Stimm-`<form id="votes-form">` enthält nur noch Ranking-Hinweis, „Stimmen speichern“ und Meldungen und steht nach der Liste; die Checkboxen gehören per `form="votes-form"` dazu (Radix Checkbox 1.3.11 reicht `form` an das versteckte Input weiter – im Code geprüft: `isFormControl = !!form || !!control.closest("form")`). Das Panel hat ein eigenes `<form>` für neue Argumente.

**Rationale**: Ein Klick auf ein Element innerhalb eines `<label>` aktiviert dessen Checkbox; Enter in einem Feld innerhalb des Stimm-Formulars würde „Stimmen speichern“ auslösen; verschachtelte Formulare sind in HTML unzulässig. Die Trennung löst alle drei Probleme strukturell statt mit `stopPropagation`-Tricks.

**Alternatives considered**: Argumentbereich im `<label>` mit `preventDefault`/`stopPropagation` – fehleranfällig (Tastatur, Screenreader, Radix-Events).

## 5. Zustand überlebt Umsortieren und Re-Render (FR-002)

**Decision**: Das bisherige `key={votesKey}` am gesamten Formular entfällt. Stattdessen bekommt jede Checkbox `key={`${option.id}:${option.votedByMe}`}` – sie wird nur neu aufgebaut, wenn sich ihr **gespeicherter** Zustand ändert (Zweck des bisherigen Keys, siehe v1.1). Die Karten sind stabil nach `option.id` geschlüsselt; React verschiebt sie beim Umsortieren, statt sie neu zu erzeugen, sodass Auf/Zu-Zustand, Entwurfstext und Pro/Contra-Wahl im `ArgumentPanel` erhalten bleiben.

**Rationale**: Ein Key am gemeinsamen Elternelement würde bei jeder Stimmänderung alle Panels neu erzeugen und Entwürfe verwerfen (US1/AC8).

## 6. Textlänge wie in der Datenbank zählen

**Decision**: `isValidArgumentText` zählt Unicode-Codepoints (`[...text].length`) nach `trim()`, passend zu Postgres `char_length`. Zusätzlich DB-Check `char_length(trim(text)) between 1 and 300`.

**Rationale**: `String.length` zählt UTF-16-Einheiten; ein Emoji zählte doppelt, und Client- und DB-Grenze wichen voneinander ab.

## 7. Löschen eigener Argumente und Zugriffsschutz

**Decision**: `arguments` speichert `created_by_client_id`. `deleteArgumentAction` löscht nur mit Filter `id = … and created_by_client_id = <Cookie-Client-ID>` und prüft, dass das Argument zur Abstimmung des Links gehört; 0 gelöschte Zeilen ⇒ `NOT_FOUND` (gelöscht oder fremd). Zustimmungen fallen per `on delete cascade` weg (FR-011). `isMine` wird serverseitig berechnet; die Client-ID des Verfassers wird nie an den Browser geschickt. Die Sicherheitsabfrage ist ein `window.confirm` (nativ, auf Handys zuverlässig, keine neue Abhängigkeit).

**Rationale / bekanntes Restrisiko**: RLS folgt bewusst dem Muster aus [001/research.md](../001-tricider-kern-flow/research.md) Punkt 5 (Lesen/Schreiben für den öffentlichen Anon-Key offen, Regeln in den Server Actions). Wer den Anon-Key nutzt und die Supabase-REST-Schnittstelle direkt anspricht, könnte die Regeln umgehen – das gilt heute schon für Stimmen und ist für die kooperative Stammtisch-Gruppe akzeptiert. Eine spätere Härtung (Service-Role-Key nur serverseitig, RLS ohne Anon-Schreibrechte) würde alle Tabellen zugleich betreffen und ist nicht Teil dieses Features.

**Alternatives considered**: `SECURITY DEFINER`-Funktion zum Löschen – schützt nicht wirksam, solange Client-IDs über `votes` öffentlich lesbar sind; zusätzlicher Aufwand ohne echten Gewinn.

## 8. Aufklappen

**Decision**: Knopf mit `aria-expanded` und `aria-controls`, Beschriftung „Argumente · 1 Contra · 3 Pro“ mit „Aufklappen“/„Zuklappen“ und drehendem Pfeil; Panel initial zu (FR-002).

**Rationale**: Ein echter `<button>` ist per Tastatur bedienbar und für Screenreader verständlich; `<details>` wäre möglich, lässt sich aber schlechter mit dem lokalen Zustand (FR-002: bleibt nach Aktionen auf) koppeln.

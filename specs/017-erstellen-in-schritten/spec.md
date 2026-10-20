# Feature Specification: Abstimmung in Schritten erstellen

**Feature Branch**: direkt auf `main` (wie 006–016)
**Created**: 2026-10-20
**Status**: Ausgeliefert 2026-10-20 (Commit b97e003, online geprüft); Hilfe-Index noch nicht neu aufgebaut
**Input**: User description: "Baue die Organizer-Seite zum Erstellen der Abstimmung so um, dass die Sachen, die eingegeben werden sollen, sinnvoll, übersichtlicher und einfacher auf mehrere Seiten verteilt werden. Zwischen den Seiten soll hin- und hergeschaltet werden. Baue gerne selber Ideen ein."

## Ausgangslage

Die Startseite „Neue Abstimmung erstellen“ zeigt alle Eingaben untereinander auf einer langen Seite: Titel, Name, Überschrift, Ende, offen/geheim, Startoptionen, Datenschutzhinweis, Erstellen. Auf dem Handy ist das unübersichtlich; was Pflicht ist und was optional, sieht man nicht auf einen Blick.

## Schritte

| Nr. | Schritt | Inhalt | Pflicht |
|---|---|---|---|
| 1 | Thema | Titel der Abstimmung, dein Name als Organisator | Titel (3–120 Zeichen) |
| 2 | Vorschläge | Startvorschläge, hinzufügen und entfernen | mindestens 2, keine doppelten |
| 3 | Regeln | Ende (mit Schnellwahl), offen oder geheim | – (Ende, falls gesetzt: Zukunft, höchstens 6 Monate) |
| 4 | Aussehen | Überschrift der Seite, Hinweis zum Logo | – (höchstens 60 Zeichen) |
| 5 | Prüfen | Zusammenfassung mit „Ändern“, Datenschutzhinweis, Erstellen | – |

## Gesetzte Standards (dem Nutzer mitgeteilt)

- **Fünf Schritte** in der Reihenfolge oben; Pflichtangaben zuerst, Optionales danach, zum Schluss die Prüfung.
- **Frei hin- und herschalten**: Zurück geht immer. Nach vorne (mit „Weiter“ oder per Klick auf einen späteren Schritt in der Schrittanzeige) geht es nur, wenn alle Schritte davor gültig sind – sonst landet man beim ersten ungültigen Schritt, dort steht die Fehlermeldung.
- **Nichts geht verloren**: Alle Eingaben bleiben beim Hin- und Herschalten erhalten.
- **Eigene Ideen**:
  - Schnellwahl für das Ende: „Kein Ende“, „Morgen 20:00“, „In 3 Tagen“, „In 1 Woche“ (jeweils 20:00 Uhr deutscher Zeit, auch über die Zeitumstellung hinweg); darunter steht, wann die Abstimmung endet.
  - Doppelte Vorschläge (gleich bis auf Groß-/Kleinschreibung und Leerzeichen) werden sofort markiert und verhindern „Weiter“.
  - Zähler „n Vorschläge“; ein neues Feld bekommt gleich den Cursor; einzelne Vorschläge lassen sich entfernen (nie unter 2 Felder).
  - Zeichenzähler und kleine Vorschau der Kopfzeile bei der Überschrift.
  - Prüfseite mit allen Angaben und je Abschnitt „Ändern“; wer von dort aus ändert, kommt mit „Zur Prüfung“ direkt zurück.
  - Fortschrittsbalken „Schritt x von 5“; auf dem Handy zeigt die Schrittanzeige nur Nummern und den Namen des aktuellen Schritts. Haken und Balken bleiben nach einem Sprung zurück (z. B. mit „Ändern“) erhalten.
  - Enter in einem Eingabefeld führt zum nächsten Schritt, statt die Abstimmung abzuschicken.
  - Nach einem Fehlversuch wird live geprüft: Die Meldung verschwindet, sobald die Eingabe passt.
  - Die Zurück-Taste des Browsers bzw. die Zurück-Geste am Handy führt zum vorher gezeigten Schritt, statt die Seite zu verlassen (sonst wären alle Eingaben weg). Die Adresse ändert sich dabei nicht; nach vorne gilt dieselbe Sperre wie bei „Weiter“.
  - Ein halb ausgefülltes Ende (z. B. Datum ohne Uhrzeit) gilt nicht als „kein Ende“: „Weiter“ bleibt mit „Bitte gib ein gültiges Datum mit Uhrzeit ein.“ gesperrt, „Kein Ende“ leert das Feld.
  - Fehlermeldungen stehen direkt am Feld, fehlerhafte Felder sind rot umrandet (auch während man darin tippt); bei zu wenigen Vorschlägen sind die Felder markiert, die noch fehlen.
  - Tippflächen sind mindestens 40 px hoch (Entfernen, „Vorschlag hinzufügen“, Schnellwahl, „Ändern“).
  - Name als Organisator höchstens 60 Zeichen, wie bei Teilnehmernamen (`MAX_DISPLAY_NAME_LENGTH`); der Server kürzt weiterhin nicht.
  - Der Hinweis im Schritt „Aussehen“ nennt Logo und Hintergrundbild.
  - Die Meldung bei zu wenigen Einträgen sagt jetzt „Vorschläge“ statt „Optionen“.
- Die Server Action `createPoll` bleibt unverändert und prüft weiterhin alles selbst; die Prüfung im Browser ist nur Komfort.
- Das Erstellen braucht JavaScript (die Schritte schalten im Browser um); vor der Hydration bleibt das Formular ein POST an die Server Action, damit keine Eingaben in der URL landen.

## User Scenarios & Testing

1. **Given** die Startseite, **When** der Organisator einen Titel eingibt und „Weiter“ drückt, **Then** sieht er Schritt 2 „Vorschläge“ und der Fokus liegt auf dessen Überschrift.
2. **Given** Schritt 1 ohne gültigen Titel, **When** er auf „Prüfen“ in der Schrittanzeige klickt, **Then** bleibt er auf Schritt 1 und sieht „Bitte gib einen Titel mit 3–120 Zeichen ein.“
3. **Given** Schritt 4, **When** er auf Schritt 1 klickt, Eingaben ändert und wieder vorgeht, **Then** sind alle anderen Eingaben noch da.
4. **Given** Schritt 2 mit „Pizza“ und „ pizza “, **When** er „Weiter“ drückt, **Then** bleibt er auf Schritt 2 und der doppelte Vorschlag ist markiert.
5. **Given** Schritt 3, **When** er „In 1 Woche“ wählt, **Then** steht im Feld der Tag in 7 Tagen, 20:00 Uhr deutscher Zeit.
6. **Given** die Prüfseite, **When** er bei „Regeln“ auf „Ändern“ klickt, **Then** springt die Ansicht zu Schritt 3, und „Zur Prüfung“ bringt ihn zurück.
7. **Given** die Prüfseite, **When** der Server einen Fehler meldet (z. B. Ende inzwischen vergangen), **Then** springt die Ansicht zum passenden Schritt und zeigt die Meldung dort; die Eingaben bleiben erhalten.
8. **Given** ein Handy mit 360 px Breite, **Then** passt alles ohne waagrechtes Scrollen.
9. **Given** Schritt 4, **When** der Organisator auf „Weiter“ klickt oder tippt (oder Enter auf dem Knopf drückt), **Then** sieht er die Prüfseite – abgeschickt wird erst mit „Erstellen“.
10. **Given** Schritt 3, **When** er die Zurück-Geste des Handys benutzt, **Then** sieht er Schritt 2 mit allen Eingaben; die Vor-Geste bringt ihn wieder zu Schritt 3.
11. **Given** Schritt 3 mit einem Datum ohne Uhrzeit, **When** er „Weiter“ drückt, **Then** bleibt er auf Schritt 3 und sieht „Bitte gib ein gültiges Datum mit Uhrzeit ein.“
12. **Given** die Startseite nach dem Erstellen (Zurück von der Abstimmung) oder nach dem Neuladen, **When** er die Zurück-Taste drückt, **Then** verlässt er die Startseite mit einem Druck.

## Anforderungen

- **FR-001**: Das Erstellen ist auf die fünf Schritte Thema, Vorschläge, Regeln, Aussehen, Prüfen verteilt; es ist immer genau ein Schritt sichtbar.
- **FR-002**: Eine Schrittanzeige oben zeigt alle Schritte nummeriert und klickbar, hebt den aktuellen hervor (`aria-current="step"`) und nennt „Schritt x von 5“. Auf Handybreite zeigt sie nur die Nummern und den Namen des aktuellen Schritts. Als erledigt (Haken) gilt alles vor dem weitesten erreichten Schritt; bis dorthin reicht auch der Balken. Ein Klick auf den aktuellen Schritt ändert nichts (eine Meldung bleibt stehen).
- **FR-003**: Unten gibt es „Zurück“ (ab Schritt 2) und „Weiter“ (Schritte 1–4, nach „Ändern“ „Zur Prüfung“); auf der Prüfseite statt „Weiter“ den Knopf „Erstellen“ (während des Absendens „Wird erstellt…“; dann sind auch „Zurück“, die Schrittanzeige und „Ändern“ gesperrt). „Weiter“ schickt nie ab – auch nicht bei einem echten Klick oder Enter in Schritt 4.
- **FR-004**: Zurück ist immer erlaubt. Nach vorne nur, wenn alle Schritte vor dem Ziel gültig sind; sonst springt die Ansicht zum ersten ungültigen Schritt und zeigt dort die Meldung.
- **FR-005**: Gültig heißt: Titel 3–120 Zeichen (getrimmt); mindestens 2 nicht-leere Vorschläge, keine zwei gleich (getrimmt, ohne Unterschied in Groß-/Kleinschreibung und Mehrfach-Leerzeichen); Ende leer oder gültig, in der Zukunft und höchstens 6 Monate entfernt; Überschrift höchstens 60 Zeichen.
- **FR-006**: Alle Eingaben bleiben beim Wechsel der Schritte erhalten. Abgeschickt werden dieselben Felder wie bisher: `title`, `displayName`, `options` (mehrfach), `endsAt`, `voteVisibility`, `siteTitle`.
- **FR-007**: Vorschläge: Feld hinzufügen, einzelnes Feld entfernen (nicht unter 2 Felder), Zähler „n Vorschläge“, doppelte sofort markiert; bei zu wenigen Vorschlägen sind die leeren Felder markiert, die bis zur Mindestzahl fehlen.
- **FR-008**: Ende mit Schnellwahl „Kein Ende“, „Morgen 20:00“, „In 3 Tagen“, „In 1 Woche“; die Uhrzeit ist 20:00 deutscher Zeit, die Tage zählen nach deutschem Kalender (auch über die Zeitumstellung).
- **FR-009**: Offen/geheim wie in 016/FR-001 („Offen“ vorausgewählt, gleiche Texte).
- **FR-010**: Die Prüfseite fasst Titel, Name (oder „Organisator“), Vorschläge, Ende (oder „Kein Ende“), offen/geheim und Überschrift (oder den Standard) zusammen; je Abschnitt springt „Ändern“ zum Schritt. Danach folgt der Datenschutzhinweis (003/FR-015).
- **FR-011**: Fehler des Servers werden einem Schritt zugeordnet und die Ansicht springt dorthin: Titel → Thema, Vorschläge → Vorschläge, Ende → Regeln, Überschrift → Aussehen, Bremse und unbekannte Fehler → Prüfen.
- **FR-012**: Enter in einem Eingabefeld der Schritte 1–4 wirkt wie „Weiter“ und schickt nichts ab.
- **FR-013**: Beim Schrittwechsel liegt der Fokus auf der Überschrift des neuen Schritts; Fehlermeldungen werden vorgelesen (`role="alert"`). Springt die Ansicht wegen eines Fehlers, verweist die Überschrift auf die Meldung (`aria-describedby`). Meldungen stehen direkt beim Feld, fehlerhafte Felder sind rot umrandet (`aria-invalid`, auch im Fokus).
- **FR-014**: Die Seite funktioniert auf 360 px Breite ohne waagrechtes Scrollen; Tippflächen sind mindestens 40 px hoch.
- **FR-015**: Jeder Schritt ist ein Eintrag im Browser-Verlauf (ohne neue Adresse). Die Zurück-/Vor-Taste bzw. -Geste führt zum vorher gezeigten Schritt; nach vorne gilt FR-004 (gesperrt: erster ungültiger Schritt mit Meldung). Einträge eines früheren Formulars (nach dem Neuladen oder nach dem Erstellen) und doppelte Einträge werden übersprungen, wo der Browser die Richtung kennt (Navigation API) – sonst bewirkt die Taste dort nichts.
- **FR-016**: Ein halb ausgefülltes Ende (der Browser meldet `validity.badInput`, der Wert ist leer) gilt als ungültiges Datum: „Weiter“, die Schrittanzeige nach vorne, die Vor-Taste und „Erstellen“ bleiben gesperrt („Bitte gib ein gültiges Datum mit Uhrzeit ein.“); „Kein Ende“ ist dann nicht gedrückt und leert das Feld.

## Technik

- Reine Logik in `lib/poll-wizard.ts` (ohne React, auf Client und Server nutzbar): Schrittliste, Prüfung je Schritt, erster ungültiger Schritt, Navigation, Fehler → Schritt, doppelte Vorschläge und fehlende Felder, Schnellwahl, Zusammenfassung, Fehlertexte, Ziel und Text des Hauptknopfs (`forwardAction`), Enter (`enterGoesForward`), Haken und Balken (`stepStatuses`, `progressPercent`), Verlauf (`withWizardHistory`, `stepFromHistory`, `historyDirection`, `historyMove`).
- Oberfläche: `components/poll-form.tsx` (Zustand, Navigation, Absenden) und `components/poll-wizard-steps.tsx` (Schrittanzeige und die fünf Schritte).
- Alle Schritte bleiben im DOM (inaktive mit `hidden`), die Felder sind kontrolliert – so enthält `FormData` beim Absenden alle Felder.
- Absenden weiter per `onSubmit` + `startTransition`, damit React 19 das Formular bei einem Fehler nicht leert.
- „Weiter“ (`key="next"`, `type="button"`) und „Erstellen“ (`key="create"`, `type="submit"`) sind verschiedene Elemente. Mit nur einem `<button>`, dessen `type` wechselt, rendert React nach dem Klick auf „Weiter“ in Schritt 4 schon vor der Standardaktion des Browsers neu – der Browser schickt das Formular dann ab (nachgestellt mit echten Maus- und Tastaturereignissen).
- Verlauf: `useStepHistory` in `components/poll-form.tsx` legt je Schritt einen Eintrag an (`history.pushState` ohne URL, Next.js übernimmt seine Angaben) und gibt Zurück/Vor an `historyMove` aus `lib/poll-wizard.ts`; Einträge tragen eine Kennung des Formulars.
- Halb ausgefülltes Ende: `validity.badInput` des Felds (Ref) fließt als `WizardChecks` in Prüfung und Navigation.

## Erfolgskriterien

- **SC-001**: `tests/unit/poll-wizard.test.ts` deckt Reihenfolge, Prüfung je Schritt, Navigation, Fehler → Schritt (alle Fehlercodes von `CreatePollState`), Duplikate, Schnellwahl (inkl. Zeitumstellung am 25.10.2026), halb ausgefülltes Ende, Hauptknopf und Enter, Schrittanzeige, Verlauf und die Verdrahtung im Formular (Feldnamen, getrennte Knöpfe „Weiter“/„Erstellen“, Sperre, Serverfehler, Fokus, Datenschutzhinweis) ab und schlägt ohne das Feature fehl.
- **SC-002**: Typprüfung, Lint und alle Unit-Tests sind grün.
- **SC-003**: Browsertest mit echten Maus- und Tastaturereignissen bei 360 px und 800 px ohne Absenden (alle POST-Anfragen blockiert, lokal = Produktions-DB).

## Out of Scope

- Entwurf speichern (z. B. nach einem Neuladen der Seite).
- Eigene Adresse je Schritt (z. B. `#regeln`) – der Verlauf kommt ohne aus.
- Neue Felder oder Änderungen an `createPoll` und an der Datenbank.
- Eine Variante ohne JavaScript.

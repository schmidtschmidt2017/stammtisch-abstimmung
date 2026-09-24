# Quickstart: Pro- und Contra-Argumente validieren

## Voraussetzungen

- Setup wie in [001/quickstart.md](../001-tricider-kern-flow/quickstart.md)
- Migration `supabase/migrations/0005_arguments.sql` ist auf die Datenbank angewendet
- Für automatisierte Browser-Checks: Microsoft Edge und `puppeteer-core` (außerhalb des Repos installiert)

## Automatisierte Tests

```bash
npm test               # Unit-Tests inkl. tests/unit/arguments.test.ts
npx tsc --noEmit && npx eslint app components lib tests
npx next build
```

## Testdaten

Für die Validierung eine **eigene Test-Abstimmung** anlegen (Titel z. B. „E2E Argumente Test“) und sie danach wieder löschen – Argumente und Zustimmungen fallen per Cascade mit weg. Keine echten Abstimmungen für Tests verwenden.

## Validierungsszenario 1 — Schreiben und Sehen (US1)

1. Test-Abstimmung öffnen, Namen „Anna“ eingeben
2. **Erwartung**: Unter jeder Option der umrandete Knopf „Argumente · 0 Contra · 0 Pro  Aufklappen“ mit Pfeil; nichts aufgeklappt
3. Bei Option 1 aufklappen → Beschriftung wechselt auf „Zuklappen“, Pfeil dreht sich; „Noch keine Argumente“ und Eingabefeld ohne vorausgewählte Seite
4. Ohne Seitenwahl „Hinzufügen“ → „Bitte wähle Contra oder Pro.“, Text bleibt stehen
5. „Pro“ wählen, „Gutes Wetter“ absenden → erscheint als „+ Pro“ mit „von Anna“, 0 Zustimmungen; Feld leer, keine Seite gewählt; Zusammenfassung „0 Contra · 1 Pro“
6. „Contra“ + 301 Zeichen → Meldung zur Länge, Zähler zeigt „301/300“
7. Zweites Browser-Profil, Name „Tom“, Seite laden → Anna's Argument sichtbar, **kein** Löschen-Knopf

## Validierungsszenario 2 — Zustimmen, Aufheben, Doppelklick (US2)

1. Als Tom „Zustimmen“ → sofort „1 Zugestimmt ✓“
2. Erneut klicken → „0 Zustimmen“
3. Doppelklick schnell hintereinander → genau „1 Zugestimmt ✓“; Seite neu laden → gleicher Stand
4. Sortierung: drei Pro-Argumente mit 0/1/2 Zustimmungen erzeugen; einem hinteren zustimmen → **bleibt an seiner Stelle**; Seite neu laden → Reihenfolge nach Zustimmungen, Contra-Block vor Pro-Block

## Validierungsszenario 3 — Keine Seiteneffekte auf Stimmen (FR-020, US2/AC7)

1. Häkchen bei Option 2 setzen, **nicht** speichern
2. Bei Option 1 aufklappen, Pro wählen, Argument mit **Enter** absenden, zustimmen, eigenes Argument löschen, zuklappen
3. **Erwartung**: Option 1 ohne Häkchen, Option 2 behält das Häkchen, gespeicherte Stimmen unverändert
4. Entwurf in Option 1 tippen (nicht absenden), „Stimmen speichern“ → Option 1 bleibt aufgeklappt, Entwurf steht noch da (US1/AC8)

## Validierungsszenario 4 — Löschen (US3)

1. Als Anna eigenes Argument „Löschen“ → Sicherheitsabfrage abbrechen → bleibt
2. Erneut, bestätigen → verschwindet samt Zustimmungen; Zusammenfassung sinkt
3. Als Tom (anderes Profil): kein Löschen-Knopf bei Annas Argumenten; direkter Aufruf der Löschaktion mit Annas Argument-ID → abgelehnt, Argument bleibt

## Edge Cases

- Argument in Profil A löschen, in Profil B (noch alte Ansicht) zustimmen → Hinweis „Dieses Argument wurde inzwischen gelöscht.“, Argument verschwindet
- Langer Link ohne Leerzeichen als Argument → bricht um, kein seitliches Scrollen bei 360px
- 10 Optionen × 10 Argumente eingeklappt bei 360px → je Option genau eine Zusammenfassungszeile, kein seitliches Scrollen (SC-005)
- Stimmen und Ranking bestehender Abstimmungen vor/nach der Migration identisch (SC-006)

## Aufräumen

Test-Abstimmung löschen (Cascade entfernt Optionen, Stimmen, Argumente, Zustimmungen).

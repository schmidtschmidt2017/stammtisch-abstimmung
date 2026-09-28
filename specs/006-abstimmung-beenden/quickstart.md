# Quickstart: Abstimmung beenden prüfen

Voraussetzung: Migration `0010_poll_end.sql` angewendet; lokal `APP_DB_KEY` in `.env.local` (005).

1. **Erstellen mit Ende** in 2 Minuten → Seite zeigt "Endet am …" und "Jetzt: …" (läuft mit)
2. **Ungültiges Ende** (Vergangenheit, > 6 Monate) → Meldung, Eingaben bleiben, nichts angelegt
3. **Live-Sperre**: Seite offen lassen bis nach dem Ende → Hinweis erscheint, Häkchen/Knöpfe/Felder gesperrt, ohne Neuladen
4. **Server-Sperre**: aus einem vor dem Ende geöffneten Tab absenden → "Diese Abstimmung ist beendet – …", nichts gespeichert (DB prüfen)
5. **Ohne Namen** (neuer Browser) nach dem Ende → Inhalte sofort sichtbar, keine Namensabfrage
6. **Organisator**: neues Ende in der Zukunft → wieder offen; "Jetzt beenden" → sofort gesperrt; "Ende entfernen" → keine Endanzeige
7. **Mitglied**: keine Steuerung sichtbar
8. **Ohne Ende** erstellt → keine Endanzeige, alles wie bisher
9. Test-Abstimmungen ("E2E 006 …") danach löschen

# Quickstart: Organisator-Rechte und Limits validieren

## Voraussetzungen

- Setup wie in [001/quickstart.md](../001-tricider-kern-flow/quickstart.md)
- Migration `supabase/migrations/0007_organizer_limits.sql` ist auf die Datenbank angewendet (SQL-Editor oder Supabase-MCP `apply_migration`). Sie ist additiv, der alte Code läuft damit weiter
- Für automatisierte Browser-Checks: Microsoft Edge und `puppeteer-core` (außerhalb des Repos installiert, wie in 002)

## Automatisierte Tests

```bash
npm test               # Unit-Tests inkl. tests/unit/limits.test.ts und tests/unit/admin-key.test.ts
npx tsc --noEmit && npx eslint app components lib tests
npx next build
```

## Testdaten

Nur eigene Test-Abstimmungen verwenden (Titel z. B. "E2E Limits Test") und sie danach löschen. Optionen, Argumente und Stimmen fallen per Cascade mit weg.

## Szenario 1 – Admin-Link (US1)

1. Neue Abstimmung anlegen → **Erwartung**: Teilnahme-Link, darunter "Du bist Organisator" und die Box "Admin-Link" mit Warnhinweis; die Namensabfrage erscheint wie bisher
2. Admin-Link kopieren, in einem **zweiten Browser-Profil** öffnen → **Erwartung**: Weiterleitung auf `/poll/{token}` (Adresszeile ohne Schlüssel), "Du bist Organisator" sichtbar
3. Teilnahme-Link in einem **dritten Profil** öffnen → **Erwartung**: kein Admin-Link, keine Kennzeichnung
4. Admin-Link mit verändertem letzten Zeichen öffnen → **Erwartung**: "Dieser Admin-Link ist ungültig.", keine Kennzeichnung
5. Cookie `admin_<token>` im dritten Profil von Hand auf einen beliebigen Wert setzen → **Erwartung**: weiterhin Mitglied (FR-006)

## Szenario 2 – Vorschlags-Limit (US2)

1. Als Mitglied (drittes Profil) Namen setzen → "Du kannst noch 8 von 8 Vorschlägen machen."
2. 8 Vorschläge ergänzen → Zähler sinkt je Vorschlag; nach dem 8. steht "Du hast alle 8 Vorschläge gemacht." statt des Felds
3. Aus einem zweiten, vorher geöffneten Tab einen 9. absenden → "Du hast bereits 8 Vorschläge gemacht – mehr sind nicht möglich.", Text bleibt im Feld, nichts gespeichert
4. Als Organisator 9 Vorschläge ergänzen → alle gespeichert, kein Zähler
5. Startvorschläge zählen nicht: Mitglied sieht zu Beginn "8 von 8", obwohl die Abstimmung schon Startvorschläge hat

## Szenario 3 – Argument-Limit (US3)

1. Als Mitglied unter Vorschlag A aufklappen → "Du kannst hier noch 10 Contra- und 10 Pro-Argumente schreiben."
2. 10 Contra-Argumente schreiben → Zähler sinkt sofort; danach ist "Contra" gesperrt, "noch 0 Contra- und 10 Pro-Argumente"
3. Unter Vorschlag B ein Contra-Argument schreiben → gespeichert
4. Unter A ein eigenes Contra-Argument löschen → "Contra" wieder wählbar, "noch 1 Contra-…"
5. Als Organisator unter A 11 Contra-Argumente schreiben → alle gespeichert, kein Hinweis

## Szenario 4 – Bestehende Abstimmung (US4)

1. Eine vor 004 angelegte Abstimmung öffnen (oder in der Test-DB `admin_key_hash` auf `null` setzen) → keine Zähler, kein Admin-Link
2. 9 Vorschläge und 11 Contra-Argumente unter einem Vorschlag anlegen → alles gespeichert

## Szenario 5 – Datenschutz (FR-020)

`/datenschutz` Abschnitt 4 nennt den Cookie `admin_<Abstimmung>`, Abschnitt 5 die Zuordnung eigener Vorschläge zur Kennung.

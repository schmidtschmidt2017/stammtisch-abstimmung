# Implementation Plan: Abstimmung beenden

**Branch**: `006-abstimmung-beenden` | **Date**: 2026-09-28 | **Spec**: [spec.md](./spec.md)

## Summary

Neue nullable Spalte `polls.ends_at` (timestamptz). `createPoll` nimmt ein optionales `datetime-local`-Feld, wandelt es von deutscher Zeit nach UTC und prüft die Grenzen. Alle schreibenden Actions prüfen serverseitig `isPollEnded(ends_at, now)` und liefern `POLL_ENDED`. Eine neue Organisator-Action `setPollEndAction` (setzen / jetzt beenden / entfernen) braucht eine Update-Policy für die App. Die Seite bekommt eine Client-Komponente `PollStatus` (Kontext mit `endsAt` und Server-Zeitversatz), die jede Sekunde tickt; alle Eingabe-Komponenten lesen `useIsEnded()` und sperren sich live. Nach dem Ende wird die Namensabfrage übersprungen.

## Technical Context

**Language/Version**: TypeScript 5.7, Next.js 16.3.5, React 19 – **keine neuen Abhängigkeiten** (Zeitzone über `Intl.DateTimeFormat` mit `timeZone: "Europe/Berlin"`)

**Storage**: Migration `0010_poll_end.sql`: `ends_at timestamptz null`, Update-Policy `polls_update_app`

**Testing**: Jest für `lib/poll-end.ts` (Umrechnung inkl. Sommer-/Winterzeit, Formatierung, Validierung); Browser-Test lokal gegen Production-DB mit Test-Abstimmungen (quickstart.md)

## Constitution Check

Leeres Template, keine Gates (wie 001–005). PASS.

## Design-Entscheidungen

1. **Zeitzone ohne Bibliothek**: `berlinLocalToUtc("2026-09-29T19:30")` bestimmt den Versatz über `Intl.DateTimeFormat(...).formatToParts` iterativ (2 Durchläufe, deckt Umstellungstage ab). Nicht existierende Zeiten (Umstellung auf Sommerzeit) landen auf der nächsten gültigen Zeit.
2. **Serverzeit im Client**: Die Seite übergibt `serverNow` (ms); der Client merkt sich `offset = serverNow - Date.now()` beim ersten Rendern und rechnet damit (Edge Case "falsche Geräteuhr").
3. **Sperre überall über einen Kontext**: `PollStatusProvider` umschließt Liste und Formulare; `useIsEnded()` liefert live den Status. Server rendert beim Laden bereits gesperrt.
4. **Update-Policy**: `polls_update_app` (`using/with check (select private.is_app_request())`). Die Berechtigung (nur Organisator) prüft die Action wie in 004.
5. **Formular-Wert**: `datetime-local` liefert `YYYY-MM-DDTHH:mm` ohne Zeitzone – genau die deutsche Wandzeit.

## Project Structure

```text
supabase/migrations/0010_poll_end.sql      NEU
lib/poll-end.ts                            NEU: Umrechnung, Formatierung, Validierung, isPollEnded
tests/unit/poll-end.test.ts                NEU
app/actions.ts                             createPoll: endsAt
app/poll/[token]/actions.ts                getPoll: endsAt/ended/serverNow; Sperre in setDisplayName/addOption/saveVotes; setPollEndAction NEU
app/poll/[token]/argument-actions.ts       Sperre in add/agree/delete
app/poll/[token]/page.tsx                  Status-Anzeige, Namensabfrage nach Ende überspringen, Provider
components/poll-status.tsx                 NEU: Provider, useIsEnded, Anzeige mit Live-Uhr
components/poll-end-form.tsx               NEU: Organisator-Steuerung
components/poll-form.tsx                   Feld "Ende (optional)"
components/option-list.tsx, option-add-form.tsx, argument-panel.tsx   Sperre
```

## Deployment

0010 ist additiv (Spalte nullable, zusätzliche Policy) → zuerst anwenden, dann Code pushen.

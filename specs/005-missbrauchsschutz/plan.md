# Implementation Plan: Missbrauchsschutz (Rate-Limiting und gesperrter Datenbankzugang)

**Branch**: `005-missbrauchsschutz` | **Date**: 2026-09-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/005-missbrauchsschutz/spec.md`

## Summary

**Schloss**: Die Datenbank beantwortet nur noch Anfragen, die den geheimen Kopfeintrag `x-app-db-key` mitschicken. Den kennt nur der Server (`APP_DB_KEY`), die Datenbank speichert nur seinen SHA-256. Umgesetzt über RLS-Policies, die `private.is_app_request()` verlangen; der Supabase-Client des Servers sendet den Header global.

**Bremse**: `consume_rate_limit` in der Datenbank zählt atomar je Bucket und pseudonymisierter IP (HMAC). Grenzen: 5 Abstimmungen/Stunde, 30 Einträge/Minute. Alle schreibenden Server Actions fragen vor dem Schreiben an.

## Technical Context

**Language/Version**: TypeScript 5.7, Node.js ≥18 (Vercel)

**Primary Dependencies**: Next.js 16.3.5, React 19, `@supabase/ssr` (Option `global.headers`), Node `crypto` (`createHmac`, `randomBytes`). **Keine neuen Abhängigkeiten**

**Storage**: Supabase/PostgreSQL 17 – Migrationen `0008_app_key_rate_limit.sql` (additiv) und `0009_lock_api.sql` (Policies), pg_cron (vorhanden seit 003)

**Testing**: Jest-Unit-Tests (`lib/rate-limit.ts`: IP-Ermittlung, HMAC-Kennung; `lib/limits.ts`: Grenzwerte). Direkte REST-Prüfung des Schlosses, Browser-Regression mit den Skripten aus 004, Bremsen-Test lokal

**Target Platform**: Vercel (https://vegans.vercel.app), Region fra1

**Constraints**: Kein Ausfall der Online-App (FR-004) → strikte Einführungsreihenfolge. Geheimnis nie im Repo oder Browser. IP nie im Klartext

**Scale/Scope**: 3 User Stories, 13 FRs; 7 Server Actions bekommen die Bremse

## Constitution Check

Konstitution weiterhin ein leeres Template (wie 001–004), keine Gates. Ersatzweise TECH_STACK.md und 001: kein Login, keine kostenpflichtigen Pflicht-Dienste. **PASS**: keine neuen Dienste oder Abhängigkeiten; das Geheimnis liegt in den bestehenden Vercel-Umgebungsvariablen.

## Project Structure

```text
specs/005-missbrauchsschutz/   spec, plan, research, data-model, quickstart, contracts/, checklists/, tasks

supabase/migrations/
├── 0008_app_key_rate_limit.sql   # NEU: private-Schema, app_key, is_app_request, rate_limit_hits, consume_rate_limit, Cron
└── 0009_lock_api.sql             # NEU: offene Policies → *_app-Policies
lib/
├── supabase/server.ts            # globaler Header x-app-db-key
├── limits.ts                     # RATE_LIMITS
└── rate-limit.ts                 # NEU: clientSubject(), consumeRateLimit()
app/actions.ts                    # createPoll: poll_create
app/poll/[token]/actions.ts       # setDisplayName, addOption, saveVotes: write
app/poll/[token]/argument-actions.ts  # addArgument, setAgreement, deleteArgument: write
components/poll-form.tsx, display-name-dialog.tsx, option-add-form.tsx, option-list.tsx, argument-panel.tsx  # Meldung RATE_LIMITED
app/datenschutz/page.tsx          # Abschnitt Missbrauchsschutz
tests/unit/rate-limit.test.ts     # NEU
tests/integration/supabase-test-client.ts  # Header aus APP_DB_KEY
.env.local.example, README.md
```

## Deployment-Reihenfolge

1. 0008 anwenden → Fingerabdruck eintragen → `APP_DB_KEY` in Vercel + `.env.local`
2. Lokal testen (Bremse, Regression) gegen die Production-DB, noch ohne Schloss
3. Commit + Push → Vercel-Deployment → Online prüfen
4. 0009 anwenden (Schloss) → direkten Zugriff prüfen → Online prüfen
5. Bei Problemen: Notfall-Abschnitt in quickstart.md

## Complexity Tracking

Keine Verstöße.

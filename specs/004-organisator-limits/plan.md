# Implementation Plan: Organisator-Rechte und Limits für Mitglieder

**Branch**: `004-organisator-limits` | **Date**: 2026-09-25 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-organisator-limits/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Der Organisator einer Abstimmung bekommt beim Erstellen einen geheimen Admin-Link. Mit ihm ist er auf jedem Gerät Organisator und unterliegt keinen Limits. Mitglieder dürfen je Abstimmung höchstens 8 eigene Vorschläge machen und je Vorschlag höchstens 10 Contra- und 10 Pro-Argumente schreiben. Abstimmungen von vor dieser Änderung bleiben ohne Limits.

Technischer Ansatz: Der Admin-Schlüssel (256 Bit) steht nur als SHA-256-Hash in `polls.admin_key_hash`, weil `polls` für den öffentlichen Anon-Key lesbar ist. Der Klartext liegt im `httpOnly`-Cookie `admin_<token>`, das jeder Aufruf gegen den Hash prüft. Ein Route Handler `/poll/[token]/admin/[key]` setzt den Cookie und leitet auf den Teilnahme-Link weiter. Die Limits prüfen `addOptionAction` und `addArgumentAction` per Zählabfrage vor dem Insert. Dafür speichert `options` künftig `created_by_client_id`. `getPoll` liefert eine `viewer`-Info. Die verbleibenden Argumente berechnet `ArgumentPanel` aus seiner lokalen Liste.

## Technical Context

**Language/Version**: TypeScript 5.7, Node.js ≥18 (Vercel Node-Runtime)

**Primary Dependencies**: Next.js 16.3.5 (App Router, Server Actions, Route Handler), React 19, Tailwind CSS 3.4, `@supabase/ssr`, Node `crypto` (`randomBytes`, `createHash`, `timingSafeEqual`). **Keine neuen Abhängigkeiten**

**Storage**: Supabase/PostgreSQL – additive Migration `supabase/migrations/0007_organizer_limits.sql` (2 nullable Spalten, 2 Indizes)

**Testing**: Jest-Unit-Tests für die reine Logik (`lib/limits.ts`, `lib/admin-key.ts`). Browser-Validierung mit Edge + `puppeteer-core` gegen einen lokalen Production-Build mit eigener Test-Abstimmung (siehe [quickstart.md](./quickstart.md))

**Target Platform**: Web, mobile-first ab 360 px, Vercel (Production: https://vegans.vercel.app)

**Project Type**: Web application (Next.js Fullstack, ein Repo)

**Performance Goals**: Je Beitrag eine zusätzliche Zählabfrage über einen Index. Seitenaufruf ohne zusätzliche Abfrage (`ownOptionCount` aus den ohnehin geladenen Optionen)

**Constraints**: Admin-Schlüssel nie im Klartext in DB, HTML oder Client-JS für Mitglieder (FR-002, SC-004). Migration muss vor dem Code live sein und darf den alten Code nicht brechen. UI nur Deutsch. Bestehende Abstimmungen unverändert (FR-014)

**Scale/Scope**: ~130 Teilnehmer, < 20 Vorschläge je Abstimmung; 4 User Stories (P1, P1, P2, P2), 20 FRs

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Die Projekt-Konstitution (`.specify/memory/constitution.md`) ist weiterhin ein unausgefülltes Template ohne Gates (wie in 001–003). Ersatzweise gelten `TECH_STACK.md` und die Entscheidungen aus 001: kein Login, Server Actions als Schreibschnittstelle, keine kostenpflichtigen Pflicht-Drittdienste, Deutsch als einzige Sprache.

**Status vor Phase 0**: PASS (keine Gates definiert)

**Status nach Phase 1**: PASS – keine neuen Abhängigkeiten, Dienste oder Secrets. Der Admin-Link ist weiterhin ein Link, kein Login. Das RLS-/Server-Action-Muster bleibt.

## Project Structure

### Documentation (this feature)

```text
specs/004-organisator-limits/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── server-actions.md
├── checklists/
│   └── requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
supabase/migrations/
└── 0007_organizer_limits.sql        # NEU: polls.admin_key_hash, options.created_by_client_id, Indizes
lib/
├── admin-key.ts                     # NEU: Schlüssel erzeugen, hashen, prüfen (rein, testbar)
├── organizer.ts                     # NEU: Cookie admin_<token> lesen/setzen, Rolle bestimmen (next/headers)
└── limits.ts                        # NEU: Konstanten + verbleibende Beiträge berechnen (rein, testbar)
app/
├── actions.ts                       # createPoll: Schlüssel erzeugen, Hash speichern, Cookie setzen
└── poll/[token]/
    ├── actions.ts                   # getPoll: viewer; addOptionAction: client_id speichern + Limit
    ├── argument-actions.ts          # addArgumentAction: Limit
    ├── page.tsx                     # Organisator-Box, ?admin=ungueltig, viewer weiterreichen
    └── admin/[key]/route.ts         # NEU: Admin-Link öffnen
components/
├── copy-link-button.tsx             # verallgemeinert: Pfad + Beschriftung als Props
├── organizer-box.tsx                # NEU: Kennzeichnung + Admin-Link + Warnhinweis
├── option-add-form.tsx              # Zähler, Sperre, Text bei Fehler erhalten
├── option-list.tsx                  # limitsApply an ArgumentPanel
└── argument-panel.tsx               # verbleibende Argumente, Seitenwahl sperren
app/datenschutz/page.tsx             # Cookie admin_<Abstimmung>, Kennung an Vorschlägen
tests/unit/
├── admin-key.test.ts                # NEU
└── limits.test.ts                   # NEU
```

**Structure Decision**: Wie 001–003 eine Next.js-Fullstack-Anwendung. Reine Logik in `lib/` (Muster `lib/arguments.ts`), Cookie-Zugriff getrennt in `lib/organizer.ts` (Muster `lib/display-name.ts`).

## Deployment-Reihenfolge

1. Migration `0007` auf die Production-Datenbank anwenden (additiv; der alte Code ignoriert die neuen Spalten)
2. Prüfen, dass die Spalten existieren
3. Code pushen → Vercel baut und veröffentlicht automatisch
4. Kurz-Check auf Production mit einer Test-Abstimmung, danach löschen

## Complexity Tracking

Keine Verstöße, nichts zu rechtfertigen.

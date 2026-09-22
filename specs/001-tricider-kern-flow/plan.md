# Implementation Plan: Tricider Clone – Kern-Flow

**Branch**: `001-tricider-kern-flow` | **Date**: 2026-09-22 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-tricider-kern-flow/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Kern-Flow eines Tricider-Klons: Ein Organisator erstellt eine Abstimmung mit Titel und Startoptionen, erhält einen zufälligen Teilnahme-Link, und beliebige Mitglieder können diesen Link ohne Login öffnen, einen Anzeigenamen setzen, Optionen sehen/ergänzen, für mehrere Optionen stimmen (und Stimmen wieder entfernen) und ein nach Stimmenzahl sortiertes Ranking sehen. Technischer Ansatz: Next.js-Fullstack-App (API Routes/Server Actions) mit Supabase/PostgreSQL als Datenbank, RLS-basierter Zugriffskontrolle statt klassischem Login, shadcn/Tailwind für die UI.

## Technical Context

**Language/Version**: TypeScript (Next.js, aktuelle LTS-kompatible Version), Node.js ≥18

**Primary Dependencies**: Next.js (App Router, Server Actions/API Routes), shadcn/ui (Radix UI + Tailwind CSS), Supabase JS Client (`@supabase/supabase-js`, `@supabase/ssr`)

**Storage**: Supabase/PostgreSQL (Tabellen: `polls`, `options`, `votes`; Zugriffssteuerung über Row Level Security statt Benutzerkonten)

**Testing**: Jest (Unit-/Integrationstests), manuelle/Skript-basierte E2E-Validierung über `quickstart.md`

**Target Platform**: Web, mobile-first ab 360px Breite, Deployment auf Vercel (oder vergleichbar), lokale Dev-Umgebung via Docker

**Project Type**: Web application (Next.js Fullstack – ein Repo, kein separater Backend-Service)

**Performance Goals**: Seiten laden bei ~130 gleichzeitigen Testnutzern ohne spürbare Verzögerung (Standard-Webanwendungserwartung, kein Hochlast-Ziel); kein Echtzeit-Push nötig, Aktualisierung erfolgt beim (Neu-)Laden der Seite

**Constraints**: Kein Login/Accounts/Passwörter in diesem Scope; Teilnahme-Token müssen kryptographisch zufällig und nicht sequenziell sein (z. B. UUID v4 oder vergleichbar); UI ausschließlich Deutsch; kein zwingend kostenpflichtiger Drittdienst; keine WebSocket-Echtzeit-Updates erforderlich

**Scale/Scope**: ~130 Mitglieder pro Testsession (Hobby-/Stammtisch-Kontext), 3 User Stories (P1), 5 Datenbank-nahe Kernoperationen (Poll erstellen, Option lesen/hinzufügen, Stimme hinzufügen/entfernen, Ranking lesen)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Die Projekt-Konstitution (`.specify/memory/constitution.md`) ist aktuell noch ein unausgefülltes Template ohne konkrete Prinzipien. Es gibt daher keine verbindlichen Gates, gegen die geprüft werden könnte. Empfehlung: `/speckit-constitution` zu einem späteren Zeitpunkt ausführen, um Projektprinzipien (z. B. Testabdeckung, Sprache, Datenschutz-Grundsätze) festzulegen. Für diesen Plan wird ersatzweise nach gesundem Menschenverstand und den in `TECH_STACK.md` dokumentierten Stack-Entscheidungen vorgegangen.

**Status**: PASS (keine Gates definiert, keine Verstöße möglich)

## Project Structure

### Documentation (this feature)

```text
specs/001-tricider-kern-flow/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/           # Phase 1 output (/speckit-plan command)
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
app/
├── page.tsx                       # Startseite: Abstimmung erstellen (US-A1/A2/A3)
├── poll/
│   └── [token]/
│       ├── page.tsx               # Detailansicht: Optionen, Abstimmen, Ranking (US-B*, US-D*, US-E1)
│       └── actions.ts             # Server Actions: addOption, vote, unvote
├── api/
│   └── polls/
│       └── route.ts               # API Route: Poll erstellen (Alternative/Ergänzung zu Server Action)
components/
├── ui/                             # shadcn-generierte Basis-Komponenten
├── poll-form.tsx                   # Formular zum Erstellen einer Abstimmung
├── option-list.tsx                 # Liste der Optionen inkl. Stimmenanzeige/Ranking
├── option-add-form.tsx             # Formular zum Hinzufügen einer Option
└── display-name-dialog.tsx         # Dialog zur Anzeigenamen-Abfrage (US-B2)
lib/
├── supabase/
│   ├── client.ts                   # Supabase Client (Browser)
│   └── server.ts                   # Supabase Client (Server, Service Role wo nötig)
├── token.ts                        # Generierung zufälliger, nicht sequenzieller Poll-Tokens
└── display-name.ts                 # Lesen/Schreiben des Anzeigenamens (Cookie/LocalStorage)
supabase/
└── migrations/                     # SQL-Migrationen für polls/options/votes + RLS-Policies
tests/
├── unit/                           # Jest Unit-Tests (z. B. Token-Generierung, Validierung)
└── integration/                    # Jest Integrationstests (Server Actions gegen Test-DB)
```

**Structure Decision**: Next.js App Router als Single-Repo-Fullstack-Anwendung (Option "Web application", aber ohne getrenntes `backend/`+`frontend/` – Next.js API Routes/Server Actions übernehmen die Backend-Rolle direkt im selben Projekt, wie in `TECH_STACK.md` unter "Backend: Next.js fullstack" festgelegt). Datenbankzugriff ausschließlich über Supabase-Client/-Migrationen, keine eigene ORM-Schicht nötig für diesen Funktionsumfang.

## Complexity Tracking

*Keine Verstöße gegen Constitution-Gates, da die Konstitution noch keine konkreten Prinzipien enthält. Abschnitt bleibt leer.*

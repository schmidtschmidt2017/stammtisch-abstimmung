# Implementation Plan: Pro- und Contra-Argumente zu Abstimmungsoptionen

**Branch**: `002-pro-contra-argumente` | **Date**: 2026-09-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-pro-contra-argumente/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Unter jeder Option einer Abstimmung können Teilnehmer mit Anzeigenamen Pro- und Contra-Argumente schreiben, eigenen Argumenten wieder löschen und jedem Argument mit einem Klick zustimmen bzw. die Zustimmung aufheben. Die Argumente stehen aufklappbar unter der Option (Zusammenfassung „Argumente · 1 Contra · 3 Pro  Aufklappen“), in zwei Blöcken (Contra, Pro), sortiert nach Zustimmungen.

Technischer Ansatz: zwei neue Tabellen (`arguments`, `argument_agreements`) mit Unique-Constraint `(argument_id, client_id)`; drei neue Server Actions (Argument hinzufügen, Zustimmung **setzen** – idempotent mit Zielzustand statt Umschalten –, eigenes Argument löschen); `getPoll` liefert die Argumente je Option mit. Clientseitig hält eine neue Komponente `ArgumentPanel` je Option ihren eigenen Zustand (auf/zu, Entwurf, lokale Liste) und aktualisiert Zähler optimistisch, **ohne** die Seite neu zu validieren – so springt ein Argument nach dem eigenen Klick nicht weg (FR-023). Die Options-Karten werden aus dem Stimm-Formular herausgelöst; die Checkboxen hängen per `form`-Attribut am Formular, damit Klicks und Enter im Argumentbereich nie das Häkchen umschalten oder „Stimmen speichern“ auslösen (FR-020).

## Technical Context

**Language/Version**: TypeScript 5.7, Node.js ≥18 (Vercel Node-Runtime)

**Primary Dependencies**: Next.js 16.3.5 (App Router, Server Actions), React 19 (`useTransition`, `useOptimistic`), Tailwind CSS 3.4, Radix Checkbox 1.3.11 (unterstützt `form`-Prop), `@supabase/supabase-js`/`@supabase/ssr` – **keine neuen Abhängigkeiten**

**Storage**: Supabase/PostgreSQL – neue Tabellen `arguments` und `argument_agreements` (Migration `supabase/migrations/0005_arguments.sql`), RLS nach dem Muster aus 001

**Testing**: Jest Unit-Tests für die reine Logik (`lib/arguments.ts`: Validierung, Sortierung, Zusammenführen, Zusammenfassung); End-to-End-Validierung im Headless-Browser gegen einen lokalen Production-Build mit einer temporären Test-Abstimmung, die danach wieder gelöscht wird (siehe [quickstart.md](./quickstart.md))

**Target Platform**: Web, mobile-first ab 360px, Deployment auf Vercel (Production: https://vegans.vercel.app)

**Project Type**: Web application (Next.js Fullstack, ein Repo)

**Performance Goals**: Zustimmen/Aufheben für den Klickenden in < 1 s sichtbar (SC-002) – erreicht durch optimistisches Update ohne Warten auf den Server; Seite lädt mit 10 Optionen × 10 Argumenten ohne spürbare Verzögerung (2 zusätzliche Abfragen je Seitenaufruf)

**Constraints**: Keine Neusortierung nach eigenen Aktionen bis zum Neuladen (FR-023); Argumentbereich außerhalb von `<label>` und Stimm-`<form>` (FR-020); Zustand des Argumentbereichs muss Re-Render/Umsortieren der Optionen überleben (FR-002); Textlänge in Unicode-Zeichen wie Postgres `char_length` (Emoji = 1 Zeichen); UI nur Deutsch

**Scale/Scope**: ~130 Teilnehmer je Session, typischerweise < 10 Optionen mit < 20 Argumenten; 3 User Stories (P1, P1, P2), 24 FRs

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Die Projekt-Konstitution (`.specify/memory/constitution.md`) ist weiterhin ein unausgefülltes Template ohne konkrete Prinzipien (wie bereits in 001 festgestellt). Es gibt keine verbindlichen Gates. Ersatzweise gelten die Entscheidungen aus `TECH_STACK.md` und 001: kein Login, Server Actions als einzige Schreibschnittstelle, keine kostenpflichtigen Pflicht-Drittdienste, Deutsch als einzige Sprache.

**Status vor Phase 0**: PASS (keine Gates definiert)

**Status nach Phase 1**: PASS – das Design fügt keine Abhängigkeiten, Dienste oder Projekte hinzu und folgt dem RLS-/Server-Action-Muster aus 001.

## Project Structure

### Documentation (this feature)

```text
specs/002-pro-contra-argumente/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (/speckit-plan command)
├── data-model.md        # Phase 1 output (/speckit-plan command)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
├── contracts/
│   └── server-actions.md
└── tasks.md             # Phase 2 output (/speckit-tasks command - NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
supabase/migrations/
└── 0005_arguments.sql              # NEU: Tabellen arguments + argument_agreements, Indizes, RLS
lib/
└── arguments.ts                    # NEU: reine Logik – Validierung, Sortierung, Merge, Zusammenfassung
app/poll/[token]/
├── actions.ts                      # getPoll um Argumente je Option erweitern
├── argument-actions.ts             # NEU: addArgumentAction, setAgreementAction, deleteArgumentAction
└── page.tsx                        # unverändert bis auf ggf. Props
components/
├── option-list.tsx                 # Umbau: Karten außerhalb des Stimm-Formulars, Checkbox per form-Attribut
└── argument-panel.tsx              # NEU: auf-/zuklappbarer Argumentbereich je Option
tests/unit/
└── arguments.test.ts               # NEU: Unit-Tests für lib/arguments.ts
```

**Structure Decision**: Wie in 001 eine Next.js-Fullstack-Anwendung ohne getrenntes Backend. Die Argument-Actions liegen in einer eigenen Datei neben `actions.ts`, damit die bestehenden Poll-/Stimm-Actions übersichtlich bleiben. Reine, testbare Logik liegt in `lib/arguments.ts` (Muster von `lib/ranking.ts`/`lib/validation.ts`).

## Complexity Tracking

*Keine Verstöße gegen Constitution-Gates, da die Konstitution noch keine konkreten Prinzipien enthält. Abschnitt bleibt leer.*

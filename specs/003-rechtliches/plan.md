# Implementation Plan: Rechtliches – Impressum und Datenschutz

**Branch**: `003-rechtliches` | **Date**: 2026-09-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/003-rechtliches/spec.md`

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

Zwei statische Rechtsseiten (`/impressum`, `/datenschutz`), ein Footer mit beiden Links im Root-Layout (damit er auf jeder Seite erscheint), Datenschutz-Hinweise an den beiden Formularen, die Namen erheben (Namensabfrage, Abstimmung erstellen), eine tägliche Löschung von Abstimmungen älter als 6 Monate direkt in der Datenbank (pg_cron, Cascade entfernt alle abhängigen Daten) und die Verlagerung der Vercel-Funktionen nach Frankfurt (`fra1`). Betreiberangaben stehen an einer Stelle (`lib/legal.ts`), damit Impressum, Datenschutzerklärung und Hinweise nicht auseinanderlaufen.

## Technical Context

**Language/Version**: TypeScript 5.7, Node.js ≥18

**Primary Dependencies**: Next.js 16.3.5 (App Router, statisch gerenderte Seiten), Tailwind CSS 3.4 – **keine neuen Abhängigkeiten**

**Storage**: Supabase/PostgreSQL in `eu-west-2` (London); Erweiterung `pg_cron` 1.6.4 (verfügbar, noch nicht installiert); Migration `supabase/migrations/0006_retention.sql`

**Testing**: Jest-Unit-Test für die zentralen Betreiberangaben/Texte-Konstanten; SQL-Test der Löschfunktion mit zurückdatierter Test-Abstimmung; Browser-Check (Footer auf allen Seiten, 360px, keine Cookies auf Rechtsseiten); Prüfung der Region am Deployment

**Target Platform**: Web, Vercel Hobby (eine Funktionsregion wählbar), Production https://vegans.vercel.app

**Project Type**: Web application (Next.js Fullstack)

**Performance Goals**: Rechtsseiten statisch vorgerendert (kein Serveraufruf pro Besuch)

**Constraints**: Rechtsseiten ohne Cookies und ohne externe Inhalte (FR-022); Links aus Formular-Hinweisen in neuem Tab (FR-016); Löschung nachholend nach Alter, nicht nach Tag (FR-018); Löschfunktion nicht über die öffentliche Datenbank-API aufrufbar

**Scale/Scope**: 2 neue Seiten, 1 Layout-Änderung, 2 Formular-Hinweise, 1 Migration, 1 Konfigurationsdatei

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Die Konstitution ist weiterhin ein unausgefülltes Template (siehe 001/002). Keine Gates.

**Status vor Phase 0**: PASS · **Status nach Phase 1**: PASS – keine neuen Abhängigkeiten oder Dienste; `pg_cron` ist Bestandteil der bestehenden Datenbank.

## Project Structure

### Documentation (this feature)

```text
specs/003-rechtliches/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── legal-pages.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
lib/
└── legal.ts                        # NEU: Betreiberangaben, Speicherdauer, Stand-Datum (eine Quelle)
app/
├── layout.tsx                      # Footer mit Links Impressum · Datenschutz
├── impressum/page.tsx              # NEU: Impressum
└── datenschutz/page.tsx            # NEU: Datenschutzerklärung
components/
├── legal-footer.tsx                # NEU: Footer-Komponente
├── display-name-dialog.tsx         # Hinweis unter dem Namensfeld (FR-014)
└── poll-form.tsx                   # Hinweis beim Erstellen (FR-015)
supabase/migrations/
└── 0006_retention.sql              # NEU: pg_cron + delete_expired_polls() + täglicher Job
vercel.json                         # NEU: "regions": ["fra1"]
tests/unit/
└── legal.test.ts                   # NEU: Konsistenz der Betreiberangaben
```

**Structure Decision**: Wie 001/002. Rechtsseiten als Server Components ohne Datenzugriff → statisch; der Footer sitzt im Root-Layout, damit er auch auf der Fehlerseite „Abstimmung nicht gefunden“ und auf der Namensabfrage erscheint.

## Complexity Tracking

*Keine Verstöße – Abschnitt bleibt leer.*

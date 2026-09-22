---

description: "Task list template for feature implementation"
---

# Tasks: Tricider Clone – Kern-Flow

**Input**: Design documents from `/specs/001-tricider-kern-flow/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/server-actions.md, quickstart.md, DESIGN.md

**Tests**: Test-Tasks sind enthalten (Jest ist laut TECH_STACK.md bewusst als Testing-Tool gewählt), aber schlank gehalten (kein volles TDD) — je Story ein bis zwei Kern-Tests statt vollständiger Testsuiten.

**Organization**: Tasks sind nach User Story aus spec.md gruppiert (US1, US2, US3 — alle Priorität P1), damit jede Story unabhängig implementiert und getestet werden kann.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Kann parallel laufen (unterschiedliche Dateien, keine Abhängigkeiten)
- **[Story]**: Zugehörige User Story (US1, US2, US3)
- Alle Pfade sind relativ zum Repository-Root

## Path Conventions

Next.js App Router Single-Repo-Fullstack (siehe plan.md → Project Structure): `app/`, `components/`, `lib/`, `supabase/migrations/`, `tests/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Next.js-Projekt initialisieren, Tooling aus TECH_STACK.md einrichten

- [ ] T001 Next.js-Projekt (App Router, TypeScript) im Repository-Root initialisieren, `package.json`, `next.config.ts`, `tsconfig.json`, `app/layout.tsx`, `app/globals.css` anlegen
- [ ] T002 shadcn/ui initialisieren (`components.json`, `components/ui/`) und Tailwind CSS konfigurieren
- [ ] T003 [P] Design-Tokens aus [DESIGN.md](../../DESIGN.md) (OKLCH-Farben `--color-frost`, `--color-paper`, `--color-soft`, `--color-rule`, `--accent`, `--color-accent-strong`, `--color-on-accent`, `--color-ink`, `--color-inkmute`, `--radius: .625rem`, Font-Stack `"Segoe UI", Roboto, Helvetica, Arial, sans-serif`) in `app/globals.css` als CSS-Custom-Properties übernehmen
- [ ] T004 [P] ESLint + Prettier Konfiguration in `.eslintrc.json` / `.prettierrc`
- [ ] T005 [P] Jest-Setup für Unit-/Integrationstests in `jest.config.ts`, `tests/unit/`, `tests/integration/` Ordnerstruktur anlegen
- [ ] T006 [P] `Dockerfile` und `docker-compose.yml` für reproduzierbare lokale Dev-Umgebung (Next.js Dev-Server + lokaler Supabase-Stack) anlegen
- [ ] T007 Supabase-Client-Abhängigkeiten installieren (`@supabase/supabase-js`, `@supabase/ssr`) und `.env.local.example` mit `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` anlegen

**Checkpoint**: Next.js-App startet lokal (`npm run dev`) mit leerer Startseite, Design-Tokens sind geladen

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Datenbankschema, Supabase-Clients und gemeinsame Utilities, die alle User Stories brauchen

**⚠️ CRITICAL**: Keine User-Story-Arbeit beginnt vor Abschluss dieser Phase

- [ ] T008 Supabase-Migration `polls`-Tabelle in `supabase/migrations/0001_polls.sql`: Felder `id uuid pk default gen_random_uuid()`, `token uuid unique not null default gen_random_uuid()`, `title text not null`, `created_at timestamptz default now()`, Check-Constraint `length(trim(title)) BETWEEN 3 AND 120` (data-model.md)
- [ ] T009 [P] Supabase-Migration `options`-Tabelle in `supabase/migrations/0002_options.sql`: Felder `id uuid pk`, `poll_id uuid references polls(id) on delete cascade`, `text text not null`, `created_by_name text not null`, `created_at timestamptz default now()`, Check-Constraint `length(trim(text)) > 0` (data-model.md)
- [ ] T010 [P] Supabase-Migration `votes`-Tabelle in `supabase/migrations/0003_votes.sql`: Felder `id uuid pk`, `option_id uuid references options(id) on delete cascade`, `client_id uuid not null`, `display_name text not null`, `created_at timestamptz default now()`, `unique (option_id, client_id)` (data-model.md)
- [ ] T011 Row Level Security in `supabase/migrations/0004_rls.sql` aktivieren für `polls`, `options`, `votes`: `SELECT` offen für alle (`using (true)`), `INSERT`/`DELETE` ebenfalls offen für anonyme Requests (Zugriffskontrolle erfolgt über Server Actions, nicht RLS — siehe research.md Punkt 5)
- [ ] T012 [P] Supabase-Client-Helfer in `lib/supabase/client.ts` (Browser-Client) und `lib/supabase/server.ts` (Server-Client für Server Actions) implementieren
- [ ] T013 [P] Token-Generator in `lib/token.ts`: erzeugt zufälligen, nicht sequenziellen UUID-Token für neue Polls (FR-004)
- [ ] T014 [P] Anzeigename-/Client-ID-Cookie-Helfer in `lib/display-name.ts`: `getDisplayName(pollToken)`, `setDisplayName(pollToken, name)`, erzeugt bei Bedarf eine `client_id` pro Poll (FR-006/FR-007)
- [ ] T015 Basis-Layout in `app/layout.tsx`: fixiertes Hintergrundbild [public/images/hintergrund.jpg](../../public/images/hintergrund.jpg) (`fixed inset-0 object-cover -z-10` + `bg-ink/10`-Overlay) und Header mit [public/images/logo.jpg](../../public/images/logo.jpg) gemäß DESIGN.md Layout-Prinzip

**Checkpoint**: Datenbankschema steht, Supabase-Verbindung funktioniert, Grundlayout mit Hintergrundbild ist sichtbar — User-Story-Implementierung kann beginnen

---

## Phase 3: User Story 1 - Abstimmung erstellen und teilen (Priority: P1) 🎯 MVP

**Goal**: Ein Organisator kann eine Abstimmung mit Titel und Startoptionen erstellen und erhält einen kopierbaren Teilnahme-Link

**Independent Test**: Startseite öffnen, Titel + 2 Optionen eintragen, "Erstellen" klicken → Weiterleitung zur Detailansicht mit sichtbarem Link (siehe quickstart.md Szenario 1)

### Tests for User Story 1

- [ ] T016 [P] [US1] Unit-Test für Titel-Validierung (3–120 Zeichen, kein Leerstring) in `tests/unit/poll-validation.test.ts`
- [ ] T017 [P] [US1] Integrationstest für `createPoll` Server Action (Erfolgsfall + Fehlerfälle) in `tests/integration/create-poll.test.ts`

### Implementation for User Story 1

- [ ] T018 [P] [US1] `poll-form.tsx`-Komponente (Titel-Input, dynamische Options-Inputs, "Erstellen"-Button) in `components/poll-form.tsx`
- [ ] T019 [US1] `createPoll` Server Action in `app/actions.ts`: validiert Titel (`length(trim(title)) BETWEEN 3 AND 120`, FR-001/FR-002) und Optionen (mind. 2, FR-003), legt `polls`+`options`-Zeilen an, gibt `pollToken` zurück oder Fehlercode `TITLE_REQUIRED`/`OPTIONS_REQUIRED` (siehe contracts/server-actions.md)
- [ ] T020 [US1] Startseite `app/page.tsx`: bindet `poll-form.tsx` ein, ruft `createPoll` auf, leitet bei Erfolg zu `/poll/[token]` weiter, zeigt Fehlermeldung bei Validierungsfehler
- [ ] T021 [US1] Poll-Detailseite `app/poll/[token]/page.tsx` (Grundgerüst): lädt Poll per Token via `getPoll`, zeigt Titel + kopierbaren Teilnahme-Link an

**Checkpoint**: User Story 1 ist eigenständig funktionsfähig und testbar (Poll erstellen → Link erhalten)

---

## Phase 4: User Story 2 - Ohne Login teilnehmen und Optionen sehen/ergänzen (Priority: P1)

**Goal**: Ein Mitglied öffnet den Teilnahme-Link, setzt einen Anzeigenamen, sieht alle Optionen und kann eigene Optionen hinzufügen

**Independent Test**: Link aus Story 1 in neuem Browser-Profil öffnen → Namensabfrage → Optionen sichtbar → eigene Option hinzufügen erscheint sofort (siehe quickstart.md Szenario 2)

### Tests for User Story 2

- [ ] T022 [P] [US2] Integrationstest für `getPoll` (inkl. Fehlerfall ungültiges Token) in `tests/integration/get-poll.test.ts`
- [ ] T023 [P] [US2] Integrationstest für `addOption` (Erfolgsfall + leerer Text) in `tests/integration/add-option.test.ts`

### Implementation for User Story 2

- [ ] T024 [P] [US2] `display-name-dialog.tsx`-Komponente (Namensabfrage-Dialog) in `components/display-name-dialog.tsx`
- [ ] T025 [US2] `setDisplayName` Server Action in `app/poll/[token]/actions.ts`: setzt Cookie `display_name_<pollToken>` + `client_id_<pollToken>` (FR-006/FR-007)
- [ ] T026 [US2] `getPoll` Server Action in `app/poll/[token]/actions.ts`: liefert Poll-Titel + alle Optionen mit `text`, `createdByName`, `voteCount`; Fehler `NOT_FOUND` bei ungültigem Token (FR-008, Edge Case ungültiges Token)
- [ ] T027 [P] [US2] `option-list.tsx`-Komponente (zeigt Optionstext + Ersteller-Name je Option) in `components/option-list.tsx`
- [ ] T028 [P] [US2] `option-add-form.tsx`-Komponente (Textfeld + "Hinzufügen"-Button) in `components/option-add-form.tsx`
- [ ] T029 [US2] `addOption` Server Action in `app/poll/[token]/actions.ts`: validiert `length(trim(text)) > 0` (FR-010), legt `options`-Zeile mit `created_by_name` an oder gibt Fehler `TEXT_REQUIRED`/`NAME_REQUIRED` zurück
- [ ] T030 [US2] Poll-Detailseite `app/poll/[token]/page.tsx` erweitern: zeigt `display-name-dialog.tsx` bei fehlendem Anzeigenamen-Cookie, danach `option-list.tsx` + `option-add-form.tsx`

**Checkpoint**: User Stories 1 und 2 funktionieren zusammen (Poll erstellen, teilnehmen, Optionen sehen/ergänzen)

---

## Phase 5: User Story 3 - Abstimmen und Ranking sehen (Priority: P1)

**Goal**: Ein Mitglied stimmt für eine oder mehrere Optionen, kann Stimmen ändern, alle sehen ein nach Stimmen sortiertes Ranking

**Independent Test**: Für 2 Optionen abstimmen, eine Stimme zurückziehen, mit zweitem Teilnehmer abstimmen, Seite neu laden → Ranking korrekt absteigend sortiert (siehe quickstart.md Szenario 3)

### Tests for User Story 3

- [ ] T031 [P] [US3] Integrationstest für `castVote`/`removeVote` (Mehrfachauswahl + Entfernen) in `tests/integration/vote.test.ts`
- [ ] T032 [P] [US3] Integrationstest für Ranking-Sortierung (`ORDER BY votes DESC`) in `tests/integration/ranking.test.ts`

### Implementation for User Story 3

- [ ] T033 [US3] `castVote` Server Action in `app/poll/[token]/actions.ts`: Insert in `votes` mit (`option_id`, `client_id`, `display_name`), Unique-Constraint-Verstoß (`ALREADY_VOTED`) idempotent behandeln (FR-011)
- [ ] T034 [US3] `removeVote` Server Action in `app/poll/[token]/actions.ts`: Delete der `votes`-Zeile für (`option_id`, `client_id`) (FR-012)
- [ ] T035 [US3] `getPoll`/Ranking-Query erweitern: `SELECT option_id, COUNT(*) AS votes FROM votes GROUP BY option_id ORDER BY votes DESC` in Server-Query integrieren (FR-013, data-model.md Derived Data)
- [ ] T036 [US3] `option-list.tsx` erweitern: Checkboxen pro Option, "Stimmen speichern"-Button, ruft `castVote`/`removeVote` auf
- [ ] T037 [US3] Fortschrittsbalken-UI (Ranking-Anzeige) in `option-list.tsx` gemäß DESIGN.md (`bg-rule`-Schiene, `bg-accent`-Füllung) ergänzen

**Checkpoint**: Alle drei User Stories sind eigenständig funktionsfähig — vollständiger Kern-Flow nutzbar

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verbesserungen, die alle Stories betreffen

- [ ] T038 [P] Mobile-first-Check ab 360px Breite für Startseite und Poll-Detailseite (FR-016, manuell via Browser-DevTools-Emulation)
- [ ] T039 [P] Alle UI-Texte auf Deutsch prüfen (FR-015)
- [ ] T040 Edge Case: ungültiges/unbekanntes Token → Fehlerseite in `app/poll/[token]/page.tsx` (spec.md Edge Cases)
- [ ] T041 [P] `README.md` mit Setup-Anleitung (Docker, Supabase-Migrationen, `npm run dev`) aktualisieren
- [ ] T042 Vollständige manuelle Validierung aller Szenarien aus [quickstart.md](./quickstart.md) durchführen

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Keine Abhängigkeiten — kann sofort starten
- **Foundational (Phase 2)**: Abhängig von Setup — blockiert alle User Stories
- **User Stories (Phase 3–5)**: Alle abhängig von Foundational; untereinander unabhängig, aber sinnvoll in Prioritätsreihenfolge (US1 → US2 → US3), da US2 den von US1 erzeugten Poll-Token braucht und US3 die von US2 angezeigten Optionen
- **Polish (Phase 6)**: Abhängig davon, dass die gewünschten User Stories abgeschlossen sind

### User Story Dependencies

- **US1**: Keine Abhängigkeit zu anderen Stories (erzeugt aber den Poll-Token, den US2/US3 zum Testen brauchen)
- **US2**: Baut auf einem existierenden Poll (US1) auf, aber als eigener Funktionsblock unabhängig testbar
- **US3**: Baut auf sichtbaren Optionen (US2) auf, aber Abstimm-/Ranking-Logik ist ein eigener Funktionsblock

### Parallel Opportunities

- Alle mit [P] markierten Setup-Tasks (T003–T006) parallel
- T009/T010 (Options-/Votes-Migration) parallel zueinander, aber nach T008
- T012–T014 (Supabase-Clients, Token, Display-Name) parallel
- Innerhalb jeder Story: Test-Tasks [P] parallel, unabhängige Komponenten-Tasks [P] parallel

---

## Parallel Example: User Story 1

```bash
# Tests parallel:
Task: "Unit-Test Titel-Validierung in tests/unit/poll-validation.test.ts"
Task: "Integrationstest createPoll in tests/integration/create-poll.test.ts"

# Komponente parallel zu Tests:
Task: "poll-form.tsx in components/poll-form.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 (Setup) abschließen
2. Phase 2 (Foundational) abschließen — kritisch, blockiert alles
3. Phase 3 (US1) abschließen
4. **STOPP und VALIDIEREN**: US1 unabhängig testen (Poll erstellen, Link erhalten)
5. Bei Bedarf deployen/demonstrieren

### Incremental Delivery

1. Setup + Foundational → Fundament steht
2. US1 hinzufügen → testen → MVP demonstrierbar (Poll erstellen + Link)
3. US2 hinzufügen → testen → Teilnahme ohne Login + Optionen möglich
4. US3 hinzufügen → testen → vollständiger Kern-Flow inkl. Ranking

---

## Notes

- [P] Tasks = unterschiedliche Dateien, keine Abhängigkeiten
- [Story]-Label ordnet Task der jeweiligen User Story zu
- Nach jeder Task oder logischen Gruppe committen
- An jedem Checkpoint stoppen und die Story unabhängig validieren (siehe [quickstart.md](./quickstart.md))

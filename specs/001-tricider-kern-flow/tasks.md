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

- [X] T001 Next.js-Projekt (App Router, TypeScript) im Repository-Root initialisieren, `package.json`, `next.config.ts`, `tsconfig.json`, `app/layout.tsx`, `app/globals.css` anlegen
- [X] T002 shadcn/ui initialisieren (`components.json`, `components/ui/`) und Tailwind CSS konfigurieren
- [X] T003 [P] Design-Tokens aus [DESIGN.md](../../DESIGN.md) (OKLCH-Farben `--color-frost`, `--color-paper`, `--color-soft`, `--color-rule`, `--accent`, `--color-accent-strong`, `--color-on-accent`, `--color-ink`, `--color-inkmute`, `--radius: .625rem`, Font-Stack `"Segoe UI", Roboto, Helvetica, Arial, sans-serif`) in `app/globals.css` als CSS-Custom-Properties übernehmen
- [X] T004 [P] ESLint + Prettier Konfiguration — als `eslint.config.mjs` (ESLint 9 Flat Config, `.eslintrc.json` wird von ESLint 9 nicht mehr unterstützt) statt `.eslintrc.json`; `.prettierrc` wie geplant
- [X] T005 [P] Jest-Setup für Unit-/Integrationstests in `jest.config.ts`, `tests/unit/`, `tests/integration/` Ordnerstruktur anlegen
- [X] T006 [P] `Dockerfile` und `docker-compose.yml` für reproduzierbare lokale Dev-Umgebung angelegt (App-Container; lokale Supabase-DB läuft separat via `npx supabase start`, siehe quickstart.md)
- [X] T007 Supabase-Client-Abhängigkeiten installiert (`@supabase/supabase-js`, `@supabase/ssr`) und `.env.local.example` mit `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` angelegt

**Checkpoint**: Next.js-App startet lokal (`npm run dev`) mit leerer Startseite, Design-Tokens sind geladen

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Datenbankschema, Supabase-Clients und gemeinsame Utilities, die alle User Stories brauchen

**⚠️ CRITICAL**: Keine User-Story-Arbeit beginnt vor Abschluss dieser Phase

- [X] T008 Supabase-Migration `polls`-Tabelle in `supabase/migrations/0001_polls.sql`: Felder `id uuid pk default gen_random_uuid()`, `token uuid unique not null default gen_random_uuid()`, `title text not null`, `created_at timestamptz default now()`, Check-Constraint `length(trim(title)) BETWEEN 3 AND 120` (data-model.md)
- [X] T009 [P] Supabase-Migration `options`-Tabelle in `supabase/migrations/0002_options.sql`: Felder `id uuid pk`, `poll_id uuid references polls(id) on delete cascade`, `text text not null`, `created_by_name text not null`, `created_at timestamptz default now()`, Check-Constraint `length(trim(text)) > 0` (data-model.md)
- [X] T010 [P] Supabase-Migration `votes`-Tabelle in `supabase/migrations/0003_votes.sql`: Felder `id uuid pk`, `option_id uuid references options(id) on delete cascade`, `client_id uuid not null`, `display_name text not null`, `created_at timestamptz default now()`, `unique (option_id, client_id)` (data-model.md)
- [X] T011 Row Level Security in `supabase/migrations/0004_rls.sql` aktivieren für `polls`, `options`, `votes`: `SELECT` offen für alle (`using (true)`), `INSERT`/`DELETE` ebenfalls offen für anonyme Requests (Zugriffskontrolle erfolgt über Server Actions, nicht RLS — siehe research.md Punkt 5)
- [X] T012 [P] Supabase-Client-Helfer in `lib/supabase/client.ts` (Browser-Client) und `lib/supabase/server.ts` (Server-Client für Server Actions) implementieren
- [X] T013 [P] Token-Generator in `lib/token.ts`: erzeugt zufälligen, nicht sequenziellen UUID-Token für neue Polls (FR-004)
- [X] T014 [P] Anzeigename-/Client-ID-Cookie-Helfer in `lib/display-name.ts`: `getParticipantIdentity(pollToken)`, `persistDisplayName(pollToken, name)`, erzeugt bei Bedarf eine `client_id` pro Poll (FR-006/FR-007)
- [X] T015 Basis-Layout in `app/layout.tsx`: fixiertes Hintergrundbild [public/images/hintergrund.jpg](../../public/images/hintergrund.jpg) (`fixed inset-0 object-cover` + `bg-ink/10`-Overlay) und Header mit [public/images/logo.jpg](../../public/images/logo.jpg) gemäß DESIGN.md Layout-Prinzip

**Checkpoint**: Datenbankschema steht, Supabase-Verbindung funktioniert, Grundlayout mit Hintergrundbild ist sichtbar — User-Story-Implementierung kann beginnen

---

## Phase 3: User Story 1 - Abstimmung erstellen und teilen (Priority: P1) 🎯 MVP

**Goal**: Ein Organisator kann eine Abstimmung mit Titel und Startoptionen erstellen und erhält einen kopierbaren Teilnahme-Link

**Independent Test**: Startseite öffnen, Titel + 2 Optionen eintragen, "Erstellen" klicken → Weiterleitung zur Detailansicht mit sichtbarem Link (siehe quickstart.md Szenario 1)

### Tests for User Story 1

- [X] T016 [P] [US1] Unit-Test für Titel-Validierung (3–120 Zeichen, kein Leerstring) in `tests/unit/poll-validation.test.ts`
- [X] T017 [P] [US1] Integrationstest für `createPoll` (DB-Ebene, Erfolgsfall + Fehlerfälle) in `tests/integration/create-poll.test.ts`

### Implementation for User Story 1

- [X] T018 [P] [US1] `poll-form.tsx`-Komponente (Titel-Input, dynamische Options-Inputs, "Erstellen"-Button) in `components/poll-form.tsx`
- [X] T019 [US1] `createPoll` Server Action in `app/actions.ts`: validiert Titel (FR-001/FR-002) und Optionen (mind. 2, FR-003), legt `polls`+`options`-Zeilen an, leitet bei Erfolg direkt zu `/poll/[token]` weiter oder gibt Fehlercode `TITLE_REQUIRED`/`OPTIONS_REQUIRED` zurück (siehe contracts/server-actions.md)
- [X] T020 [US1] Startseite `app/page.tsx`: bindet `poll-form.tsx` ein, zeigt Fehlermeldung bei Validierungsfehler
- [X] T021 [US1] Poll-Detailseite `app/poll/[token]/page.tsx` (Grundgerüst): lädt Poll per Token via `getPoll`, zeigt Titel + kopierbaren Teilnahme-Link (`components/copy-link-button.tsx`) an

**Checkpoint**: User Story 1 ist eigenständig funktionsfähig und testbar (Poll erstellen → Link erhalten)

---

## Phase 4: User Story 2 - Ohne Login teilnehmen und Optionen sehen/ergänzen (Priority: P1)

**Goal**: Ein Mitglied öffnet den Teilnahme-Link, setzt einen Anzeigenamen, sieht alle Optionen und kann eigene Optionen hinzufügen

**Independent Test**: Link aus Story 1 in neuem Browser-Profil öffnen → Namensabfrage → Optionen sichtbar → eigene Option hinzufügen erscheint sofort (siehe quickstart.md Szenario 2)

### Tests for User Story 2

- [X] T022 [P] [US2] Integrationstest für `getPoll` (DB-Ebene, inkl. Fehlerfall ungültiges Token) in `tests/integration/get-poll.test.ts`
- [X] T023 [P] [US2] Integrationstest für `addOption` (DB-Ebene, Erfolgsfall + leerer Text) in `tests/integration/add-option.test.ts`

### Implementation for User Story 2

- [X] T024 [P] [US2] `display-name-dialog.tsx`-Komponente (Namensabfrage-Dialog) in `components/display-name-dialog.tsx`
- [X] T025 [US2] `setDisplayNameAction` Server Action in `app/poll/[token]/actions.ts`: setzt Cookie `display_name_<pollToken>` + `client_id_<pollToken>` (FR-006/FR-007)
- [X] T026 [US2] `getPoll` in `app/poll/[token]/actions.ts`: liefert Poll-Titel + alle Optionen mit `text`, `createdByName`, `voteCount`, `votedByMe`; Fehler `NOT_FOUND` bei ungültigem Token (FR-008, Edge Case ungültiges Token)
- [X] T027 [P] [US2] `option-list.tsx`-Komponente (zeigt Optionstext + Ersteller-Name je Option) in `components/option-list.tsx`
- [X] T028 [P] [US2] `option-add-form.tsx`-Komponente (Textfeld + "Hinzufügen"-Button) in `components/option-add-form.tsx`
- [X] T029 [US2] `addOptionAction` Server Action in `app/poll/[token]/actions.ts`: validiert Text (FR-010), legt `options`-Zeile mit `created_by_name` an oder gibt Fehler `TEXT_REQUIRED`/`NAME_REQUIRED` zurück
- [X] T030 [US2] Poll-Detailseite `app/poll/[token]/page.tsx` erweitert: zeigt `display-name-dialog.tsx` bei fehlendem Anzeigenamen-Cookie, danach `option-list.tsx` + `option-add-form.tsx`

**Checkpoint**: User Stories 1 und 2 funktionieren zusammen (Poll erstellen, teilnehmen, Optionen sehen/ergänzen)

---

## Phase 5: User Story 3 - Abstimmen und Ranking sehen (Priority: P1)

**Goal**: Ein Mitglied stimmt für eine oder mehrere Optionen, kann Stimmen ändern, alle sehen ein nach Stimmen sortiertes Ranking

**Independent Test**: Für 2 Optionen abstimmen, eine Stimme zurückziehen, mit zweitem Teilnehmer abstimmen, Seite neu laden → Ranking korrekt absteigend sortiert (siehe quickstart.md Szenario 3)

### Tests for User Story 3

- [X] T031 [P] [US3] Integrationstest für Mehrfachauswahl, Unique-Constraint und Stimme-entfernen (DB-Ebene) in `tests/integration/vote.test.ts`
- [X] T032 [P] [US3] Unit-Test für Ranking-Sortierfunktion in `tests/unit/ranking.test.ts` (reine Sortierlogik in `lib/ranking.ts` extrahiert, statt separatem DB-Integrationstest — Ranking selbst end-to-end im Browser gegen die echte Supabase-Instanz verifiziert)

### Implementation for User Story 3

- [X] T033 [US3] Abweichung von contracts/server-actions.md: `castVote`/`removeVote` zu einer einzigen `saveVotesAction` in `app/poll/[token]/actions.ts` zusammengefasst — gleicht alle angehakten Checkboxen in einem "Stimmen speichern"-Klick mit den gespeicherten Stimmen ab (Insert fehlender, Delete entfernter), passend zum "Stimmen speichern"-Button-Pattern aus DESIGN.md/Prototyp (FR-011)
- [X] T034 [US3] Stimme-Entfernen ist Teil von `saveVotesAction` (siehe T033): Delete der `votes`-Zeile(n), die nicht mehr angehakt sind (FR-012)
- [X] T035 [US3] `getPoll` liefert `voteCount` (aggregiert) und `votedByMe` pro Option, sortiert über `lib/ranking.ts` `sortByVoteCountDescending` (FR-013, data-model.md Derived Data)
- [X] T036 [US3] `option-list.tsx`: Checkboxen pro Option (Radix Checkbox mit nativer Formular-Teilnahme), ein gemeinsamer "Stimmen speichern"-Button ruft `saveVotesAction` auf
- [X] T037 [US3] Fortschrittsbalken-UI (Ranking-Anzeige) in `option-list.tsx` gemäß DESIGN.md (`bg-rule`-Schiene, `bg-accent`-Füllung) ergänzt

**Checkpoint**: Alle drei User Stories sind eigenständig funktionsfähig — vollständiger Kern-Flow nutzbar

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verbesserungen, die alle Stories betreffen

- [X] T038 [P] Mobile-first-Check ab 360px Breite für Startseite verifiziert (Browser-Viewport-Emulation) — alle Kernfunktionen bedienbar (FR-016)
- [X] T039 [P] Alle UI-Texte auf Deutsch geprüft (FR-015)
- [X] T040 Edge Case: ungültiges/unbekanntes Token → Fehlerseite in `app/poll/[token]/page.tsx`, im Browser gegen die echte Supabase-Instanz verifiziert (spec.md Edge Cases)
- [X] T041 [P] `README.md` mit Setup-Anleitung aktualisiert
- [X] T042 Vollständige manuelle Validierung aller Szenarien aus [quickstart.md](./quickstart.md) im Browser gegen das verbundene Supabase-Projekt durchgeführt (Poll erstellen, Link, Name setzen, Option hinzufügen, Mehrfachauswahl, Stimme entfernen, Ranking, ungültiges Token, 360px-Ansicht)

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

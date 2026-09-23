---

description: "Task list for feature 002 – Pro- und Contra-Argumente"
---

# Tasks: Pro- und Contra-Argumente zu Abstimmungsoptionen

**Input**: Design documents from `/specs/002-pro-contra-argumente/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/server-actions.md](./contracts/server-actions.md), [quickstart.md](./quickstart.md)

**Tests**: Unit-Tests für die reine Logik in `lib/arguments.ts` sind laut [plan.md](./plan.md) (Testing) vorgesehen; Datenbank- und UI-Verhalten wird per Browser-Validierung nach [quickstart.md](./quickstart.md) geprüft (keine Integrationstests gegen die Produktionsdatenbank).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Pfade relativ zum Repo-Root (Next.js-Fullstack, siehe plan.md → Project Structure)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Datenbankschema für Argumente und Zustimmungen

- [ ] T001 Migration `supabase/migrations/0005_arguments.sql` anlegen: Tabelle `arguments` mit `id uuid primary key default gen_random_uuid()`, `option_id uuid not null references options (id) on delete cascade`, `side text not null` mit `check (side in ('pro', 'contra'))`, `text text not null` mit `check (char_length(trim(text)) between 1 and 300)`, `created_by_name text not null`, `created_by_client_id uuid not null`, `created_at timestamptz not null default now()`, Index `arguments_option_id_idx on (option_id)`; Tabelle `argument_agreements` mit `id uuid primary key default gen_random_uuid()`, `argument_id uuid not null references arguments (id) on delete cascade`, `client_id uuid not null`, `created_at timestamptz not null default now()`, `constraint argument_agreements_argument_client_unique unique (argument_id, client_id)`; RLS aktivieren und Policies `select`/`insert`/`delete` mit `using (true)` bzw. `with check (true)` für beide Tabellen (Muster `0004_rls.sql`, Kommentar mit Verweis auf research.md Punkt 7)
- [ ] T002 Migration T001 per Supabase-MCP `apply_migration` (Name `0005_arguments`) auf das Projekt anwenden, danach `list_tables` (beide Tabellen mit RLS) und `get_advisors` (security + performance) prüfen; nur rein additive Änderungen, bestehende Tabellen unberührt (SC-006)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Gemeinsame Typen, reine Logik und Datenladen, auf die alle drei Stories aufbauen

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [ ] T003 [P] `lib/arguments.ts` anlegen: Typen `ArgumentSide = "pro" | "contra"` und `ArgumentView` (`id`, `side`, `text`, `createdByName`, `createdAt` ISO-String, `agreementCount`, `agreedByMe`, `isMine`) laut contracts/server-actions.md; Konstante `MAX_ARGUMENT_LENGTH = 300`; `argumentLength(text)` zählt Unicode-Codepoints (`[...text.trim()].length`, research.md Punkt 6); `validateArgument({ side, text })` → `null | "SIDE_REQUIRED" | "TEXT_REQUIRED" | "TEXT_TOO_LONG"` (Reihenfolge wie im Contract, „keine Seite gewählt“ zuerst); `sortArguments(list)` → erst Block Pro, dann Contra, je Block `agreementCount` absteigend, bei Gleichstand `createdAt` aufsteigend (FR-004); `summarizeArguments(list)` → `{ pro, contra }` (FR-001); `mergeArguments(prev, next)` → bekannte IDs behalten ihre Reihenfolge und übernehmen Felder aus `next`, neue IDs werden am Ende ihres Blocks angehängt, fehlende entfernt (research.md Punkt 3, FR-023)
- [ ] T004 [P] `tests/unit/arguments.test.ts` anlegen: Tests für `argumentLength` (Emoji zählt 1, Rand-Leerzeichen zählen nicht, genau 300 ok, 301 zu lang), `validateArgument` (alle vier Ergebnisse inkl. Reihenfolge), `sortArguments` (Beispiel aus US2/AC5: Pro 1/5/3 und Contra 2/4 → Pro 5,3,1 dann Contra 4,2; Gleichstand → älteres zuerst; Original-Array unverändert), `summarizeArguments`, `mergeArguments` (Reihenfolge bleibt trotz geänderter Zähler, neues Argument ans Blockende, gelöschtes entfernt, Zähler aus `next`)
- [ ] T005 `getPoll` in `app/poll/[token]/actions.ts` erweitern: `PollOption` um `arguments: ArgumentView[]` ergänzen; nach dem Laden der Optionen alle `arguments` der Options-IDs (`id, option_id, side, text, created_by_name, created_by_client_id, created_at`) und deren `argument_agreements` (`argument_id, client_id`) laden, `agreementCount`, `agreedByMe` und `isMine` (Vergleich mit `clientId`, `created_by_client_id` wird NICHT ausgeliefert) berechnen, je Option mit `sortArguments` sortieren; Stimmen/Ranking unverändert lassen (FR-019)
- [ ] T006 `app/poll/[token]/argument-actions.ts` anlegen (`"use server"`): gemeinsame Hilfsfunktion, die Identität per `getParticipantIdentity(pollToken)` liest (ohne `displayName` oder `clientId` → `NAME_REQUIRED`, FR-018) und die Poll-ID per Token ermittelt; Hilfsfunktion, die prüft, dass eine Option bzw. ein Argument (über `arguments.option_id → options.poll_id`) zur Abstimmung des Tokens gehört (sonst `NOT_FOUND`); KEIN `revalidatePath` in diesem Modul (research.md Punkt 3)

**Checkpoint**: Schema, Logik und Datenladen stehen – die Stories können beginnen

---

## Phase 3: User Story 1 - Pro- und Contra-Argumente schreiben und sehen (Priority: P1) 🎯 MVP

**Goal**: Unter jeder Option aufklappbare Argumente mit Zusammenfassung; Teilnehmer mit Namen schreiben Pro-/Contra-Argumente

**Independent Test**: Teilnehmer A schreibt unter einer Option ein Pro- und ein Contra-Argument; Teilnehmer B sieht nach dem Neuladen beide mit „von A“ und korrekter Kennzeichnung (quickstart.md Szenario 1)

### Implementation for User Story 1

- [ ] T007 [US1] `addArgumentAction(pollToken, { optionId, side, text })` in `app/poll/[token]/argument-actions.ts`: Identität prüfen → `validateArgument` → Option gehört zur Abstimmung → Insert mit getrimmtem Text, `created_by_name = displayName`, `created_by_client_id = clientId`; Rückgabe `{ argument: ArgumentView }` mit `agreementCount: 0`, `agreedByMe: false`, `isMine: true` bzw. `{ error: "NAME_REQUIRED" | "SIDE_REQUIRED" | "TEXT_REQUIRED" | "TEXT_TOO_LONG" | "NOT_FOUND" | "UNKNOWN" }` (DB-Fehler → `UNKNOWN`)
- [ ] T008 [US1] `components/option-list.tsx` umbauen (research.md Punkte 4 und 5): Liste als `<div>` mit Karten `key={option.id}`; je Karte das bisherige `<label>` (Text mit `min-w-0 break-words`, „von …“, Stimmenzahl, Checkbox, Balken) und darunter – außerhalb des `<label>` – `<ArgumentPanel pollToken optionId arguments />`; Checkbox mit `form="votes-form"` und `key={`${option.id}:${option.votedByMe}`}`, das `key={votesKey}` am Formular entfernen; `<form id="votes-form" action={formAction}>` nur noch mit Ranking-Hinweis, „Stimmen speichern“ und Meldungen, nach der Liste
- [ ] T009 [US1] `components/argument-panel.tsx` anlegen (`"use client"`) – Anzeige: lokaler Zustand `expanded` (initial `false`), lokale Liste aus Props, bei neuen Props per `mergeArguments` zusammenführen; Kopf-`<button type="button" aria-expanded aria-controls>` „Argumente: {pro} Pro · {contra} Contra ▸/▾“ (FR-001/FR-002); aufgeklappt Block Pro, dann Block Contra (leere Blöcke entfallen, FR-004), je Argument Kennzeichen „+ Pro“ / „− Contra“ (nicht nur Farbe, FR-003), Text mit `min-w-0 break-words`, „von {createdByName}“, Zustimmungszahl rechts daneben (optisch anders als die Stimmenzahl der Option); ohne Argumente „Noch keine Argumente“
- [ ] T010 [US1] `components/argument-panel.tsx` – Eingabe am Ende des aufgeklappten Bereichs: eigenes `<form>` mit Pro/Contra-Auswahl ohne Vorauswahl (z. B. zwei Umschalt-Knöpfe mit `aria-pressed`), Textfeld (Input, `text-base`) mit Zähler „{argumentLength}/300“, Knopf „Hinzufügen“; Absenden (Knopf oder Enter) per `useTransition` → `addArgumentAction`; Knopf während der Anfrage gesperrt (FR-024); Erfolg → Argument am Ende seines Blocks lokal anhängen, Feld leeren, Seitenwahl zurücksetzen (FR-007/FR-023); Fehler → Meldung laut FR-008 bzw. contracts (NAME_REQUIRED → „Bitte gib zuerst deinen Namen ein.“, UNKNOWN → „Speichern fehlgeschlagen. Bitte versuche es erneut.“), Text und Seitenwahl bleiben erhalten; clientseitig vorab `validateArgument` (gleiche Meldungen)
- [ ] T011 [US1] `app/poll/[token]/page.tsx` prüfen/anpassen: `OptionList` erhält die erweiterten Optionen inkl. `arguments`; ohne Anzeigenamen bleibt es bei der Namensabfrage (FR-006, US1/AC6)

**Checkpoint**: US1 vollständig nutzbar – Argumente schreiben, sehen, auf-/zuklappen

---

## Phase 4: User Story 2 - Argumenten zustimmen und Zustimmung aufheben (Priority: P1)

**Goal**: Ein Klick stimmt zu, ein zweiter hebt auf; Zähler sofort sichtbar, höchstens eine Zustimmung je Person, keine Umsortierung bis zum Neuladen

**Independent Test**: Zwei Teilnehmer stimmen demselben Argument zu (2), einer hebt auf (1); Doppelklick ergibt genau eine Zustimmung, nach Neuladen gleicher Stand (quickstart.md Szenario 2)

### Implementation for User Story 2

- [ ] T012 [US2] `setAgreementAction(pollToken, { argumentId, agree })` in `app/poll/[token]/argument-actions.ts`: Identität prüfen → Argument gehört zur Abstimmung (sonst `NOT_FOUND`) → `agree=true`: Insert in `argument_agreements` per `upsert(..., { onConflict: "argument_id,client_id", ignoreDuplicates: true })`; `agree=false`: Delete mit `argument_id` + `client_id`; danach Zustimmungen des Arguments zählen; Rückgabe `{ agreed, agreementCount }` bzw. `{ error: "NAME_REQUIRED" | "NOT_FOUND" | "UNKNOWN" }`; Zielzustand statt Umschalten (research.md Punkt 2), eigenes Argument erlaubt (FR-017)
- [ ] T013 [US2] `components/argument-panel.tsx` – Zustimmen-Knopf je Argument: Beschriftung „👍 {Anzahl} Zustimmen“ bzw. „👍 {Anzahl} Zugestimmt ✓“ mit `aria-pressed` (FR-016, nicht nur Farbe); Klick → sofort lokal Zähler ±1 und Markierung umschalten (optimistisch, SC-002), Knopf bis zur Antwort gesperrt, weitere Klicks ignoriert (FR-024), `setAgreementAction` mit dem **neuen Zielzustand**; Erfolg → Zähler/Markierung aus der Antwort übernehmen; `NOT_FOUND` → Argument lokal entfernen und Hinweis „Dieses Argument wurde inzwischen gelöscht.“; `UNKNOWN`/`NAME_REQUIRED` → vorherigen Stand wiederherstellen und Meldung; Position des Arguments ändert sich nicht (FR-023, US2/AC8)
- [ ] T014 [US2] Sicherstellen, dass nach „Stimmen speichern“ / „Option hinzufügen“ (die weiterhin `revalidatePath` aufrufen) eingehende neue Props in `components/argument-panel.tsx` per `mergeArguments` übernommen werden: Aufklapp-Zustand, Entwurfstext und Seitenwahl bleiben erhalten, Reihenfolge bleibt, Zähler werden aktualisiert (FR-002, US1/AC8)

**Checkpoint**: US1 und US2 funktionieren zusammen; Häkchen der Optionen bleiben unberührt (FR-020)

---

## Phase 5: User Story 3 - Eigenes Argument löschen (Priority: P2)

**Goal**: Verfasser löscht eigenes Argument nach Sicherheitsabfrage; fremde Argumente nicht löschbar

**Independent Test**: Eigenes Argument mit Zustimmungen löschen → für alle verschwunden; bei fremden Argumenten kein Löschen-Knopf, direkte Löschanfrage abgelehnt (quickstart.md Szenario 4)

### Implementation for User Story 3

- [ ] T015 [US3] `deleteArgumentAction(pollToken, { argumentId })` in `app/poll/[token]/argument-actions.ts`: Identität prüfen → Argument gehört zur Abstimmung → `delete` mit Filter `id = argumentId` **und** `created_by_client_id = clientId`, gelöschte Zeilen per `.select("id")` zählen; 0 Zeilen → `NOT_FOUND` (fremd oder schon gelöscht, FR-012/US3-AC4); Erfolg `{ deleted: true }`; Zustimmungen entfallen per Cascade (FR-011)
- [ ] T016 [US3] `components/argument-panel.tsx` – bei `isMine` einen Knopf „Löschen“ anzeigen, sonst keinen (US3/AC1); Klick → `window.confirm("Dieses Argument wirklich löschen? Zustimmungen gehen dabei verloren.")`; Abbrechen → nichts; Bestätigen → Knopf gesperrt, `deleteArgumentAction`; Erfolg oder `NOT_FOUND` → lokal entfernen (bei `NOT_FOUND` Hinweis „Dieses Argument wurde inzwischen gelöscht.“); `UNKNOWN` → Meldung, Argument bleibt

**Checkpoint**: Alle drei Stories vollständig

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Qualität, Validierung, Auslieferung

- [ ] T017 `npm test`, `npx tsc --noEmit`, `npx eslint app components lib tests` und `npx next build` ausführen; alle Fehler beheben
- [ ] T018 Browser-Validierung nach `specs/002-pro-contra-argumente/quickstart.md` (Szenarien 1–4 + Edge Cases) gegen lokalen Production-Build mit einer temporären Test-Abstimmung (headless Edge, 360px und Desktop): insbesondere FR-020 (Häkchen bleiben, Enter löst kein „Stimmen speichern“ aus), US2/AC3 (Doppelklick), US2/AC8 (keine Umsortierung), US1/AC8 (Entwurf überlebt „Stimmen speichern“), kein seitliches Scrollen bei 360px; Test-Abstimmung danach löschen
- [ ] T019 Unabhängiges Code-Review der Änderungen (Korrektheit, FR-Abdeckung, Sicherheit der Server Actions); bestätigte Befunde beheben
- [ ] T020 Commit, Push auf `main` (Vercel-Deployment), Live-Check auf https://vegans.vercel.app, Tag `v1.3` mit GitHub-Release, Info-Mail an schmidt@schmidtschmidt.de

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 → T002 (Migration schreiben, dann anwenden)
- **Foundational (Phase 2)**: T003 ∥ T004 (T004 testet T003); T005 braucht T003 und T002; T006 braucht T003 – BLOCKS all user stories
- **US1 (Phase 3)**: nach Phase 2; T007 → (T008, T009) → T010 → T011
- **US2 (Phase 4)**: nach US1 (nutzt `ArgumentPanel`); T012 → T013 → T014
- **US3 (Phase 5)**: nach US1; T015 → T016 (unabhängig von US2)
- **Polish (Phase 6)**: nach allen Stories; T017 → T018 → T019 → T020

### User Story Dependencies

- **US1 (P1)**: nur Foundational
- **US2 (P1)**: braucht die Anzeige aus US1 (`ArgumentPanel`), ist aber eigenständig testbar
- **US3 (P2)**: braucht die Anzeige aus US1, unabhängig von US2

### Within Each User Story

- Server Action vor UI; UI-Tasks in `components/argument-panel.tsx` nacheinander (gleiche Datei)

### Parallel Opportunities

- T003 und T004 parallel (verschiedene Dateien)
- Nach US1: US2 (T012–T014) und US3 (T015–T016) könnten parallel laufen, berühren aber beide `argument-actions.ts` und `argument-panel.tsx` – daher sequenziell empfohlen

---

## Parallel Example: Foundational

```text
Task: "T003 lib/arguments.ts – Typen, Validierung, Sortierung, Merge, Zusammenfassung"
Task: "T004 tests/unit/arguments.test.ts – Unit-Tests für lib/arguments.ts"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 1 + 2 (Schema, Logik, Datenladen)
2. Phase 3 (US1) → Argumente schreiben und sehen
3. **STOP and VALIDATE**: quickstart.md Szenario 1

### Incremental Delivery

1. Setup + Foundational → Grundlage
2. US1 → Argumente sichtbar/schreibbar
3. US2 → Zustimmungen (Kern des Wunsches)
4. US3 → Löschen
5. Polish → Tests, Browser-Validierung, Review, Release v1.3

---

## Notes

- [P] tasks = different files, no dependencies
- Argument-Actions rufen nie `revalidatePath` auf (FR-023)
- Argumentbereich liegt nie innerhalb von `<label>` oder Stimm-`<form>` (FR-020)
- Keine Tests gegen echte Abstimmungen; Test-Abstimmung nach der Validierung löschen

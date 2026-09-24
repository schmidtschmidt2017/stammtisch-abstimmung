---

description: "Task list for feature 003 – Rechtliches (Impressum, Datenschutz)"
---

# Tasks: Rechtliches – Impressum und Datenschutz

**Input**: Design documents from `/specs/003-rechtliches/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/legal-pages.md](./contracts/legal-pages.md), [quickstart.md](./quickstart.md)

**Tests**: Ein Unit-Test für die zentralen Betreiberangaben (plan.md → Testing); Löschfunktion per SQL-Test, Seiten per Browser-Check nach quickstart.md.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1–US4 aus spec.md

---

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 `lib/legal.ts` anlegen: `OPERATOR` (`name: "Jürgen Schmidt"`, `street: "Eberlestr. 3"`, `postalCodeCity: "86157 Augsburg"`, `email: "schmidt@schmidtschmidt.de"`), `RETENTION_MONTHS = 6`, `COOKIE_MAX_AGE_LABEL = "1 Jahr"`, `SUPERVISORY_AUTHORITY` (BayLDA, Promenade 18, 91522 Ansbach, https://www.lda.bayern.de), `LEGAL_STAND = "September 2026"` (research.md Punkt 8)
- [X] T002 [P] `tests/unit/legal.test.ts`: prüft, dass `OPERATOR`-Felder nicht leer sind, E-Mail ein `@` enthält, `RETENTION_MONTHS === 6`

---

## Phase 2: Foundational (Blocking Prerequisites)

- [X] T003 `components/legal-footer.tsx` anlegen: `<footer>` mit Links „Impressum“ (`/impressum`) und „Datenschutz“ (`/datenschutz`), getrennt durch „·“, zentriert, Tippfläche ≥ 32px, Kontrast auf Hintergrundbild (z. B. Text auf halbtransparenter Fläche) – contracts/legal-pages.md → Footer
- [X] T004 `app/layout.tsx`: `<LegalFooter />` unter `<main>` einbinden (relative z-10), damit er auf jeder Seite inkl. Fehlerseite und Namensabfrage erscheint (FR-001)

**Checkpoint**: Footer überall sichtbar – Links führen noch ins Leere, bis US1 fertig ist

---

## Phase 3: User Story 1 - Impressum und Datenschutz jederzeit erreichen (Priority: P1) 🎯 MVP

**Goal**: Beide Rechtsseiten mit allen Pflichtangaben, statisch, ohne Cookies

**Independent Test**: quickstart.md Szenario 1

- [X] T005 [P] [US1] `app/impressum/page.tsx`: `metadata.title` „Impressum – Stammtisch-Abstimmung“; Card mit Überschrift „Impressum“, „Angaben gemäß § 5 DDG“, Name/Straße/PLZ-Ort aus `OPERATOR`, E-Mail als `mailto:`-Link (`break-all`), Hinweis „Die Inhalte der Abstimmungen (Titel, Optionen, Argumente) stammen von den jeweiligen Teilnehmenden.“, Links „Datenschutz“ und „← Zur Startseite“ (FR-003/FR-004)
- [X] T006 [P] [US1] `app/datenschutz/page.tsx`: `metadata.title` „Datenschutz – Stammtisch-Abstimmung“; Gliederung laut contracts/legal-pages.md (12 Abschnitte) mit Inhalten laut research.md Punkt 1–5: Verantwortlicher aus `OPERATOR`; Cookie-Tabelle `display_name_<Token>` / `client_id_<Token>` (Inhalt, Zweck, Laufzeit `COOKIE_MAX_AGE_LABEL`, § 25 Abs. 2 Nr. 2 TDDDG); Rechtsgrundlage Art. 6 Abs. 1 lit. f DSGVO je Verarbeitung; wer sieht was (FR-008); Empfänger Vercel (Frankfurt am Main, Sitz USA), Supabase (London/UK, Sitz USA, Angemessenheitsbeschluss UK), Resend (USA) mit DPF bzw. Standardvertragsklauseln (FR-009); Speicherdauer `RETENTION_MONTHS` Monate, Cookies 1 Jahr, Benachrichtigungs-Mails höchstens 6 Monate (FR-010); Rechte inkl. Art. 21 und Ausübung per E-Mail mit Link + Name (FR-011); BayLDA aus `SUPERVISORY_AUTHORITY` (FR-012); keine Pflicht/Pseudonym, kein Tracking, keine externen Schriften, keine automatisierte Entscheidung (FR-013); „Stand: `LEGAL_STAND`“; Links „Impressum“ und „← Zur Startseite“; lange URLs/E-Mails mit `break-words`

**Checkpoint**: US1 vollständig

---

## Phase 4: User Story 2 - Beim Eingeben von Daten informiert werden (Priority: P1)

**Goal**: Hinweise mit Datenschutz-Link direkt an beiden Formularen

**Independent Test**: quickstart.md Szenario 2

- [X] T007 [P] [US2] `components/display-name-dialog.tsx`: bisherigen Hilfetext ergänzen bzw. unter das Formular setzen: „Dein Name wird gespeichert und ist für alle mit dem Link sichtbar. Der Betreiber erhält eine E-Mail mit deinem Namen und der Uhrzeit. Ein Spitzname ist möglich.“ + Link „Datenschutz“ (`/datenschutz`, `target="_blank" rel="noopener noreferrer"`) (FR-014/FR-016)
- [X] T008 [P] [US2] `components/poll-form.tsx`: über dem „Erstellen“-Knopf Hinweis „Titel, Optionen und dein Name werden gespeichert und sind für alle mit dem Link sichtbar. Die Abstimmung wird nach {RETENTION_MONTHS} Monaten automatisch gelöscht.“ + Link „Datenschutz“ (neuer Tab) (FR-015/FR-016)

---

## Phase 5: User Story 3 - Automatische Löschung nach 6 Monaten (Priority: P2)

**Goal**: Tägliche Löschung abgelaufener Abstimmungen in der Datenbank

**Independent Test**: quickstart.md Szenario 3

- [X] T009 [US3] `supabase/migrations/0006_retention.sql`: `create extension if not exists pg_cron with schema pg_catalog;` Funktion `public.delete_expired_polls() returns integer language sql security definer set search_path = public` mit `with deleted as (delete from polls where created_at < now() - interval '6 months' returning 1) select count(*)::int from deleted`; `revoke execute on function public.delete_expired_polls() from public, anon, authenticated;` Job `select cron.schedule('delete-expired-polls', '15 3 * * *', 'select public.delete_expired_polls();');` (data-model.md)
- [X] T010 [US3] Migration per Supabase-MCP `apply_migration` (Name `0006_retention`) anwenden; `get_advisors` security prüfen; `cron.job` prüfen
- [X] T011 [US3] SQL-Test nach quickstart.md Szenario 3: zwei Test-Abstimmungen (7 und 5 Monate alt, die alte mit Option, Stimme, Argument, Zustimmung), `select public.delete_expired_polls()`, Ergebnis prüfen, jüngere Test-Abstimmung danach löschen; REST-Aufruf `rpc/delete_expired_polls` mit Anon-Key muss abgelehnt werden

---

## Phase 6: User Story 4 - Verarbeitung nahe der EU (Priority: P3)

**Goal**: Vercel-Funktionen in Frankfurt

**Independent Test**: quickstart.md Szenario 4

- [X] T012 [US4] `vercel.json` im Repo-Root anlegen: `{ "$schema": "https://openapi.vercel.sh/vercel.json", "regions": ["fra1"] }` (research.md Punkt 7)

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T013 `npm test`, `npx tsc --noEmit`, `npx eslint app components lib tests`, `npx next build` (Rechtsseiten als Static)
- [X] T014 Browser-Check gegen lokalen Production-Build: Footer auf Startseite, Abstimmung ohne/mit Namen, Fehlerseite, Impressum, Datenschutz; 360px ohne seitliches Scrollen; Rechtsseiten ohne Cookies und ohne Fremd-Anfragen; Hinweis-Links mit `target=_blank`
- [X] T015 README.md: Abschnitt „Rechtliches & Datenschutz“ (Seiten, Löschfrist, Region, Hinweis auf Auftragsverarbeitungsverträge)
- [X] T016 Commit, Push (Vercel-Deployment), Region `fra1` am Deployment prüfen, Live-Test mit Test-Abstimmung (danach löschen), Tag `v1.4` + GitHub-Release (Live-Test lesend: Seiten 200, Region fra1 per X-Vercel-Id; schreibender Live-Test entfiel, weil er eine echte Benachrichtigungs-Mail ausgelöst hätte – lokal mit Production-Build geprüft)

---

## Dependencies & Execution Order

- T001 → T002, T005–T008 (nutzen `lib/legal.ts`)
- T003 → T004 (Footer vor Einbindung)
- US1 (T005, T006) parallel; US2 (T007, T008) parallel; US3 (T009 → T010 → T011) unabhängig vom UI; US4 (T012) unabhängig
- Polish nach allen Stories: T013 → T014 → T015 → T016

## Parallel Example

```text
Task: "T005 app/impressum/page.tsx"
Task: "T006 app/datenschutz/page.tsx"
Task: "T007 components/display-name-dialog.tsx"
Task: "T008 components/poll-form.tsx"
```

## Implementation Strategy

1. Setup + Footer → US1 (Rechtsseiten) = MVP, Blocker für öffentlichen Betrieb aufgelöst
2. US2 Hinweise → US3 Löschung → US4 Region
3. Polish, Release v1.4

## Notes

- Keine Tests gegen echte Abstimmungen; Test-Abstimmungen nach jedem Test löschen
- Texte nach bestem Wissen, keine Rechtsberatung

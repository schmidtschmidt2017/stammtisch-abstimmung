---

description: "Task list for feature 004 – Organisator-Rechte und Limits für Mitglieder"
---

# Tasks: Organisator-Rechte und Limits für Mitglieder

**Input**: Design documents from `/specs/004-organisator-limits/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md), [data-model.md](./data-model.md), [contracts/server-actions.md](./contracts/server-actions.md), [quickstart.md](./quickstart.md)

**Tests**: Unit-Tests für die reine Logik (`lib/admin-key.ts`, `lib/limits.ts`) laut [plan.md](./plan.md). Datenbank- und UI-Verhalten wird per Browser-Validierung nach [quickstart.md](./quickstart.md) geprüft (keine Integrationstests gegen die Produktionsdatenbank).

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Pfade relativ zum Repo-Root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Datenbankschema erweitern

- [X] T001 Migration `supabase/migrations/0007_organizer_limits.sql` anlegen: `alter table polls add column if not exists admin_key_hash text` mit `constraint polls_admin_key_hash_format check (admin_key_hash ~ '^[0-9a-f]{64}$')` (nullable, `null` = vor 004 angelegt); `alter table options add column if not exists created_by_client_id uuid` (nullable, `null` bei Startvorschlägen und Altbestand); Indizes `options_poll_client_idx on options (poll_id, created_by_client_id)` und `arguments_option_client_side_idx on arguments (option_id, created_by_client_id, side)`; keine neuen Policies (keine Update-Policy auf `polls`); Kommentar mit Verweis auf research.md Punkt 1
- [X] T002 Migration T001 auf die Production-Datenbank anwenden (Supabase-MCP `apply_migration`, Name `0007_organizer_limits`, oder SQL-Editor) und prüfen, dass beide Spalten existieren; erst danach Code veröffentlichen (plan.md → Deployment-Reihenfolge)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Reine Logik, Cookie-Zugriff und Rollenbestimmung, auf die alle Stories aufbauen

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T003 [P] `lib/admin-key.ts` anlegen (nur `node:crypto`, ohne `next/*`): `generateAdminKey()` → 32 Bytes `randomBytes`, `base64url` (43 Zeichen); `hashAdminKey(key)` → SHA-256 als 64 Kleinbuchstaben-Hex; `isValidAdminKey(key, hash)` → `false` bei `null`/leerem Hash oder Schlüssel, sonst Vergleich per `timingSafeEqual` auf gleich langen Buffern (FR-002/FR-006)
- [X] T004 [P] `lib/limits.ts` anlegen: `MAX_OPTIONS_PER_MEMBER = 8`, `MAX_ARGUMENTS_PER_SIDE_PER_MEMBER = 10`; `remainingOptions(ownOptionCount)` → `max(0, 8 − n)`; `remainingArguments(items)` → `{ contra, pro }` aus Argumenten mit `isMine && side` (jeweils `max(0, 10 − n)`); `LIMIT_MESSAGES` mit den Texten aus FR-015/FR-016/FR-018 (Seite als Parameter für "Contra"/"Pro")
- [X] T005 [P] `tests/unit/admin-key.test.ts`: Schlüssel ≥ 43 Zeichen, nur base64url-Zeichen, zwei Aufrufe verschieden; Hash 64 Hex, deterministisch; `isValidAdminKey` true für passenden, false für veränderten Schlüssel, `null`-Hash, leeren Schlüssel und Schlüssel anderer Länge
- [X] T006 [P] `tests/unit/limits.test.ts`: `remainingOptions` für 0/3/8/9; `remainingArguments` zählt nur `isMine`, getrennt nach Seite, nie negativ; Meldungstexte enthalten die richtige Seite
- [X] T007 `lib/organizer.ts` anlegen (Muster `lib/display-name.ts`): Cookie-Name `admin_<pollToken>`; `getAdminKey(pollToken)` liest den Cookie; `persistAdminKey(pollToken, key)` setzt ihn mit `httpOnly: true`, `secure: process.env.NODE_ENV === "production"`, `sameSite: "lax"`, `path: "/"`, `maxAge` 1 Jahr; `resolveViewerRole(pollToken, adminKeyHash)` → `"organizer" | "member" | "unrestricted"` ("unrestricted" wenn `adminKeyHash` `null`, FR-014)

**Checkpoint**: Logik, Cookie und Rolle stehen – die Stories können beginnen

---

## Phase 3: User Story 1 - Organisator erhält Admin-Link und wird wiedererkannt (Priority: P1) 🎯 MVP

**Goal**: Admin-Link beim Erstellen, Wiedererkennung auf jedem Gerät, Anzeige nur für den Organisator

**Independent Test**: quickstart.md Szenario 1

- [X] T008 [US1] `createPoll` in `app/actions.ts`: `generateAdminKey()`, beim Insert `admin_key_hash: hashAdminKey(key)` mitgeben, nach erfolgreichem Anlegen der Startoptionen (ohne `created_by_client_id`, FR-010) `persistAdminKey(token, key)` vor dem `redirect` (FR-001/FR-003)
- [X] T009 [US1] Route Handler `app/poll/[token]/admin/[key]/route.ts` (`GET`): Poll per Token laden (`id, admin_key_hash`); gültig → `persistAdminKey` + `303` auf `/poll/{token}`; falscher Schlüssel oder `admin_key_hash` `null` → `303` auf `/poll/{token}?admin=ungueltig`; unbekannt/DB-Fehler → `303` auf `/poll/{token}`; Header `Cache-Control: no-store`, `Referrer-Policy: no-referrer` (FR-004/FR-005, contracts)
- [X] T010 [US1] `getPoll` in `app/poll/[token]/actions.ts`: `admin_key_hash` mitladen (nicht ausliefern), `viewer = { isOrganizer, limitsApply, ownOptionCount }` berechnen; `ownOptionCount` aus `options.created_by_client_id === clientId` (Spalte mitladen, nicht ausliefern; 0 ohne `clientId`); `PollData.viewer` ergänzen (FR-006, contracts)
- [X] T011 [P] [US1] `components/copy-link-button.tsx` verallgemeinern: Props `path` (Standard `/poll/{pollToken}`) und `label` (Standard "Teilnahme-Link") für `aria-label`; bestehende Nutzung unverändert
- [X] T012 [P] [US1] `components/organizer-box.tsx` anlegen: Kennzeichnung "Du bist Organisator", Überschrift "Admin-Link", `CopyLinkButton` mit Pfad `/poll/{token}/admin/{key}` und Label "Admin-Link", Hinweis "Mit diesem Link bist du auf jedem Gerät Organisator. Teile ihn nicht – nur den Teilnahme-Link oben." (FR-007); ab 360 px ohne horizontales Scrollen
- [X] T013 [US1] `app/poll/[token]/page.tsx`: `searchParams.admin === "ungueltig"` → Hinweis "Dieser Admin-Link ist ungültig." mit Link "Zur Abstimmung" (FR-005); bei `viewer.isOrganizer` `OrganizerBox` unter dem Teilnahme-Link, auch vor der Namensabfrage (US1/AC5); Admin-Schlüssel dafür aus `getAdminKey` (nur beim Organisator, FR-008)

**Checkpoint**: Organisator wird erkannt; Limits noch nicht aktiv

---

## Phase 4: User Story 2 - Mitglieder dürfen höchstens 8 eigene Vorschläge machen (Priority: P1)

**Goal**: Vorschlags-Limit durchsetzen und anzeigen

**Independent Test**: quickstart.md Szenario 2

- [X] T014 [US2] `addOptionAction` in `app/poll/[token]/actions.ts`: Poll mit `admin_key_hash` laden, `resolveViewerRole`; bei `"member"` eigene Vorschläge zählen (`options` mit `poll_id` und `created_by_client_id = clientId`, `count: "exact", head: true`) und ab 8 `{ error: "OPTION_LIMIT_REACHED" }` ohne Insert (FR-009/FR-012); ohne `clientId` → `NAME_REQUIRED`; Insert mit `created_by_client_id: clientId`; Erfolg → `{ ok: true }`; `AddOptionState` um `ok` und den neuen Fehlercode erweitern
- [X] T015 [US2] `components/option-add-form.tsx`: Props `limitsApply`, `ownOptionCount`; kontrolliertes Feld, Absenden per `onSubmit` + `startTransition(formAction)` (research.md Punkt 6), Feld nur bei `state.ok` leeren (FR-018); bei `limitsApply` Zeile "Du kannst noch {n} von 8 Vorschlägen machen." bzw. bei 0 statt des Formulars "Du hast alle 8 Vorschläge gemacht." (FR-015); Meldung für `OPTION_LIMIT_REACHED`; ohne `limitsApply` keine Zeile (FR-019)
- [X] T016 [US2] `app/poll/[token]/page.tsx`: `viewer.limitsApply` und `viewer.ownOptionCount` an `OptionAddForm` geben

---

## Phase 5: User Story 3 - Höchstens 10 Contra- und 10 Pro-Argumente je Vorschlag (Priority: P2)

**Goal**: Argument-Limit durchsetzen und anzeigen

**Independent Test**: quickstart.md Szenario 3

- [X] T017 [US3] `addArgumentAction` in `app/poll/[token]/argument-actions.ts`: `resolveContext` lädt `admin_key_hash` und bestimmt die Rolle; nach "Option gehört zur Abstimmung" bei `"member"` eigene Argumente dieser Seite unter der Option zählen (`option_id`, `created_by_client_id`, `side`) und ab 10 `{ error: "ARGUMENT_LIMIT_REACHED" }` ohne Insert (FR-011/FR-012); Fehlertyp ergänzen
- [X] T018 [US3] `components/option-list.tsx`: Prop `limitsApply` annehmen und an jedes `ArgumentPanel` weitergeben; `app/poll/[token]/page.tsx` gibt `viewer.limitsApply` an `OptionList`
- [X] T019 [US3] `components/argument-panel.tsx`: Prop `limitsApply`; `remainingArguments(items)` bei jedem Render (aktualisiert sich nach Schreiben/Löschen sofort, FR-017); Zeile "Du kannst hier noch {c} Contra- und {p} Pro-Argumente schreiben." unter der Seitenwahl; Seitenknopf mit 0 verbleibenden `disabled` und ggf. Auswahl zurücksetzen; beide 0 → statt des Formulars "Du hast hier alle 10 Contra- und 10 Pro-Argumente geschrieben." (FR-016); `ARGUMENT_LIMIT_REACHED` → Meldung aus FR-018 mit der gewählten Seite, Text und Seitenwahl bleiben; ohne `limitsApply` alles wie bisher (FR-019)

---

## Phase 6: User Story 4 - Bestehende Abstimmungen bleiben unverändert (Priority: P2)

**Goal**: Keine Limits und keine neuen Hinweise ohne `admin_key_hash`

**Independent Test**: quickstart.md Szenario 4

- [X] T020 [US4] Prüfen, dass `resolveViewerRole` bei `admin_key_hash = null` `"unrestricted"` liefert, `getPoll` dann `limitsApply: false` und `isOrganizer: false`, und beide Actions ohne Zählabfrage einfügen; der Route Handler behandelt solche Abstimmungen als ungültigen Admin-Link (FR-005/FR-014)

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T021 [P] `app/datenschutz/page.tsx`: Abschnitt 4 um Cookie `admin_<Abstimmung>` ergänzen ("Nur beim Organisator: der geheime Admin-Schlüssel, der dich als Organisator dieser Abstimmung erkennt. Laufzeit: {COOKIE_MAX_AGE_LABEL}.") und Einleitung auf "zwei, als Organisator drei Cookies" anpassen; Abschnitt 5: eigene Vorschläge werden auch der Kennung zugeordnet, beim Erstellen wird ein Fingerabdruck des Admin-Schlüssels gespeichert (FR-020)
- [X] T022 [P] README.md: Abschnitt zu Admin-Link und Limits ergänzen
- [X] T023 `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` grün
- [X] T024 Browser-Validierung nach quickstart.md (Szenarien 1–4) gegen lokalen Production-Build mit eigener Test-Abstimmung; Test-Abstimmungen danach löschen
- [ ] T025 Commit, Push auf `main` (erst nach T002), Vercel-Deployment abwarten und auf Production mit einer Test-Abstimmung kurz prüfen

---

## Dependencies & Execution Order

- **Setup (T001–T002)**: T002 muss vor T024 (Browser-Test gegen die DB) und vor T025 (Veröffentlichen) erledigt sein
- **Foundational (T003–T007)**: T003–T006 parallel; T007 nach T003
- **US1 (T008–T013)**: nach Phase 2; T011/T012 parallel zu T008–T010
- **US2 (T014–T016)**: nach T010 (viewer)
- **US3 (T017–T019)**: nach Phase 2 und T010; unabhängig von US2
- **US4 (T020)**: nach US2 und US3
- **Polish (T021–T025)**: am Ende

## Parallel Example

```text
# Phase 2 gleichzeitig:
T003 lib/admin-key.ts    T004 lib/limits.ts
T005 tests/unit/admin-key.test.ts    T006 tests/unit/limits.test.ts

# US1 gleichzeitig mit T008–T010:
T011 components/copy-link-button.tsx    T012 components/organizer-box.tsx
```

## Implementation Strategy

1. **MVP**: Phase 1–3. Der Organisator wird erkannt, noch ohne Limits. Das ist bereits auslieferbar, ändert aber für Mitglieder nichts
2. **Inkrement 2**: US2 (Vorschlags-Limit), der eigentliche Kern des Wunsches
3. **Inkrement 3**: US3 (Argument-Limit) + US4-Prüfung
4. **Abschluss**: Datenschutz, Tests, Browser-Validierung, Deployment

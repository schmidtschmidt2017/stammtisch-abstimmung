---

description: "Task list for feature 006 â€“ Abstimmung beenden"
---

# Tasks: Abstimmung beenden

**Input**: [plan.md](./plan.md), [spec.md](./spec.md), [quickstart.md](./quickstart.md)

## Phase 1: Setup

- [X] T001 `supabase/migrations/0010_poll_end.sql`: `alter table polls add column if not exists ends_at timestamptz`; Policy `polls_update_app for update using ((select private.is_app_request())) with check ((select private.is_app_request()))`
- [X] T002 0010 auf Production anwenden (additiv), Advisors prÃ¼fen

## Phase 2: Foundational

- [X] T003 [P] `lib/poll-end.ts`: `berlinLocalToUtc(value)` â†’ `Date | null` (Format `YYYY-MM-DDTHH:mm`), `utcToBerlinLocalInput(date)` fÃ¼r Formular-Vorbelegung, `formatBerlin(date)` â†’ "Mo., 29.09.2026, 19:30 Uhr", `validateEnd(date, now)` â†’ `null | "END_IN_PAST" | "END_TOO_FAR"` (6 Monate), `isPollEnded(endsAt, now)` (â‰¥), Meldungen `POLL_END_MESSAGES`
- [X] T004 [P] `tests/unit/poll-end.test.ts`: Sommer-/Winterzeit (z. B. 2026-07-01T12:00 â†’ 10:00Z, 2026-12-01T12:00 â†’ 11:00Z, Umstellungstage 29.03./25.10.2026), ungÃ¼ltiges Format, Formatierung, Validierung, Grenzfall "genau jetzt"
- [X] T005 `components/poll-status.tsx`: `PollStatusProvider({ endsAt, serverNow })`, `useIsEnded()`, `useNow()`; Anzeige-Komponente `PollEndNotice` (offen: "Endet am â€¦", beendet: Hinweis aus US2/AC1; beides mit "Jetzt: â€¦", sekÃ¼ndlich aktualisiert)

## Phase 3: US1 â€“ Ende beim Erstellen (P1)

- [X] T006 [US1] `components/poll-form.tsx`: Feld "Ende der Abstimmung (optional)" (`type="datetime-local"`, `name="endsAt"`), Hinweis "deutsche Zeit"; Meldungen fÃ¼r `END_IN_PAST`/`END_TOO_FAR`
- [X] T007 [US1] `app/actions.ts` `createPoll`: `endsAt` parsen/validieren vor der Bremse, speichern als `ends_at`
- [X] T008 [US1] `getPoll`: `ends_at` laden, `PollData.endsAt: string | null`, `ended: boolean`, `serverNow: number`
- [X] T009 [US1] `page.tsx`: `PollStatusProvider` + `PollEndNotice` unter dem Titel

## Phase 4: US2 â€“ Nach dem Ende nur ansehen (P1)

- [X] T010 [US2] Server: `setDisplayNameAction`, `addOptionAction`, `saveVotesAction` (actions.ts) sowie `addArgumentAction`, `setAgreementAction`, `deleteArgumentAction` (argument-actions.ts) prÃ¼fen das Ende vor der Bremse â†’ `POLL_ENDED`
- [X] T011 [US2] `page.tsx`: nach dem Ende keine Namensabfrage, Liste read-only; `OptionAddForm` entfÃ¤llt
- [X] T012 [US2] Client-Sperre live: `option-list.tsx` (Checkboxen + "Stimmen speichern" disabled), `option-add-form.tsx` (ausblenden), `argument-panel.tsx` (Formular ausblenden, Zustimmen/LÃ¶schen disabled); Meldungen fÃ¼r `POLL_ENDED`

## Phase 5: US3 â€“ Organisator Ã¤ndert das Ende (P2)

- [X] T013 [US3] `setPollEndAction(pollToken, formData)`: `mode = set | now | clear`; nur Rolle `organizer` (sonst `FORBIDDEN`); `set` validiert wie FR-002; Bremse `write`; `update polls set ends_at`; `revalidatePath`
- [X] T014 [US3] `components/poll-end-form.tsx` in `OrganizerBox`: aktuelles Ende, Feld + "Speichern", "Jetzt beenden" (BestÃ¤tigung), "Ende entfernen"; Meldungen

## Phase 6: Polish

- [X] T015 README, Tests/TypprÃ¼fung/Lint/Build
- [X] T016 Browser-Test lokal (quickstart.md), Test-Abstimmungen lÃ¶schen
- [X] T017 Commit, Push, Vercel prÃ¼fen, Online-Kurztest

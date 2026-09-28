---

description: "Task list for feature 008 – Wortfilter"
---

# Tasks: Wortfilter

- [X] T001 Migration `0012_censor_words.sql` (Tabelle, Index, RLS, Seed) anwenden
- [X] T002 [P] `lib/censor.ts` + `tests/unit/censor.test.ts` (Varianten, Wortteile, Sternzahl, Sonderzeichen, Überlappung, harmlose Wörter)
- [X] T003 `lib/censor-words.ts`, `getPoll` filtert Titel/Vorschläge/Argumente/Namen und liefert `censorWords`
- [X] T004 `addArgumentAction` liefert gefilterten Text; Ergebnis-Mail filtert
- [X] T005 Organisator: `addPollWordAction`/`removePollWordAction` + `components/poll-words-form.tsx` in `OrganizerBox`
- [X] T006 Öffentliche Liste `components/censor-words-list.tsx` ("Gefilterte Wörter anzeigen")
- [X] T007 Betreiber: `OPERATOR_KEY`, `lib/operator.ts`, Zugangs-Route, Seite `/betreiber` mit Ergänzen/Entfernen
- [X] T008 README; Tests, Typprüfung, Lint, Build; Browser-Test; Commit, Push, Vercel, Online-Check

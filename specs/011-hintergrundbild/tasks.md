---

description: "Task list for feature 011 – Eigenes Hintergrundbild"
---

# Tasks: Eigenes Hintergrundbild

- [X] T001 Migration `0015_poll_backgrounds.sql` (Tabelle, RLS) anwenden
- [X] T002 [P] `lib/background.ts` (Dateikopf-Erkennung, Grenzen) + `tests/unit/background.test.ts`
- [X] T003 Route `app/poll/[token]/hintergrund/route.ts`: GET ausliefern, POST hochladen, DELETE entfernen (nur Organisator, Bremse)
- [X] T004 `getPoll` liefert `backgroundVersion`; `components/poll-background.tsx` zeigt das Bild hinter der Seite
- [X] T005 `components/background-upload.tsx` im Organisator-Bereich (verkleinern im Browser, hochladen, entfernen)
- [X] T006 Datenschutz, README
- [X] T007 Tests, Typprüfung, Lint, Build, Browser-Test, Regression, Commit, Push, Vercel, Online-Check

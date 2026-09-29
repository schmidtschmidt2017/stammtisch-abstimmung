---

description: "Task list for feature 012 – Eigene Kopfzeile"
---

# Tasks: Eigene Kopfzeile (Überschrift, Tab-Titel, Logo)

- [X] T001 Migration `0016_poll_branding.sql` (`polls.site_title`, Tabelle `poll_logos`, RLS) anwenden
- [X] T002 [P] `lib/branding.ts` (Standard, Prüfung) + `tests/unit/branding.test.ts`
- [X] T003 Kopfzeile als `components/site-header.tsx` (Titel mittig, Logo rechts); Layouts `app/(standard)/layout.tsx` und `app/poll/[token]/layout.tsx` (mit Tab-Titel), `app/not-found.tsx`
- [X] T004 `lib/poll-image-route.ts` für Hintergrund und Logo; Route `app/poll/[token]/logo/route.ts`
- [X] T005 `components/image-upload.tsx` (Hintergrund + Logo), `components/site-title-form.tsx`, `setSiteTitleAction`, Feld im Erstell-Formular
- [X] T006 Dunklerer Grünton `--color-mine` (Kontrast geprüft)
- [X] T007 Datenschutz, README
- [X] T008 Tests, Lint, Build, Browser-Test, Regression, Commit, Push, Vercel, Online-Check

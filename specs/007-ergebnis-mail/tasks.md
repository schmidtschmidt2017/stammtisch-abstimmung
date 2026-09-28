---

description: "Task list for feature 007 – Ergebnis-Mail"
---

# Tasks: Ergebnis-Mail an den Organisator

## Phase 1: Setup

- [X] T001 `supabase/migrations/0011_result_mail.sql`: Spalten `organizer_email text` (check: null oder ≤ 254 Zeichen und `^[^@\s]+@[^@\s]+\.[^@\s]+$`), `result_mail_sent_at timestamptz`, `result_mail_attempts integer not null default 0`; `create extension if not exists pg_net with schema extensions`; `private.trigger_result_mails()` (security definer; nur wenn fällig; Secret + URL aus `vault.decrypted_secrets`); `cron.schedule('result-mails', '*/2 * * * *', …)`
- [X] T002 Migration anwenden; Geheimnis erzeugen → Vault (`result_mail_cron_secret`, `result_mail_cron_url`), Vercel `RESULT_MAIL_CRON_SECRET`, `.env.local`

## Phase 2: Foundational

- [X] T003 [P] `lib/email.ts` `sendEmail({ to, subject, text, html })` (Resend, wirft nie, `{ sent, status }`); `lib/notify.ts` darauf umstellen
- [X] T004 [P] `lib/result-mail.ts` `buildResultEmail(result)` + `tests/unit/result-mail.test.ts` (Reihenfolge, Stimmen/Zustimmungen Singular/Plural, HTML-Escaping, Link, Endzeit deutsch)
- [X] T005 `lib/result-mail-send.ts`: `loadPollResult(supabase, poll)`, `sendDueResultMails({ pollId? })` mit atomarem Vormerken, Rücknahme bei Fehler, höchstens 5 Versuche

## Phase 3: US1 – Adresse hinterlegen

- [X] T006 [US1] `setOrganizerEmailAction` (mode save/remove, nur Organisator, Bremse, Validierung); `getPoll` liefert `organizerEmail`, `resultMailSentAt` nur für den Organisator
- [X] T007 [US1] `components/poll-mail-form.tsx` in `OrganizerBox` (Hinweise laut US1/AC1, AC4, US2/AC3)

## Phase 4: US2 – Versand

- [X] T008 [US2] `app/api/cron/result-mails/route.ts` (POST, `Authorization: Bearer`, Vergleich zeitkonstant; 401 sonst)
- [X] T009 [US2] `setPollEndAction`: Versandstatus zurücksetzen (`result_mail_sent_at = null`, `result_mail_attempts = 0`); bei `now` → `after(() => sendDueResultMails({ pollId }))`

## Phase 5: US3 – Layout

- [X] T010 [US3] `argument-panel.tsx` Toggle: umbrechbar, keine Überlappung ab 320 px
- [X] T011 [US3] `poll-status.tsx`: "Jetzt" über dem Ende

## Phase 6: Polish

- [X] T012 Datenschutz, README, `.env.local.example`
- [X] T013 Tests, Typprüfung, Lint, Build; Browser-Test (Adresse, Sofort-Beenden → Mail-Status, Layout 320 px); Cron-Endpunkt ohne/mit Schlüssel
- [X] T014 Commit, Push, Vercel; Online: Cron-Aufruf aus der Datenbank prüfen (net._http_response), Test-Abstimmungen löschen
- [X] T015 Domain bei Resend bestätigen (Nutzer: DNS-Einträge), danach `NOTIFY_FROM` in Vercel setzen und Test-Mail an fremde Adresse

# Implementation Plan: Ergebnis-Mail an den Organisator

**Branch**: `007-ergebnis-mail` | **Date**: 2026-09-28 | **Spec**: [spec.md](./spec.md)

## Summary

Neue Spalten `polls.organizer_email`, `polls.result_mail_sent_at`, `polls.result_mail_attempts`. Server Action `setOrganizerEmailAction` (nur Organisator). Versand über `sendDueResultMails()`: vormerken per atomarem `update … where result_mail_sent_at is null and ends_at <= now() … returning`, Ergebnis laden, Mail bauen (`lib/result-mail.ts`, rein und getestet), über Resend senden. Bei Fehler Vormerkung zurücknehmen und Versuche zählen.

Auslöser: (1) `pg_cron` alle 2 Minuten → `private.trigger_result_mails()` → `net.http_post` an `/api/cron/result-mails` mit `Authorization: Bearer <Geheimnis aus Vault>`, nur wenn etwas fällig ist; (2) "Jetzt beenden" per `after()`. `setPollEndAction` setzt den Versandstatus zurück.

Layout: Argument-Toggle mit `flex-wrap`, Zusammenfassung umbrechbar, Aktionswort rechts. `PollEndNotice`: "Jetzt" zuerst.

## Technical Context

TypeScript/Next.js 16/React 19, Supabase (pg_cron, pg_net, Vault), Resend (vorhanden). Keine neuen npm-Abhängigkeiten. Migration `0011_result_mail.sql`. Geheimnisse: `RESULT_MAIL_CRON_SECRET` (Vercel, sensitive) = Vault-Secret `result_mail_cron_secret`; URL im Vault-Secret `result_mail_cron_url`.

## Constitution Check

Leeres Template, keine Gates. PASS.

## Project Structure

```text
supabase/migrations/0011_result_mail.sql     Spalten, pg_net, trigger_result_mails, Cron
lib/email.ts                                 NEU: sendEmail() (Resend), aus notify.ts herausgelöst
lib/notify.ts                                nutzt sendEmail
lib/result-mail.ts                           NEU: buildResultEmail() (rein)
lib/result-mail-send.ts                      NEU: sendDueResultMails(), loadPollResult()
app/api/cron/result-mails/route.ts           NEU: geschützter Auslöser
app/poll/[token]/actions.ts                  getPoll: organizer-Felder; setOrganizerEmailAction; setPollEndAction: Reset + after()
components/poll-mail-form.tsx                NEU, in OrganizerBox
components/argument-panel.tsx, poll-status.tsx   Layout
app/datenschutz/page.tsx                     Organisator-Adresse
tests/unit/result-mail.test.ts               NEU
```

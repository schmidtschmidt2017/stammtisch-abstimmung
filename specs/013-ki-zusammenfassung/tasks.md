---

description: "Task list for feature 013 – KI-Zusammenfassung über n8n"
---

# Tasks: KI-Zusammenfassung über n8n

- [X] T001 n8n: Header-Auth-Zugang, Workflow Webhook → Einordnung (Claude + Output-Parser) → Switch → 3 Zusammenfassungen / fester Hinweis → Respond to Webhook; aktivieren, mit Beispieldaten testen
- [X] T002 [P] `lib/ai-summary.ts` (Anfrage bauen, Antwort prüfen) + `tests/unit/ai-summary.test.ts` (zuerst rot)
- [X] T003 Bremse `ai_summary` in `lib/limits.ts`; Migration `0017_rate_limit_ai_summary.sql`
- [ ] T004 Migration 0017 auf die Datenbank anwenden (braucht Freigabe) – 2026-10-05 korrigiert: ersetzt jetzt auch die Pruefregel `rate_limit_hits_bucket_valid`, sonst scheitert jedes Insert mit `ai_summary`
- [X] T005 Server Action `app/poll/[token]/ai-summary-actions.ts` (Zeitlimit, Logging)
- [X] T006 `components/ai-summary-button.tsx` auf der Abstimmungsseite
- [X] T007 Datenschutz (n8n, Anthropic), README, `.env.local.example`, Workflow-Export
- [X] T008 Tests, Lint, Build, Browser-Test gegen den echten Webhook
- [X] T009 Vercel: `N8N_SUMMARY_URL`, `N8N_SUMMARY_SECRET` setzen; Commit, Push, Online-Check

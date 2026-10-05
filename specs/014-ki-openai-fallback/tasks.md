---

description: "Task list for feature 014 – KI-Zusammenfassung: OpenAI-Fallback mit eigenem Key"
---

# Tasks: KI-Zusammenfassung – OpenAI-Fallback mit eigenem Key des Organisators

Testgetrieben nach `.claude/rules/project-quality.md`: Jeder Test wird zuerst rot gesehen, danach folgt der Code.

## Vorbedingung

- [ ] T001 Migration 0017 (korrigiert, mit der Prüfregel `rate_limit_hits_bucket_valid`) anwenden und prüfen: Prüfregel enthält `ai_summary`, der 4. Klick in 10 min ergibt `RATE_LIMITED`
- [ ] T002 Offene Punkte 1–3 und 5 klären: Modell-ID und Preise, `temperature`, `maxDuration` im Vercel-Tarif, Backup-Frist. Ergebnis in der Spec nachtragen

## Grundlagen (rein, Jest)

- [ ] T003 [P] `tests/unit/ai-summary-prompts.test.ts` (rot), danach `lib/ai-summary-prompts.ts`: `buildPollText`, `limitForOpenAi`, Prompts und feste Texte, exakt gegen `n8n-workflow.json` (inkl. `new Function` auf den Code-Node)
- [ ] T004 [P] `tests/unit/ai-key-crypto.test.ts` (rot), danach `lib/ai-key-crypto.ts`: `parseMasterKeys`, `encryptApiKey`/`decryptApiKey` (AES-256-GCM, AAD), `maskApiKey`, `keyHint`, `checkOpenAiKeyFormat`
- [ ] T005 [P] `tests/unit/rate-limit.test.ts` erweitern (rot): `ai_summary_poll`, `ai_key_check`, `pollSubject`, `consumeStrictRateLimit` (fail-closed inkl. fehlendem `APP_DB_KEY`), Override nur außerhalb von Production und ≤ 20. Danach `lib/limits.ts` und `lib/rate-limit.ts` anpassen, `consumeRateLimit` mit `Exclude` typisieren

## Datenbank

- [ ] T006 Migration `0018_poll_ai_keys.sql`: Tabelle `poll_ai_keys` (inkl. `model_missing`) mit RLS-Policies; Prüfregel und Whitelist um `ai_summary_poll` und `ai_key_check` erweitern; `purge_rate_limit_hits` (24 h für diese Buckets); `polls.ai_key_revoked_notice`. Anwenden und prüfen (Freigabe nötig)

## OpenAI und Ablauf

- [ ] T007 Paket `server-only` hinzufügen. `tests/unit/openai-summary.test.ts` (rot), danach `lib/openai-summary.ts`: Request-Bodies mit genau den erlaubten Feldern, fetch-Optionen (`redirect: "error"`, `no-store`), `extractOutputText`, Fehlerzuordnung (403 Region, 404 model_not_found, 429 Abrechnung), `validateKey`
- [ ] T008 `tests/unit/ai-summary-pipeline.test.ts` (rot), danach `lib/ai-summary-fallback.ts` `runAiSummaryPipeline(input, deps)`: alle Fälle aus der Spec inkl. gesperrt, Deadline, Zählreihenfolge, IV-Update, eine Logzeile ohne Key
- [ ] T009 `lib/ai-key-store.ts` (`server-only`): `loadAiKeyRecord`, `getAiKeyStatus` (nur `AI_KEY_PUBLIC_COLUMNS`), `upsertAiKey`, `deleteAiKey`, `setAiKeyStatus(pollId, status, loadedIv)`, Lazy Re-Encrypt
- [ ] T010 `app/poll/[token]/ai-summary-actions.ts` auf die Pipeline umstellen: n8n-Timeout 25 s, Deadline 50 s, `after()` für Status und Log. `maxDuration = 60` in `page.tsx`. `tests/unit/action-exports.test.ts` (rot → grün)
- [ ] T011 `lib/ai-summary.ts`: neue Fehlercodes und Meldungen, allgemeine Kennzeichnung, Wartehinweis. `tests/unit/ai-summary.test.ts` erweitern (Teilnehmer-Texte ohne „n8n“, „Claude“, „OpenAI“)
- [ ] T012 `components/ai-summary-button.tsx`: try/catch um die Action (FR-012), neue Kennzeichnung und neuer Wartehinweis

## Organisator-Bereich

- [ ] T013 `tests/unit/ai-key-flow.test.ts` (rot), danach `lib/ai-key-flow.ts`: `saveAiKeyFlow`, `testAiKeyFlow` nach den Tabellen der Spec, `CONSENT_MISSING`, `formatAiKeyStatusLine` (inkl. `usable = false`)
- [ ] T014 `app/poll/[token]/ai-key-actions.ts` `setAiKeyAction` (`requireOrganizer`, `write`, `ai_key_check`). `getPoll` liefert `aiKey` nur für den Organisator
- [ ] T015 `components/ai-key-form.tsx` in `OrganizerBox`: Texte, Einverständnis, Barrierefreiheit (Label, `aria-*`, Fokus, Rückfrage beim Entfernen, `min-h-10`), Attribute gegen Passwortmanager

## Recht und Doku

- [ ] T016 Datenschutz: Abschnitte 3, 5, 6, 7 („Sonstige Empfänger“, nicht Auftragsverarbeiter), 8 (Zähler 24 h, Backup-Frist). Namensdialog-Hinweis als Konstante in `lib/legal.ts`, `tests/unit/legal.test.ts` erweitern, `LEGAL_STAND` „Oktober 2026“
- [ ] T017 README (Ablauf, Preise, Circuit-Breaker-Ersatz mit Redeploy, Notfallablauf bei einem Leck), Verweise in Spec 013, `.env.local.example` (`AI_KEY_ENCRYPTION_KEYS`, `OPENAI_MODEL`, `RATE_LIMIT_AI_SUMMARY_POLL_PER_DAY`)

## Prüfen und ausliefern

- [ ] T018 Lokal einen eigenen `AI_KEY_ENCRYPTION_KEYS` erzeugen (`openssl rand -base64 32`). Browser-Tests:
  - (a) n8n ok: kein OpenAI-Aufruf.
  - (b) `N8N_SUMMARY_URL` entfernt: OpenAI liefert.
  - (c) n8n-Stub, der 30 s schweigt (`node -e` mit HTTP-Server): Antwort ≤ 50 s.
  - (d) kein Key: UNAVAILABLE.
  - (e) Key speichern, testen, ersetzen, entfernen.
  - (f) ungültiger Key: Organisator sieht AI_KEY_INVALID, Teilnehmer sieht UNAVAILABLE.
  - (g) 21. Durchlauf: POLL_LIMIT.
  - (h) 4. Klick in 10 min: RATE_LIMITED.
  - (i) gesperrter Teilnehmer: kein Fallback.
  - (j) Key nirgends in HTML, RSC oder Netzwerk-Tab.
  - (k) schmale Handys mit großer Schrift.
  - Dazu die gesamte Regression.
- [ ] T019 Vercel: `AI_KEY_ENCRYPTION_KEYS` **nur Production**, als sensitive; optional `OPENAI_MODEL`. **Erst nach T001 und T006** committen, pushen und deployen. Online-Check mit eigenem OpenAI-Key und abgeschaltetem n8n-Pfad

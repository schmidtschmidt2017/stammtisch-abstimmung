# Implementation Plan: KI-Zusammenfassung – automatischer OpenAI-Fallback mit eigenem Key des Organisators

**Branch**: `014-ki-openai-fallback` (gearbeitet auf `main`) | **Date**: 2026-10-06 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/014-ki-openai-fallback/spec.md`

**Note**: Der technische Entwurf steht ausführlich in der Spec (Abschnitte „Ablauf“, „Key-Speicherung“, „OpenAI-Aufruf“, „Kostenschutz“). Dieser Plan fasst ihn für `/speckit-tasks` zusammen; maßgeblich bleibt die Spec.

## Summary

Die KI-Zusammenfassung (013) fragt weiter zuerst den n8n-Webhook. Ist n8n nicht verfügbar (fehlende Variablen, Netzwerkfehler, Timeout 25 s, HTTP ≠ 2xx, unbrauchbare Antwort), ruft der Server direkt die OpenAI Responses API mit dem **eigenen Key des Organisators** auf und baut den n8n-Ablauf wortgleich nach (Einordnung → passende Zusammenfassung). Der Key wird im Organisator-Bereich hinterlegt, mit AES-256-GCM verschlüsselt in `poll_ai_keys` gespeichert (Master-Key nur in Vercel) und nie an den Browser gegeben. Kosten sind fail-closed begrenzt (20 Durchläufe je Abstimmung in 24 h, Key-Prüfungen 5 je IP/Stunde und 5 je Abstimmung/Tag).

## Technical Context

**Language/Version**: TypeScript 5, Node.js 24

**Primary Dependencies**: Next.js 16.3.5 (App Router, Server Actions, `after()`), React 19, `@supabase/ssr`, neu: `server-only`; OpenAI per `fetch` (kein SDK)

**Storage**: Supabase Postgres (RLS mit `private.is_app_request()`); neue Tabelle `public.poll_ai_keys`, neue Spalte `polls.ai_key_revoked_notice`, neue Rate-Limit-Buckets `ai_summary_poll`, `ai_key_check`, `ai_key_check_ip` (Migration `0018_poll_ai_keys.sql`)

**Testing**: Jest (`tests/unit`, testEnvironment node), Browser-Tests mit puppeteer-core gegen `next start`

**Target Platform**: Vercel (Production `vegans.vercel.app`), `maxDuration = 60`

**Project Type**: Web-App (Next.js, ein Projekt)

**Performance Goals**: Antwort spätestens 50 s nach dem Klick (Deadline), normal ca. 10 s

**Constraints**: Key nie im Browser/Log; Teilnehmer sehen keinen Anbieter; Eingabe an OpenAI ≤ 40 000 Zeichen; keine Wiederholungen; Browser-Paket ohne `node:crypto`

**Scale/Scope**: Stammtisch-Gruppen, wenige Abstimmungen gleichzeitig

## Constitution Check

`.specify/memory/constitution.md` ist noch die unausgefüllte Vorlage – keine Gates. Projektregel `.claude/rules/project-quality.md` („Every feature requires a test“, Test zuerst rot) gilt.

## Project Structure

### Documentation (this feature)

```text
specs/014-ki-openai-fallback/
├── spec.md    # Anforderungen + technischer Entwurf
├── plan.md    # diese Zusammenfassung
└── tasks.md   # /speckit-tasks
```

### Source Code (repository root)

```text
lib/
├── ai-summary-prompts.ts    # Prompts + buildPollText (wortgleich n8n), limitForOpenAi
├── ai-key-format.ts         # Key-Format, Hinweis (ohne Krypto, auch im Client)
├── ai-key-crypto.ts         # AES-256-GCM, Master-Keys
├── openai-summary.ts        # server-only: Responses API, Fehlerzuordnung, Key-Prüfung
├── ai-summary-fallback.ts   # rein: Ablauf n8n -> OpenAI (runAiSummaryPipeline), n8n-Aufruf
├── ai-key-flow.ts           # rein: Speichern/Testen, Statuszeile, Meldungen
├── ai-key-store.ts          # server-only: poll_ai_keys lesen/schreiben
├── ai-summary.ts            # Meldungen, Kennzeichnung (erweitert)
├── limits.ts / rate-limit.ts # strenge Bremsen (fail-closed)
└── legal.ts                 # KI-Hinweis, Stand
app/poll/[token]/
├── ai-summary-actions.ts    # verdrahtet die Pipeline
├── ai-key-actions.ts        # setAiKeyAction
├── actions.ts               # getPoll: aiKey, aiKeyRevokedNotice (nur Organisator)
└── page.tsx                 # maxDuration = 60
components/
├── ai-key-form.tsx          # Organisator-Bereich
├── ai-summary-button.tsx    # try/catch, neue Texte
├── organizer-box.tsx, display-name-dialog.tsx
supabase/migrations/0018_poll_ai_keys.sql
tests/unit/                  # je Modul ein Test (siehe tasks.md)
```

**Structure Decision**: Bestehende Struktur der App; reine Logik in `lib/` (mit Jest testbar), Server Actions verdrahten nur.

## Complexity Tracking

Keine Verstöße.

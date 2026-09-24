# Tricider Clone – Stammtisch-Abstimmung

Next.js + Supabase App für Abstimmungen ohne Login (siehe [TECH_STACK.md](TECH_STACK.md), [DESIGN.md](DESIGN.md) und die Spec unter [specs/001-tricider-kern-flow](specs/001-tricider-kern-flow/spec.md)).

## Setup

```bash
npm install
```

`.env.local` anlegen (Werte aus dem Supabase-Projekt, siehe `.env.local.example`):

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

Datenbankschema anwenden (Migrationen unter [supabase/migrations](supabase/migrations)):

```bash
npx supabase link --project-ref <project-ref>
npx supabase db push
```

Oder lokal mit Docker (`npx supabase start` verwaltet dabei seinen eigenen Docker-Stack):

```bash
npx supabase start
npx supabase db reset
```

## Entwicklung

```bash
npm run dev
```

Alternativ per Docker:

```bash
docker compose up
```

## Tests

```bash
npm run test              # Unit-Tests (keine DB noetig)
npm run test:integration  # Integrationstests (benoetigt SUPABASE_URL + SUPABASE_ANON_KEY env vars, gegen lokale oder Remote-Instanz)
```

## Rechtliches & Datenschutz

- Seiten `/impressum` und `/datenschutz`; Betreiberangaben zentral in [lib/legal.ts](lib/legal.ts) – bei Änderungen dort anpassen und die Datenschutzerklärung prüfen
- Abstimmungen werden **6 Monate nach Erstellung automatisch gelöscht** (pg_cron-Job `delete-expired-polls`, täglich 03:15 UTC, siehe [supabase/migrations/0006_retention.sql](supabase/migrations/0006_retention.sql))
- Serverseitige Verarbeitung in **Frankfurt** (`vercel.json` → `fra1`), Datenbank in London (`eu-west-2`)
- Neue Datenverarbeitungen (Cookies, Dienste, E-Mails) immer auch in `app/datenschutz/page.tsx` nachtragen
- Mit Vercel, Supabase und Resend müssen die Verträge zur Auftragsverarbeitung (DPA) abgeschlossen bzw. akzeptiert sein
- Details: [specs/003-rechtliches](specs/003-rechtliches/spec.md)

## Weitere Dokumentation

- [specs/001-tricider-kern-flow/quickstart.md](specs/001-tricider-kern-flow/quickstart.md) — manuelle End-to-End-Validierungsszenarien
- [specs/001-tricider-kern-flow/tasks.md](specs/001-tricider-kern-flow/tasks.md) — Implementierungs-Tasks
- [specs/002-pro-contra-argumente](specs/002-pro-contra-argumente/spec.md) — Pro- und Contra-Argumente
- [specs/003-rechtliches](specs/003-rechtliches/spec.md) — Impressum, Datenschutz, Löschfrist
- [DESIGN.md](DESIGN.md) — Design-Tokens und Layout-Referenz

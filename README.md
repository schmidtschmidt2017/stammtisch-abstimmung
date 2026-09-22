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

## Weitere Dokumentation

- [specs/001-tricider-kern-flow/quickstart.md](specs/001-tricider-kern-flow/quickstart.md) — manuelle End-to-End-Validierungsszenarien
- [specs/001-tricider-kern-flow/tasks.md](specs/001-tricider-kern-flow/tasks.md) — Implementierungs-Tasks
- [DESIGN.md](DESIGN.md) — Design-Tokens und Layout-Referenz

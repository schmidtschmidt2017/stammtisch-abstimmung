# Quickstart: Tricider Clone – Kern-Flow validieren

## Voraussetzungen

- Node.js ≥18, npm
- Docker (für lokale Supabase-Instanz) oder Zugriff auf ein Supabase-Projekt
- Supabase CLI (`npx supabase`) für lokale Migrationen

## Setup

```bash
npm install
npx supabase start        # startet lokalen Supabase-Stack (Postgres, Studio, etc.)
npx supabase db reset      # wendet Migrationen aus supabase/migrations an
npm run dev                # startet Next.js Dev-Server
```

Umgebungsvariablen (`.env.local`):
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

## Validierungsszenario 1 — Poll erstellen (US-A1/A2/A3)

1. `http://localhost:3000` öffnen
2. Titel "Wohin geht der nächste Ausflug?" eintragen, zwei Optionen ("Wandern", "Kanufahren") hinzufügen
3. "Erstellen" klicken
4. **Erwartung**: Weiterleitung zu `/poll/<token>`, beide Optionen sichtbar, kopierbarer Link angezeigt

## Validierungsszenario 2 — Ohne Login teilnehmen, Option ergänzen (US-B1–B4)

1. Den Link aus Szenario 1 in einem neuen Browser-Profil (oder Inkognito-Fenster) öffnen
2. **Erwartung**: Abfrage nach Anzeigenamen erscheint vor jeder weiteren Interaktion
3. Namen "Alex" eingeben → alle vorhandenen Optionen werden sichtbar
4. Neue Option "Klettern" eintragen und hinzufügen
5. **Erwartung**: "Klettern" erscheint sofort in der Liste mit "Alex" als Ersteller
6. Seite neu laden → Name "Alex" wird automatisch übernommen (keine erneute Abfrage)

## Validierungsszenario 3 — Abstimmen, Stimme ändern, Ranking (US-D1/D2/E1)

1. Als "Alex" für "Wandern" und "Klettern" abstimmen (Mehrfachauswahl)
2. **Erwartung**: Beide Optionen zeigen +1 Stimme
3. Stimme für "Klettern" zurückziehen
4. **Erwartung**: Zähler von "Klettern" sinkt um 1
5. Mit einem zweiten simulierten Teilnehmer (zweites Browser-Profil, eigener Anzeigename) ebenfalls abstimmen
6. Seite neu laden
7. **Erwartung**: Optionen sind absteigend nach aktueller Gesamtstimmenzahl sortiert

## Edge Cases manuell prüfen

- Ungültiges Token in der URL (`/poll/00000000-0000-0000-0000-000000000000`) → Fehleranzeige, keine Abstimmungsinhalte
- Leeren Titel bzw. leeren Optionstext absenden → Fehlermeldung, keine Anlage/kein Hinzufügen
- Mobile-Ansicht bei 360px Breite (Browser-DevTools-Emulation) → alle Kernfunktionen bedienbar

## Automatisierte Tests

```bash
npm run test        # Jest Unit-Tests
npm run test:integration   # Jest Integrationstests gegen lokale Supabase-Instanz
```

Details zu den erwarteten Server-Action-Verträgen: siehe [contracts/server-actions.md](./contracts/server-actions.md). Datenmodell: siehe [data-model.md](./data-model.md).

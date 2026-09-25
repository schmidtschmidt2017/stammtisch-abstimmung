# Quickstart: Missbrauchsschutz einrichten und prüfen

## Einrichten (Reihenfolge einhalten, siehe research.md Punkt 5)

1. Migration `supabase/migrations/0008_app_key_rate_limit.sql` anwenden (additiv)
2. Schlüssel erzeugen (32 Zufallsbytes, base64url) und seinen Fingerabdruck eintragen:
   `insert into private.app_key (key_hash) values ('<sha256 hex>') on conflict (id) do update set key_hash = excluded.key_hash;`
3. `APP_DB_KEY` setzen: Vercel (sensitive, Production + Preview) und lokal in `.env.local`
4. Code veröffentlichen, Online-App prüfen (Abstimmung anlegen, Name, Vorschlag, Stimme, Argument)
5. Migration `supabase/migrations/0009_lock_api.sql` anwenden (Schloss)
6. Online-App erneut prüfen, direkten Zugriff prüfen (Szenario 1)

**Notfall** (App kommt nach Schritt 5 nicht mehr an die Daten): Policies zurück auf offen setzen, also die `*_app`-Policies aus 0009 löschen und die Policies aus 0004/0005 neu anlegen. Danach Ursache suchen (meist fehlt oder stimmt `APP_DB_KEY` nicht).

## Automatisierte Tests

```bash
npm test                # inkl. tests/unit/rate-limit.test.ts
npx tsc --noEmit && npx eslint .
npm run build
```

## Szenario 1 – Schloss (US1)

Mit dem öffentlichen Schlüssel aus `.env.local` direkt an `<SUPABASE_URL>/rest/v1/`:
- `GET polls?select=token` → `[]`
- `POST options` mit einer bestehenden `poll_id` → Fehler (RLS), nichts gespeichert
- `DELETE votes?id=eq.<id>` → nichts gelöscht
- Gleiche Anfragen **mit** `x-app-db-key` → funktionieren (Gegenprobe)

## Szenario 2 – Bremse Einträge (US2)

Lokaler Production-Build, eine Test-Abstimmung. 30 Einträge schnell hintereinander (z. B. Zustimmen/Aufheben) → alle angenommen. 31. Eintrag → Meldung, nichts gespeichert. Nach 60 s → wieder möglich. Zweiter Browser mit anderer "IP" lässt sich lokal nicht nachstellen, dafür Unit-Test für die Kennung.

## Szenario 3 – Bremse Abstimmungen (US3)

6 Abstimmungen in Folge anlegen → die 6. zeigt die Meldung, das Formular behält Titel und Optionen.

## Szenario 4 – Regression

Die Browser-Skripte aus 004 (Szenario 1–3) laufen mit aktivem Schloss fehlerfrei. Dabei die Bremse beachten: Die Skripte brauchen mehr als 30 Einträge pro Minute. Für den Lauf lokal die Grenze per Umgebungsvariable `RATE_LIMIT_WRITE_PER_MINUTE` hochsetzen (nur lokal, Standard 30).

## Szenario 5 – Aufräumen und Datenschutz

`select max(now() - created_at) from private.rate_limit_hits;` ist nie größer als 2 Stunden. `/datenschutz` nennt den Missbrauchsschutz.

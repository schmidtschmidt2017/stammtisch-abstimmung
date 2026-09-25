# Contracts: Missbrauchsschutz

## Supabase-Client (`lib/supabase/server.ts`)

Jede Anfrage trägt `x-app-db-key: ${APP_DB_KEY}` (globaler Header). Fehlt die Variable, wird der Header weggelassen und einmal `console.error` geschrieben.

## `consumeRateLimit(bucket)` (`lib/rate-limit.ts`, NEU)

- `bucket`: `"poll_create" | "write"`, Grenzen aus `lib/limits.ts`
- Liest die IP aus den Request-Headern (`x-real-ip` → `x-forwarded-for[0]` → `"unbekannt"`), bildet `subject = HMAC-SHA256(APP_DB_KEY, ip)` hex
- Ruft `rpc("consume_rate_limit", { p_bucket, p_subject, p_limit, p_window_seconds })`
- Rückgabe `true` (erlaubt) / `false` (Grenze erreicht). Bei Fehler oder fehlendem Schlüssel: `true` + `console.error` (FR-009)

## Neue Fehlercodes je Action

| Action | Bucket | Neuer Code | Meldung im Client |
| --- | --- | --- | --- |
| `createPoll` | `poll_create` | `RATE_LIMITED` | "Du hast in der letzten Stunde schon 5 Abstimmungen erstellt. Bitte versuche es später noch einmal." |
| `setDisplayNameAction` | `write` | `RATE_LIMITED` | "Zu viele Aktionen in kurzer Zeit. Bitte warte einen Moment und versuche es erneut." |
| `addOptionAction` | `write` | `RATE_LIMITED` | wie oben, Text bleibt stehen |
| `saveVotesAction` | `write` | `RATE_LIMITED` | wie oben, Häkchen bleiben stehen |
| `addArgumentAction` | `write` | `RATE_LIMITED` | wie oben, Text und Seite bleiben |
| `setAgreementAction` | `write` | `RATE_LIMITED` | wie oben, Anzeige springt zurück |
| `deleteArgumentAction` | `write` | `RATE_LIMITED` | wie oben, Argument bleibt |

Prüfreihenfolge: Name/Validierung wie bisher → **Bremse** → Datenbankzugriffe. Eingaben, die ohnehin abgelehnt würden, verbrauchen so kein Kontingent.

Nicht gezählt: `getPoll`, Seitenaufrufe, `GET /poll/{token}/admin/{key}` (FR-010).

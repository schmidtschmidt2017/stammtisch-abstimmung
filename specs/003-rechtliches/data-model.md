# Data Model: Rechtliches – Impressum und Datenschutz

Keine neuen Tabellen. Ergänzt werden eine Löschfunktion und ein zeitgesteuerter Job.

## Speicherdauer von Abstimmungen

| Objekt | Regel |
|---|---|
| `polls` | wird gelöscht, wenn `created_at < now() - interval '6 months'` (FR-017) |
| `options`, `votes`, `arguments`, `argument_agreements` | entfallen über die bestehenden Fremdschlüssel `on delete cascade` mit der Abstimmung |

**Kette**: `polls` → `options` (cascade) → `votes` (cascade), `arguments` (cascade) → `argument_agreements` (cascade).

## Funktion `public.delete_expired_polls()`

- `returns integer` – Anzahl gelöschter Abstimmungen (für Test und Protokoll)
- `language sql`, `security definer`, `set search_path = public`
- kein `execute` für `public`, `anon`, `authenticated` (nicht über die öffentliche API aufrufbar)

## Job (`pg_cron`)

| Name | Zeitplan | Aufruf |
|---|---|---|
| `delete-expired-polls` | `15 3 * * *` (täglich 03:15 UTC) | `select public.delete_expired_polls();` |

## State Transitions

Abstimmung: `aktiv` —(Alter > 6 Monate, nächster Joblauf)→ `gelöscht` (samt aller abhängigen Daten). Kein Archiv, keine Wiederherstellung.

## Nicht in der Datenbank

- Betreiberangaben, Speicherdauer-Angabe, Stand-Datum: Konstanten in `lib/legal.ts`
- Cookies (unverändert aus 001): `display_name_<token>`, `client_id_<token>`, Laufzeit 1 Jahr

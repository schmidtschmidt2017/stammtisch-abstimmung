# Data Model: Organisator-Rechte und Limits für Mitglieder

Migration: `supabase/migrations/0007_organizer_limits.sql`. Nur **additive, nullable** Spalten. Der bisherige Code läuft damit unverändert weiter, daher kann die Migration vor dem neuen Code eingespielt werden.

## polls (erweitert)

| Spalte | Typ | Regel |
| --- | --- | --- |
| `admin_key_hash` | `text`, nullable | SHA-256 des Admin-Schlüssels, 64 Kleinbuchstaben-Hex (`check admin_key_hash ~ '^[0-9a-f]{64}$'`). `null` = Abstimmung vor 004 angelegt → kein Organisator, keine Limits (FR-014) |

Wird nur beim Erstellen gesetzt, nie geändert (keine Update-Policy, wie bisher).

## options (erweitert)

| Spalte | Typ | Regel |
| --- | --- | --- |
| `created_by_client_id` | `uuid`, nullable | Teilnehmer-Identität (`client_id`-Cookie) der Person, die den Vorschlag ergänzt hat. `null` bei Startvorschlägen (FR-010) und bei Vorschlägen vor 004 |

Index `options_poll_client_idx (poll_id, created_by_client_id)` für das Zählen.

Die Kennung verlässt den Server nie. `getPoll` liefert nur die abgeleitete Zahl `ownOptionCount`, wie `isMine` bei Argumenten.

## arguments (unverändert, neuer Index)

Hat bereits `created_by_client_id` und `side`. Neuer Index `arguments_option_client_side_idx (option_id, created_by_client_id, side)` für das Zählen.

## Rollen (abgeleitet, nicht gespeichert)

| Rolle | Bedingung | Limits |
| --- | --- | --- |
| Organisator | `polls.admin_key_hash` gesetzt **und** Cookie `admin_<token>` passt dazu | keine |
| Mitglied | `polls.admin_key_hash` gesetzt, Cookie fehlt oder passt nicht | 8 Vorschläge je Abstimmung, 10 Contra + 10 Pro je Vorschlag |
| ohne Organisator | `polls.admin_key_hash` ist `null` | keine (wie bisher) |

## Konstanten (`lib/limits.ts`)

- `MAX_OPTIONS_PER_MEMBER = 8`
- `MAX_ARGUMENTS_PER_SIDE_PER_MEMBER = 10`

## Cookies

| Name | Inhalt | Eigenschaften |
| --- | --- | --- |
| `admin_<pollToken>` (NEU) | Admin-Schlüssel im Klartext | `httpOnly`, `secure` (Production), `sameSite=lax`, `path=/`, 1 Jahr |
| `display_name_<pollToken>`, `client_id_<pollToken>` | unverändert (001) | |

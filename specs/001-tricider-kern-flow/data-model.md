# Data Model: Tricider Clone – Kern-Flow

## Entities

### Poll (Abstimmung)

| Feld | Typ | Regeln |
|---|---|---|
| `id` | `uuid`, PK | `default gen_random_uuid()` |
| `token` | `uuid` | zufällig, unique, dient als Teil des Teilnahme-Links (`/poll/[token]`); nicht sequenziell (FR-004) |
| `title` | `text` | 3–120 Zeichen, nicht nur Leerzeichen (FR-001/FR-002) |
| `created_at` | `timestamptz` | `default now()` |

### Option (Abstimmungsoption)

| Feld | Typ | Regeln |
|---|---|---|
| `id` | `uuid`, PK | `default gen_random_uuid()` |
| `poll_id` | `uuid`, FK → `polls.id` | `on delete cascade` |
| `text` | `text` | nicht leer/nur Leerzeichen (FR-010) |
| `created_by_name` | `text` | Anzeigename des Erstellers (FR-008/FR-009) |
| `created_at` | `timestamptz` | `default now()` |

### Vote (Stimme)

| Feld | Typ | Regeln |
|---|---|---|
| `id` | `uuid`, PK | `default gen_random_uuid()` |
| `option_id` | `uuid`, FK → `options.id` | `on delete cascade` |
| `client_id` | `uuid` | anonyme, im Browser-Cookie gespeicherte Kennung des Teilnehmers |
| `display_name` | `text` | Anzeigename zum Zeitpunkt der Stimmabgabe (Snapshot, für Anzeige/Debug) |
| `created_at` | `timestamptz` | `default now()` |

**Constraint**: `unique (option_id, client_id)` — ein Teilnehmer kann pro Option nur einmal stimmen; Mehrfachauswahl über mehrere Options-Zeilen (US-D1); Entfernen der Stimme = Delete der Zeile (US-D2).

## Relationships

- `Poll` 1—n `Option` (eine Abstimmung hat mehrere Optionen)
- `Option` 1—n `Vote` (eine Option hat mehrere Stimmen von unterschiedlichen `client_id`s)
- Kein direktes `User`-Entity — Teilnehmer werden ausschließlich über `client_id` + `display_name` im Browser-Kontext abgebildet (siehe spec.md, Key Entities)

## Derived Data (nicht persistiert)

- **Ranking**: `SELECT option_id, COUNT(*) AS votes FROM votes GROUP BY option_id ORDER BY votes DESC` (US-E1)

## Validation Rules (Zusammenfassung)

- `polls.title`: `length(trim(title)) BETWEEN 3 AND 120`
- `options.text`: `length(trim(text)) > 0`
- `votes`: kein Duplikat pro (`option_id`, `client_id`) — DB-Constraint statt Anwendungslogik als letzte Verteidigungslinie

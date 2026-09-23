# Data Model: Pro- und Contra-Argumente

Ergänzt [001/data-model.md](../001-tricider-kern-flow/data-model.md). Bestehende Tabellen bleiben unverändert.

## Entities

### Argument (`arguments`)

| Feld | Typ | Regeln |
|---|---|---|
| `id` | `uuid`, PK | `default gen_random_uuid()` |
| `option_id` | `uuid`, FK → `options.id` | `on delete cascade` (Argumente entfallen mit der Option) |
| `side` | `text` | `check (side in ('pro', 'contra'))` (FR-007) |
| `text` | `text` | `check (char_length(trim(text)) between 1 and 300)`; gespeichert getrimmt (FR-008) |
| `created_by_name` | `text` | Anzeigename des Verfassers zum Zeitpunkt des Schreibens (FR-003, FR-009) |
| `created_by_client_id` | `uuid` | Teilnehmer-Identität des Verfassers; bestimmt das Löschrecht (FR-010); wird nie an den Browser ausgeliefert |
| `created_at` | `timestamptz` | `default now()`; Sortierung bei Gleichstand (FR-004) |

**Index**: `arguments_option_id_idx on (option_id)`

### Zustimmung (`argument_agreements`)

| Feld | Typ | Regeln |
|---|---|---|
| `id` | `uuid`, PK | `default gen_random_uuid()` |
| `argument_id` | `uuid`, FK → `arguments.id` | `on delete cascade` (FR-011) |
| `client_id` | `uuid` | Teilnehmer-Identität des Zustimmenden |
| `created_at` | `timestamptz` | `default now()` |

**Constraint**: `unique (argument_id, client_id)` – höchstens eine Zustimmung je Teilnehmer und Argument (FR-014), auch bei parallelen Anfragen.

**Index**: Der Unique-Constraint erzeugt einen Index mit `argument_id` als erster Spalte – er deckt Abfragen nach `argument_id` ab; kein zusätzlicher Index nötig.

Kein Anzeigename in `argument_agreements`: wer zugestimmt hat, wird nicht angezeigt (FR-005) und muss daher nicht gespeichert werden (Datensparsamkeit).

## Relationships

- `Option` 1—n `Argument`
- `Argument` 1—n `Zustimmung` (von unterschiedlichen `client_id`s)
- Teilnehmer weiterhin ohne eigene Tabelle: `client_id` + Anzeigename aus den Cookies `client_id_<pollToken>` / `display_name_<pollToken>` (001)

## RLS

Wie 001/`0004_rls.sql`: RLS aktiviert; Policies `select`, `insert`, `delete` mit `using (true)` / `with check (true)` für beide Tabellen. Die fachlichen Regeln (Name vorhanden, Option/Argument gehört zur Abstimmung des Links, nur eigene Argumente löschen) setzen die Server Actions durch – siehe [research.md](./research.md) Punkt 7 zum bekannten Restrisiko.

## Derived Data (nicht persistiert)

Je Option liefert `getPoll` eine Liste `ArgumentView`:

| Feld | Herkunft |
|---|---|
| `id`, `side`, `text`, `createdByName`, `createdAt` | `arguments` |
| `agreementCount` | Anzahl `argument_agreements` je Argument |
| `agreedByMe` | Zustimmung mit eigener `client_id` vorhanden (FR-016) |
| `isMine` | `created_by_client_id` = eigene `client_id` (serverseitig berechnet, FR-010) |

**Sortierung beim Laden** (FR-004, SC-004): erst Block Pro, dann Block Contra; je Block `agreementCount` absteigend, bei Gleichstand `createdAt` aufsteigend.

**Zusammenfassung** (FR-001): Anzahl Pro / Anzahl Contra der aktuellen (lokalen) Liste.

## State Transitions

- **Zustimmung**: `nicht zugestimmt` —(Klick, `agree=true`)→ `zugestimmt` —(Klick, `agree=false`)→ `nicht zugestimmt`. Wiederholte Anfragen mit demselben Zielzustand ändern nichts (idempotent).
- **Argument**: `existiert` —(Verfasser löscht, bestätigt)→ `gelöscht` (inkl. aller Zustimmungen). Kein Bearbeiten (FR-012).

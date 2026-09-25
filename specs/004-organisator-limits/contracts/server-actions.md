# Contracts: Organisator-Rechte und Limits

Die Schnittstellen sind wie in [001](../../001-tricider-kern-flow/contracts/server-actions.md) und [002](../../002-pro-contra-argumente/contracts/server-actions.md) Next.js Server Actions, dazu kommt ein Route Handler für den Admin-Link. Die Rolle (Organisator / Mitglied / ohne Organisator) bestimmt jede Action selbst, siehe [data-model.md](../data-model.md#rollen-abgeleitet-nicht-gespeichert).

---

## `createPoll` (erweitert)

- Erzeugt den Admin-Schlüssel, speichert `admin_key_hash` mit der Abstimmung (FR-001/FR-002)
- Setzt vor dem Redirect den Cookie `admin_<token>` (FR-003)
- Startvorschläge ohne `created_by_client_id` (FR-010)
- Redirect wie bisher auf `/poll/{token}`

## `GET /poll/{token}/admin/{key}` (NEU, Route Handler)

| Fall | Antwort |
| --- | --- |
| Token bekannt, `admin_key_hash` gesetzt, `sha256(key)` passt | Cookie `admin_<token>` = `key` setzen, `303` → `/poll/{token}` |
| Token bekannt, Schlüssel falsch oder `admin_key_hash` = `null` | kein Cookie, `303` → `/poll/{token}?admin=ungueltig` |
| Token unbekannt / DB-Fehler | kein Cookie, `303` → `/poll/{token}` (zeigt "Abstimmung nicht gefunden" bzw. den normalen Fehlerfall) |

Antworten tragen `Cache-Control: no-store` und `Referrer-Policy: no-referrer`.

## `getPoll` (erweitert)

Zusätzlich zu den bisherigen Feldern:

```ts
interface PollViewer {
  isOrganizer: boolean;   // Cookie passt zum admin_key_hash
  limitsApply: boolean;   // admin_key_hash gesetzt && !isOrganizer
  ownOptionCount: number; // eigene Vorschläge dieser client_id in der Abstimmung (0 ohne client_id)
}
// PollData.viewer: PollViewer
```

`admin_key_hash` und `created_by_client_id` werden nie an den Client ausgeliefert.

## `addOptionAction` (erweitert)

- Speichert `created_by_client_id` = eigene `client_id`
- Mitglied mit `ownOptionCount >= 8` → `{ error: "OPTION_LIMIT_REACHED" }`, nichts gespeichert (FR-009/FR-012)
- Rückgabe bei Erfolg jetzt `{ ok: true }` (damit das Formular sein Feld leert, [research.md](../research.md) Punkt 6)
- Neuer Zustand im Fehlerfall: das Formular behält den Text (FR-018)

| Code | Anzeige |
| --- | --- |
| `OPTION_LIMIT_REACHED` | "Du hast bereits 8 Vorschläge gemacht – mehr sind nicht möglich." |

## `addArgumentAction` (erweitert)

- Mitglied mit ≥ 10 eigenen Argumenten dieser Seite unter dieser Option → `{ error: "ARGUMENT_LIMIT_REACHED" }`, nichts gespeichert (FR-011/FR-012)
- Prüfreihenfolge: Name → Validierung (002) → Option gehört zur Abstimmung → Limit → Insert

| Code | Anzeige |
| --- | --- |
| `ARGUMENT_LIMIT_REACHED` | "Du hast hier bereits 10 {Contra\|Pro}-Argumente geschrieben – mehr sind nicht möglich." Text und Seitenwahl bleiben (FR-018) |

`setAgreementAction`, `deleteArgumentAction`, `saveVotesAction`, `setDisplayNameAction`: unverändert. Zustimmungen und Stimmen sind nicht begrenzt.

---

## UI-Vertrag

**Abstimmungsseite**
- `?admin=ungueltig` → Hinweis "Dieser Admin-Link ist ungültig." mit Link "Zur Abstimmung" (`/poll/{token}`) (FR-005)
- Organisator: Kennzeichnung "Du bist Organisator", darunter Box "Admin-Link" mit Link, Kopier-Knopf und dem Hinweis aus FR-007. Wird auch vor der Namensabfrage angezeigt (US1/AC5)
- Mitglied / ohne Organisator: nichts davon (FR-008)

**Vorschlag hinzufügen** (`OptionAddForm`)
- Nur bei `limitsApply`: Zeile "Du kannst noch {8 − ownOptionCount} von 8 Vorschlägen machen." Bei 0 statt des Formulars "Du hast alle 8 Vorschläge gemacht." (FR-015)

**Argumentbereich** (`ArgumentPanel`, Prop `limitsApply`)
- Verbleibend je Seite = 10 − Anzahl lokaler Argumente mit `isMine && side` (FR-017)
- Zeile "Du kannst hier noch {c} Contra- und {p} Pro-Argumente schreiben." unter der Seitenwahl; Seite mit 0 verbleibenden ist gesperrt (`disabled`); beide 0 → statt des Formulars "Du hast hier alle 10 Contra- und 10 Pro-Argumente geschrieben." (FR-016)
- Organisator / ohne Organisator: keine Zeile, nichts gesperrt (FR-019)

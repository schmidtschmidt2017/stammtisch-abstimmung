# Contracts: Server Actions / API — Tricider Clone Kern-Flow

Da es sich um eine Next.js-Fullstack-Anwendung ohne separaten Backend-Service handelt, werden die "Schnittstellen" als Server Actions (bzw. optional äquivalente API-Routen) dokumentiert, die von den Client-Komponenten aufgerufen werden.

## `createPoll`

**Trigger**: US-A1, US-A2 — Formular auf der Startseite

**Input**:
```ts
{
  title: string;       // 3-120 Zeichen, wird getrimmt validiert
  options: string[];   // mind. 2 nicht-leere Einträge
}
```

**Output (Erfolg)**:
```ts
{ pollToken: string }  // zum Redirect nach /poll/[pollToken]
```

**Output (Fehler)**:
```ts
{ error: "TITLE_REQUIRED" | "OPTIONS_REQUIRED" }
```

**Verhalten**: Legt `polls`-Zeile + zugehörige `options`-Zeilen an. Titel-Validierung → FR-001/FR-002. Fehlt bei leerem Titel/leeren Optionen → keine Anlage, Fehlercode zurück (US-A1 AC2).

---

## `getPoll`

**Trigger**: Laden der Detailseite `/poll/[token]` (US-B1, US-B3)

**Input**: `{ token: string }` (aus der URL)

**Output (Erfolg)**:
```ts
{
  title: string;
  options: Array<{ id: string; text: string; createdByName: string; voteCount: number }>; // bereits nach voteCount DESC sortiert (US-E1)
}
```

**Output (Fehler)**: `{ error: "NOT_FOUND" }` — ungültiges/unbekanntes Token (Edge Case)

---

## `addOption`

**Trigger**: US-B4 — "Hinzufügen"-Button

**Input**:
```ts
{
  pollToken: string;
  text: string;          // nicht leer/nur Leerzeichen
  displayName: string;   // aus Cookie/Session
}
```

**Output (Erfolg)**: `{ optionId: string }`

**Output (Fehler)**: `{ error: "TEXT_REQUIRED" | "NAME_REQUIRED" }`

---

## `castVote`

**Trigger**: US-D1 — Checkbox aktivieren + bestätigen

**Input**:
```ts
{ optionId: string; clientId: string; displayName: string }
```

**Output (Erfolg)**: `{ voteId: string }`

**Output (Fehler)**: `{ error: "ALREADY_VOTED" }` (idempotent behandelbar, kein harter Fehler nötig)

---

## `removeVote`

**Trigger**: US-D2 — Checkbox deaktivieren + bestätigen

**Input**: `{ optionId: string; clientId: string }`

**Output (Erfolg)**: `{ removed: true }`

---

## `setDisplayName`

**Trigger**: US-B2 — Namensdialog bei Erstbesuch

**Input**: `{ pollToken: string; displayName: string }`

**Output**: setzt Cookie `display_name_<pollToken>` + `client_id_<pollToken>` (falls noch nicht vorhanden), keine DB-Schreiboperation nötig.

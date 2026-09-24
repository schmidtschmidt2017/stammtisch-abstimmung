# Contracts: Server Actions — Pro- und Contra-Argumente

Wie in [001/contracts/server-actions.md](../../001-tricider-kern-flow/contracts/server-actions.md) sind die Schnittstellen Next.js Server Actions. Alle drei neuen Actions lesen Anzeigenamen und Client-ID aus den Cookies der Abstimmung (`display_name_<pollToken>`, `client_id_<pollToken>`) und **rufen kein `revalidatePath` auf** (FR-023, siehe [research.md](../research.md) Punkt 3).

Gemeinsame Fehlercodes:

| Code | Bedeutung | Anzeige im Client |
|---|---|---|
| `NAME_REQUIRED` | kein Anzeigename / keine Client-ID für diese Abstimmung (FR-018) | „Bitte gib zuerst deinen Namen ein.“ |
| `NOT_FOUND` | Abstimmung, Option oder Argument existiert nicht (mehr) bzw. gehört nicht zur Abstimmung des Links | beim Zustimmen/Löschen: „Dieses Argument wurde inzwischen gelöscht.“ + Argument entfernen (FR-024) |
| `UNKNOWN` | Datenbank-/Netzfehler | „Speichern fehlgeschlagen. Bitte versuche es erneut.“, gespeicherten Stand wiederherstellen (FR-024) |

---

## `getPoll` (erweitert)

**Änderung**: Jede Option erhält zusätzlich `arguments: ArgumentView[]`, sortiert nach FR-004.

```ts
interface ArgumentView {
  id: string;
  side: "pro" | "contra";
  text: string;
  createdByName: string;
  createdAt: string;        // ISO-Zeitpunkt
  agreementCount: number;
  agreedByMe: boolean;
  isMine: boolean;          // darf löschen; Client-ID des Verfassers wird nie ausgeliefert
}
```

Stimmen, Ranking und bestehende Felder bleiben unverändert (FR-019).

---

## `addArgumentAction`

**Trigger**: US1 – Absenden im Eingabefeld des Argumentbereichs

**Input**: `(pollToken: string, input: { optionId: string; side: "pro" | "contra" | null; text: string })`

**Validierung** (Reihenfolge): Name/Client-ID → Seite gewählt → Text getrimmt nicht leer → ≤ 300 Unicode-Zeichen → Option gehört zur Abstimmung des Tokens

**Output (Erfolg)**: `{ argument: ArgumentView }` (mit `agreementCount: 0`, `agreedByMe: false`, `isMine: true`)

**Output (Fehler)**: `{ error: "NAME_REQUIRED" | "SIDE_REQUIRED" | "TEXT_REQUIRED" | "TEXT_TOO_LONG" | "NOT_FOUND" | "UNKNOWN" }`

Meldungen (FR-008): `SIDE_REQUIRED` → „Bitte wähle Contra oder Pro.“, `TEXT_REQUIRED` → „Bitte gib ein Argument ein.“, `TEXT_TOO_LONG` → „Das Argument darf höchstens 300 Zeichen lang sein.“

---

## `setAgreementAction`

**Trigger**: US2 – Klick auf „Zustimmen“ / „Zugestimmt ✓“

**Input**: `(pollToken: string, input: { argumentId: string; agree: boolean })` – **Zielzustand**, nicht Umschalten (idempotent, [research.md](../research.md) Punkt 2)

**Verhalten**: prüft Name/Client-ID und dass das Argument zu einer Option der Abstimmung gehört; `agree=true` → Insert, bestehende Zustimmung ist kein Fehler; `agree=false` → Delete, fehlende Zustimmung ist kein Fehler. Erlaubt auch das eigene Argument (FR-017).

**Output (Erfolg)**: `{ agreed: boolean; agreementCount: number }` – autoritativer Stand nach der Änderung

**Output (Fehler)**: `{ error: "NAME_REQUIRED" | "NOT_FOUND" | "UNKNOWN" }`

---

## `deleteArgumentAction`

**Trigger**: US3 – „Löschen“ am eigenen Argument, nach bestätigter Sicherheitsabfrage (Abfrage im Client)

**Input**: `(pollToken: string, input: { argumentId: string })`

**Verhalten**: löscht nur, wenn das Argument zur Abstimmung gehört **und** `created_by_client_id` der eigenen Client-ID entspricht; Zustimmungen entfallen per Cascade (FR-011).

**Output (Erfolg)**: `{ deleted: true }`

**Output (Fehler)**: `{ error: "NAME_REQUIRED" | "NOT_FOUND" | "UNKNOWN" }` – `NOT_FOUND` auch bei fremden Argumenten (FR-012, US3/AC4), damit nicht erkennbar ist, ob es existiert

---

## UI-Vertrag `ArgumentPanel` (je Option)

- Kopf: umrandeter `<button aria-expanded>` „Argumente · {contra} Contra · {pro} Pro“ mit „Aufklappen“/„Zuklappen“ und drehendem Pfeil (FR-001/FR-002), initial zu
- Aufgeklappt: Block Contra, dann Block Pro (leere Blöcke entfallen); je Argument Kennzeichen „+ Pro“/„− Contra“, Text (umbrechend), „von {Name}“, Knopf „👍 {Anzahl} Zustimmen“ bzw. „👍 {Anzahl} Zugestimmt ✓“ (FR-003/FR-016), bei eigenen Argumenten „Löschen“
- Ohne Argumente: „Noch keine Argumente“
- Am Ende: eigenes `<form>` mit Contra/Pro-Auswahl (in dieser Reihenfolge, keine Vorauswahl), Textfeld mit Zähler „n/300“, Knopf „Hinzufügen“ (FR-007/FR-008)
- Knöpfe während einer laufenden Anfrage gesperrt (FR-024)
- Liegt vollständig außerhalb des `<label>` und des Stimm-`<form>` (FR-020)

# Contract: Server Action `askHelpAction` und Kasten „Hilfe fragen“

Datei `app/poll/[token]/help-actions.ts`, beginnt mit `"use server";`.

Sie exportiert **nur** `askHelpAction` und Typen. Geprüft wird das in `tests/unit/action-exports.test.ts`.

Entschlüsseln, OpenAI-Aufrufe und Suche stehen in `lib/`; die Action verdrahtet nur, wie `ai-summary-actions.ts` in 014.

## Signatur

```ts
export type HelpActionState = {
  /** Echo der gestellten Frage (≤ 500 Zeichen) – nur zur Anzeige über der Antwort. */
  question?: string;
  answer?: { kind: "answered"; text: string; sources: HelpSource[] } | { kind: "refused" };
  error?: HelpError;
};

export async function askHelpAction(
  pollToken: string,
  formData: FormData, // Feld "question"
): Promise<HelpActionState>;
// Kein vorheriger Zustand: Der Kasten ruft die Action ueber eine Huelle im Browser auf
// (useActionState). Die letzte Frage und Antwort gehen nicht zurueck an den Server.
```

`HelpSource` und `HelpError` sind beschrieben in [data-model.md](../data-model.md#7-laufzeit-typen-flüchtig-nie-gespeichert).

## Ablauf (Reihenfolge ist Vertrag)

| # | Schritt | Ergebnis bei Ablehnung | zählt `help_question_poll`? | OpenAI? |
|---|---|---|---|---|
| 1 | `deadline = now + 18 000 ms` | – | – | – |
| 2 | `requireOrganizer(pollToken, "askHelp")` | `FORBIDDEN` / `NOT_FOUND` | nein | nein |
| 3 | `validateHelpQuestion(formData.get("question"))`: trimmen; leer bzw. nur Leer-/Sonderzeichen ergibt `QUESTION_EMPTY`; > 500 Zeichen ergibt `QUESTION_TOO_LONG` | wie links | nein | nein |
| 4 | `consumeRateLimit("help_question")` (IP, fail-open) | `RATE_LIMITED` | nein | nein |
| 5 | Key-Zeile laden (`loadAiKeyRecord(poll.id)`) | keine ergibt `NO_KEY` | nein | nein |
| 6 | Status `invalid` / `no_quota` / `model_missing` | `AI_KEY_INVALID` / `AI_KEY_NO_QUOTA` / `AI_KEY_MODEL_MISSING` | nein | nein |
| 7 | Master-Key fehlt bzw. Entschlüsselung oder Format scheitert | `UNAVAILABLE` (+ Konfigurationslog) | nein | nein |
| 8 | Index lesbar und nicht leer (`helpIndexReady()`) | `UNAVAILABLE` (+ Konfigurationslog) | nein | nein |
| 9 | `consumeStrictRateLimit("help_question_poll", { pollId })` | `limited` ergibt `POLL_LIMIT`, `error` ergibt `UNAVAILABLE` | **ja** (fail-closed) | nein |
| 10 | `runHelpChain({ question, apiKey, deadline })` | siehe unten | – | ja |
| 11 | Key-Status bzw. Neu-Verschlüsselung und Logzeile über `after()` | – | – | – |

- Schritte 5 bis 11 stehen als reine Funktion `runHelpQuestion(input, deps)` in `lib/help/flow.ts`, mit Jest geprüft.
- Die Action verdrahtet nur `deps`, wie `runAiSummaryPipeline` in 014.

**Ergebnis von Schritt 10:**

| Kette | Rückgabe |
|---|---|
| `answered` | `{ question, answer: { kind: "answered", text, sources } }` |
| `refused` (`threshold` / `model` / `no_valid_source`) | `{ question, answer: { kind: "refused" } }` |
| Fehler mit `organizerError` | `{ question, error: organizerError }` (`AI_KEY_*`, `EMBEDDING_MODEL_MISSING`) |
| alle anderen Fehler | `{ question, error: "UNAVAILABLE" }` |

**Zusicherungen:**
- Die Antwort enthält nie Key, Chiffrat, Rohantwort von OpenAI, Trefferliste oder Ähnlichkeitswerte.
- Keine automatische Wiederholung (FR-024).
- Kein `revalidatePath`, denn es ändert sich keine Seite.
- Eine geänderte Key-Zeile (Status) erscheint beim nächsten Laden des Organisator-Bereichs.

## Kasten `components/help-box.tsx` (`"use client"`)

**Props:** `{ pollToken: string; hasKey: boolean }`

`OrganizerBox` rendert den Kasten direkt nach `AiKeyForm` mit `hasKey={aiKey !== null}`. Teilnehmern wird `OrganizerBox` nie gerendert (004/FR-008).

**Darstellung:**

| Zustand | Anzeige |
|---|---|
| `hasKey = false` | Überschrift „Hilfe fragen“, Text `HELP_MESSAGES.NO_KEY`, kein Formular |
| bereit | Beschriftete `<textarea name="question" maxLength={500}>` mit Zeichenzähler „n/500“ (`aria-describedby` auf Hinweis und Zähler), Button „Fragen“, Hinweis `HELP_PRIVACY_NOTICE` mit `<PrivacyLink />` |
| wartet (`isPending`) | Button `disabled`; `role="status"`: „Die Hilfe sucht in Handbuch und Datenschutzerklärung …“ |
| beantwortet | „Deine Frage: …“, Antworttext, Liste „Quellen“ mit „Dokument · Abschnitt“ (Datenschutz-Quellen verlinkt auf `/datenschutz`, neuer Tab), Kennzeichnung `HELP_AI_LABEL` |
| abgelehnt | „Deine Frage: …“, `HELP_REFUSAL_TEXT`, keine Quellen |
| Fehler | `role="alert"`: `HELP_MESSAGES[error]`; die Frage bleibt im Feld |

- Nach einer Antwort wird das Feld geleert, die Frage steht über der Antwort.
- Bei einem Fehler bleibt der Text im Feld (kontrolliertes Feld mit `useState`).
- Der Kasten importiert zur Laufzeit nur `lib/help/messages.ts` und die Action. Das prüft `tests/unit/client-bundle.test.ts`.

## Texte (`lib/help/messages.ts`, rein, auch im Browser nutzbar)

| Schlüssel | Text |
|---|---|
| `HELP_REFUSAL_TEXT` | Dazu steht nichts in der Hilfe der Stammtisch-Abstimmung. Bitte formuliere die Frage anders oder schau ins Impressum bzw. in die Datenschutzerklärung. |
| `HELP_AI_LABEL` | Von einer KI erstellt – kann Fehler enthalten. |
| `HELP_PRIVACY_NOTICE` | Deine Frage wird mit deinem OpenAI-Schlüssel an OpenAI übermittelt und kostet dich einen Bruchteil eines Cents. Bitte keine persönlichen Daten eingeben. |
| `HELP_MESSAGES.NO_KEY` | Hinterlege oben deinen OpenAI-Schlüssel, um die Hilfe zu nutzen. |
| `HELP_MESSAGES.QUESTION_EMPTY` | Bitte gib zuerst eine Frage ein. |
| `HELP_MESSAGES.QUESTION_TOO_LONG` | Die Frage ist zu lang – höchstens 500 Zeichen. |
| `HELP_MESSAGES.RATE_LIMITED` | Du hast gerade schon mehrere Fragen gestellt. Bitte warte ein paar Minuten. |
| `HELP_MESSAGES.POLL_LIMIT` | Für diese Abstimmung ist die Zahl der Hilfe-Fragen für heute erreicht. Bitte versuche es in einigen Stunden noch einmal. |
| `HELP_MESSAGES.EMBEDDING_MODEL_MISSING` | Dein OpenAI-Schlüssel darf das Suchmodell „text-embedding-3-small“ nicht nutzen. Gib es in deinem OpenAI-Projekt frei oder nutze einen anderen Schlüssel. |
| `HELP_MESSAGES.UNAVAILABLE` | Die Hilfe ist gerade nicht verfügbar. Bitte versuche es später noch einmal. |
| `HELP_MESSAGES.AI_KEY_INVALID` / `AI_KEY_NO_QUOTA` / `AI_KEY_MODEL_MISSING` | wie `AI_SUMMARY_MESSAGES` aus 014 (wiederverwendet, nicht kopiert) |
| `HELP_MESSAGES.FORBIDDEN` | Nur der Organisator kann die Hilfe nutzen. |
| `HELP_MESSAGES.NOT_FOUND` | `POLL_NOT_FOUND_MESSAGE` |

Die Texte für Bremse und Tagesgrenze kommen über `RATE_LIMIT_MESSAGES.help_question` bzw. `help_question_poll` aus `lib/limits.ts`, wie in 014.

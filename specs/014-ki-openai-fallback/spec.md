# Feature Specification: KI-Zusammenfassung – automatischer OpenAI-Fallback mit eigenem Key des Organisators

**Feature Branch**: `014-ki-openai-fallback`

**Created**: 2026-10-05

**Status**: Ausgeliefert 2026-10-13 (umgesetzt ab 2026-10-05, Commit `3ddf2f9`; Migration 0018 angewendet, online geprüft). Offen: optionale Prüfung T044 und die rechtliche Prüfung (Offene Punkte 4)

**Input**: User description: "Die KI-Zusammenfassung läuft derzeit über ein externes n8n. Falls dieses nicht erreichbar sein sollte, was in Zukunft anzunehmen ist, soll über eine KI-API die Zusammenfassung gemacht werden. Es soll automatisch erkannt werden: Wenn die n8n-KI nicht verfügbar ist, soll eine KI-API diese Zusammenfassung liefern. Am besten mit OpenAI, da ich da schon einen Key habe. Jeder, der als Organisator eine Abstimmung initiiert, soll seinen eigenen KI-Key verwenden. Der KI-Key soll dabei irgendwo und irgendwie sicher gespeichert werden."

Baut auf [specs/013-ki-zusammenfassung](../013-ki-zusammenfassung/spec.md) auf: Server Action `app/poll/[token]/ai-summary-actions.ts`, `lib/ai-summary.ts`, Workflow-Export `specs/013-ki-zusammenfassung/n8n-workflow.json`.

Die Spec ist entstanden aus Recherche zur Codebasis, zur OpenAI-API (Stand Oktober 2026) und zur Key-Speicherung. Danach haben Prüfer den Entwurf aus vier Blickwinkeln gegengeprüft: Sicherheit, Ausfall-Erkennung, Datenschutz, Vollständigkeit.

## Mit dem Nutzer abgestimmt

1. **n8n bleibt der erste Weg.** Jede Anfrage geht zuerst an den n8n-Webhook, wie in 013.
2. **Automatischer Fallback je Anfrage.** Ist n8n **nicht verfügbar**, ruft der Server direkt die OpenAI-API auf. Das Ergebnis ist dasselbe: eine Einordnung (`clear_favorite | close_race | controversial | low_participation`) und danach eine deutsche Zusammenfassung mit 4 bis 6 Sätzen.
3. **Eigener Key des Organisators, einer je Abstimmung.** Es gibt keine Konten. „Organisator“ ist, wer den geheimen Admin-Link der Abstimmung hat (`lib/organizer.ts`). Eingegeben wird der Key **nur im Organisator-Bereich**. Er ist optional und lässt sich prüfen, ersetzen und entfernen. Im Formular zum Erstellen steht er **nicht**.
4. **Sichere Speicherung auf dem Server.** Der Key geht **nie** zurück an den Browser, auch nicht an den Organisator selbst.
5. **Kein Betreiber-Key.** Ist n8n ausgefallen und hat die Abstimmung keinen brauchbaren Key, kommt die Meldung „gerade nicht verfügbar“.
6. **Kostenschutz:** höchstens **20 Zusammenfassungen über den Key je Abstimmung und Tag**. Die bestehende Bremse von 3 je IP in 10 Minuten bleibt.
   - *Auslegung:* Gezählt werden OpenAI-**Durchläufe**, also Versuche, nicht nur erfolgreiche Texte. „Tag“ heißt: gleitende 24 Stunden.
7. **Keine Herkunftsangabe.** Die Seite zeigt nicht, ob n8n oder OpenAI geantwortet hat.

## Gesetzte Standards

1. Der Browser ruft weder n8n noch OpenAI direkt auf. Beides macht nur `requestAiSummaryAction` auf dem Server.
2. **Was „nicht verfügbar“ heißt:**
   - Die n8n-Variablen fehlen, es gibt einen Netzwerkfehler oder eine Zeitüberschreitung.
   - n8n antwortet mit einem HTTP-Status außer 2xx.
   - Die Antwort ist unbrauchbar: kein JSON, `summary` fehlt oder ist leer.
   - **Kein Fallback-Grund:** n8n antwortet mit 2xx und gültigem Text. Das gilt auch, wenn die Kategorie `unknown` ist (fester Text „konnte nicht einordnen“). n8n war dann verfügbar. Dieser Fall ließe sich außerdem per Prompt-Injection gezielt auslösen und würde den Organisator Geld kosten.
3. Der **n8n-Timeout** sinkt von 45 s auf **25 s**. n8n braucht normalerweise etwa 10 s.
4. Der OpenAI-Pfad baut den n8n-Workflow **wortgleich** nach: Textaufbereitung, Einordnungs-Prompt, drei Zusammenfassungs-Prompts, feste Texte. Alles steht in **einem** Modul `lib/ai-summary-prompts.ts`. Ein Test vergleicht es mit `n8n-workflow.json`. Einzige Abweichung ist die Längengrenze für OpenAI (Standard 14).
5. Endpunkt: `POST https://api.openai.com/v1/responses` per `fetch`, ohne SDK.
   - Das Modell steht in `OPENAI_MODEL` (Standard `gpt-6-luna`, siehe Offene Punkte).
   - Immer `store: false`.
6. Der Key wird in der App mit **AES-256-GCM** verschlüsselt. Der Master-Key liegt nur in Vercel (`AI_KEY_ENCRYPTION_KEYS`). In der Datenbank steht nur das Chiffrat, in der Tabelle `public.poll_ai_keys`.
7. Es gibt zwei neue Bremsen, beide **fail-closed**: Fällt die Zählung aus, wird OpenAI nicht aufgerufen.
   - `ai_summary_poll`: 20 je Abstimmung in 24 Stunden.
   - `ai_key_check`: Prüfungen eines Keys.
8. Die Kennzeichnung wird allgemein: „Von einer KI erstellt – kann Fehler enthalten. Nur für dich sichtbar.“
9. Datenschutz:
   - OpenAI steht als **sonstiger Empfänger im Auftrag des Organisators** in der Datenschutzerklärung, **nicht** als Auftragsverarbeiter des Betreibers.
   - Der Hinweis im Namensdialog nennt die KI-Anbieter.
10. Vorhandene Teile werden wiederverwendet:
    - `requireOrganizer` / `checkWriteAccess` (`lib/poll-access.ts`)
    - `consume_rate_limit` und `createClient` mit `x-app-db-key`
    - das Muster von `PollMailForm`
11. Ein vom Organisator **gesperrter** Teilnehmer (009) löst **keinen** OpenAI-Fallback aus. Der n8n-Pfad bleibt für ihn wie in 013.
12. Ist der Text für OpenAI länger als **40 000 Zeichen**, wird er vorher gekürzt. Vorschläge kommen nach Stimmen sortiert, Argumente nach Zustimmungen, deshalb wird am Ende abgeschnitten. Dazu kommt der Hinweis „[… gekürzt]“. Das ist eine bewusste Abweichung vom n8n-Text und schützt vor Kosten durch aufgeblähte Abstimmungen.

## User Scenarios & Testing *(mandatory)*

### User Story 1 – n8n läuft (P1, Verhalten wie 013)

1. **Given** n8n antwortet innerhalb von 25 s mit gültigem Text, **When** ein Teilnehmer „✨ Zusammenfassen lassen“ klickt, **Then** sieht er die Zusammenfassung von n8n.
   - OpenAI wird **nicht** aufgerufen, `ai_summary_poll` zählt nicht.
2. **Given** n8n liefert 2xx mit `category: "unknown"` und dem festen Text, **Then** wird genau dieser Text angezeigt. Es gibt **keinen** Fallback.

### User Story 2 – n8n ausgefallen, Key hinterlegt (P1)

1. **Given** der Webhook liefert 404 oder 5xx oder ist nicht erreichbar, und ein gültiger Key ist hinterlegt, **When** jemand klickt, **Then** erscheinen Einordnung und Text wie bei n8n. Es gibt keinen Hinweis auf den Anbieter.
2. **Given** n8n hängt, **When** 25 s vergehen, **Then** bricht der Server n8n ab und fragt OpenAI. Das Ergebnis kommt spätestens **50 s** nach dem Klick.
3. **Given** `N8N_SUMMARY_URL` ist in Vercel entfernt und neu deployt, **Then** geht jede Anfrage ohne Wartezeit direkt an OpenAI.
4. **Given** OpenAI ordnet als `low_participation` ein, **Then** erscheint der feste Text „Für eine Zusammenfassung ist es noch zu früh …“. Es gibt **keinen** zweiten OpenAI-Aufruf.

### User Story 3 – n8n ausgefallen, kein brauchbarer Key (P1)

1. **Given** n8n ist nicht erreichbar und die Abstimmung hat keinen Key, **Then** erscheint „Die KI-Zusammenfassung ist gerade nicht verfügbar. Bitte versuche es später noch einmal.“
2. **Given** der Key hat den Status `invalid`, `no_quota` oder `model_missing`, **Then** wird OpenAI **nicht** aufgerufen und es wird **nicht** gezählt.
   - Teilnehmer sehen „gerade nicht verfügbar“.
   - Der Organisator sieht beim eigenen Klick den passenden Hinweis (`AI_KEY_INVALID`, `AI_KEY_NO_QUOTA` oder `AI_KEY_MODEL_MISSING`).
3. **Given** der Klickende ist gesperrt (009), **Then** gibt es keinen OpenAI-Fallback. Er sieht „gerade nicht verfügbar“, es wird nicht gezählt.

### User Story 4 – Organisator verwaltet seinen Key (P1)

1. **Given** der Organisator ist im Organisator-Bereich, **When** er einen gültigen Key einfügt, das Einverständnis ankreuzt und „Speichern und prüfen“ klickt, **Then**:
   - Er sieht „Gespeichert und geprüft – der Schlüssel funktioniert.“
   - Das Feld ist leer.
   - Angezeigt wird „Hinterlegt: sk-…AbCd · funktioniert · geprüft am 05.10.2026“.
2. **Given** OpenAI lehnt den Key mit 401 ab, **Then** wird er **nicht** gespeichert. Ein schon hinterlegter Key bleibt unverändert. Die Meldung lautet „OpenAI hat diesen Schlüssel abgelehnt. Bitte prüfe ihn.“
3. **Given** OpenAI ist bei der Prüfung nicht erreichbar oder meldet 403, 429 oder 5xx, **Then** wird der Key mit dem Status `unchecked` gespeichert, mit Hinweis (`SAVED_UNCHECKED`).
4. **Given** das konfigurierte Modell fehlt in der Modell-Liste des Kontos, **Then** wird der Key mit dem Status `model_missing` gespeichert, mit Hinweis (`SAVED_MODEL_MISSING`).
5. **Given** ein Key ist hinterlegt, **When** der Organisator „Testen“ klickt, **Then** wird der gespeicherte Key erneut geprüft. Der Status wird nach der Test-Tabelle gesetzt (Abschnitt „Server Actions“). Damit lässt sich `invalid`, `no_quota` oder `model_missing` wieder auf `valid` zurücksetzen.
6. **Given** ein Key ist hinterlegt, **When** der Organisator „Ersetzen“ wählt und einen neuen Key speichert, **Then** ist der alte überschrieben.
7. **Given** ein Key ist hinterlegt, **When** der Organisator „Entfernen“ wählt und bestätigt, **Then** ist die Zeile gelöscht. Die Meldung lautet „Schlüssel entfernt. Widerrufe ihn am besten auch in deinem OpenAI-Konto.“
8. **Given** jemand ohne Admin-Cookie, **Then** sieht er den Bereich nicht. Ein direkter Aufruf der Action wird abgelehnt (`FORBIDDEN`).
9. **Given** ein Key wurde gespeichert, **Then** steht er in keiner HTML-Antwort, keiner RSC-Nutzlast, keiner Antwort einer Server Action und keinem Log.

### User Story 5 – Kostenschutz (P1)

1. **Given** über den Key gab es in den letzten 24 h schon 20 OpenAI-Durchläufe, darunter auch fehlgeschlagene, **When** n8n ausgefallen ist und jemand klickt, **Then** wird OpenAI nicht aufgerufen. Die Meldung lautet „Für diese Abstimmung ist die Zahl der KI-Zusammenfassungen für heute erreicht. Bitte versuche es in einigen Stunden noch einmal.“
2. **Given** eine IP hat in 10 Minuten schon 3-mal geklickt, **Then** greift `RATE_LIMITED`, bevor n8n oder OpenAI gefragt werden. Das gilt nach Migration 0017 wirklich, siehe „Vorbedingung“.
3. **Given** jemand prüft Keys in Serie, **Then** greift nach 5 Prüfungen je IP und Stunde bzw. je Abstimmung und Tag `RATE_LIMITED`, ohne OpenAI-Aufruf.

### User Story 6 – Key-Probleme beim Einsatz (P2)

1. **Given** OpenAI antwortet beim Fallback mit 401, **Then** bekommt der Key den Status `invalid`.
   - Teilnehmer sehen „gerade nicht verfügbar“.
   - Der Organisator sieht „Dein OpenAI-Schlüssel wurde abgelehnt – bitte ersetze ihn im Organisator-Bereich.“
2. **Given** OpenAI meldet 429 mit Abrechnungs-Code, **Then** wird der Status `no_quota`. Der Organisator sieht „Dein OpenAI-Guthaben oder Ausgabenlimit ist erschöpft. Lade es auf und klicke danach im Organisator-Bereich auf „Testen“.“
3. **Given** OpenAI meldet 404 `model_not_found`, **Then** wird der Status `model_missing` und ein Konfigurationsfehler geloggt.

### Tests (Jest, `tests/unit/`, zuerst rot)

- **`ai-summary-prompts.test.ts`**
  - Liest `n8n-workflow.json`, nimmt die Knoten nach Namen, entfernt das führende `=` und ersetzt den Ausdruck `{{ $('Abstimmung als Text').item.json.pollText }}` durch einen Platzhalter.
  - Vergleicht danach **exakt** mit `CLASSIFY_PROMPT('<P>')` bzw. `SUMMARY_PROMPTS[k]('<P>')`.
  - Führt den `jsCode` des Knotens „Abstimmung als Text“ mit `new Function('$input', jsCode)` und denselben Eingaben aus und vergleicht exakt mit `buildPollText`. Dabei auch Grenzfälle: 61 Optionen, 21 Argumente, Texte über dem Limit.
  - Prüft die festen Texte und `limitForOpenAi` (Kürzung über 40 000 Zeichen, Hinweiszeile).
- **`ai-key-crypto.test.ts`**
  - Roundtrip und zufälliger IV; das Chiffrat enthält keinen Klartext.
  - Manipulation, andere `poll_id` (AAD) oder falscher Master-Key ergeben `null`.
  - Rotation mit zwei Versionen; unbekannte Version ergibt `null`.
  - Fehlerfälle von `parseMasterKeys`, `maskApiKey`.
  - `checkOpenAiKeyFormat` liefert `'ok' | 'format' | 'admin'` (zuerst `sk-admin-`, dann Regex, auch Leerzeichen innen).
  - `console.error` wird nie mit dem Key aufgerufen.
- **`openai-summary.test.ts`**
  - Request-Body: **genau** die Felder `model, store, reasoning, temperature, max_output_tokens, input, text` (ohne `text` bei der Zusammenfassung); kein `user`/`safety_identifier`/`metadata`/`prompt_cache_key`; enthält weder clientId noch IP.
  - fetch-Optionen: `redirect: "error"`, `cache: "no-store"`, feste Basis-URL.
  - `extractOutputText` mit `reasoning`- und `message`-Items, `refusal` und `incomplete`.
  - Fehlerzuordnung: 400, 401, 403 (Region vs. andere), 404 `model_not_found`, 429 Abrechnung vs. Rate, 5xx, Netzwerk, Body-Parse-Fehler.
  - `runOpenAiSummary` mit gemocktem `fetch`: low_participation macht genau 1 Aufruf; Einordnung unbrauchbar ergibt den unknown-Text.
- **`ai-summary-pipeline.test.ts`**: die Ablauf-Logik als reine Funktion `runAiSummaryPipeline(input, deps)`. Fälle:
  - n8n ok: OpenAI 0×, Zählung 0×.
  - n8n unknown: Text, kein Fallback.
  - Timeout/Netzwerk/HTTP/unbrauchbar + Key valid: Zählung 1× **vor** OpenAI.
  - Kein Key / invalid / no_quota / model_missing / gesperrt / Master-Key fehlt / Entschlüsselung scheitert: OpenAI 0×, Zählung 0×, richtiger Code je Rolle.
  - `limited`: POLL_LIMIT. `error`: UNAVAILABLE.
  - Deadline: Restzeit zu klein, kein Start.
  - Status-Update mit dem geladenen IV.
  - Genau eine Logzeile `[ai-summary] result` ohne Key.
- **`ai-key-flow.test.ts`**
  - `saveAiKeyFlow` / `testAiKeyFlow` mit eingespritzten Abhängigkeiten nach den Tabellen „Speichern“ und „Testen“.
  - Ohne Einverständnis wird nicht gespeichert (`CONSENT_MISSING`). Die Antwort enthält nie den Key.
  - `formatAiKeyStatusLine` (Text, Datum `de-DE`/Europe/Berlin, „geprüft am“ vs. „gespeichert am“, nicht nutzbare `key_version`).
- **`rate-limit.test.ts`** (erweitert)
  - `RATE_LIMITS.ai_summary_poll = {limit: 20, windowSeconds: 86400}` und `ai_key_check`.
  - `pollSubject(pollId, key)` ist 64 Hex lang, unterscheidet sich von `clientSubject` gleicher Eingabe und hängt nicht von der IP ab.
  - Fehlt `APP_DB_KEY`, liefert `consumeStrictRateLimit` `error`.
  - Override nur außerhalb von Production und höchstens 20.
- **`ai-summary.test.ts`** (erweitert): Teilnehmer-Meldungen und Kennzeichnung enthalten weder „n8n“ noch „Claude“ noch „OpenAI“.
- **`action-exports.test.ts`**: `Object.keys` von `ai-key-actions.ts` und `ai-summary-actions.ts` entspricht genau der erlaubten Liste.
- **`legal.test.ts`** (erweitert): Der KI-Hinweis für den Namensdialog nennt „KI“ und „OpenAI“.

## Requirements *(mandatory)*

### Fallback

- **FR-001**: Die App MUSS jede Zusammenfassung zuerst über n8n anfordern, solange `N8N_SUMMARY_URL` und `N8N_SUMMARY_SECRET` gesetzt sind.
- **FR-002**: Die App MUSS auf OpenAI umschalten, wenn n8n nicht verfügbar ist (Standard 2) **und** alle Fallback-Voraussetzungen erfüllt sind (Ablauf, Schritt 6).
- **FR-003**: Liefert n8n 2xx mit nicht leerem `summary`, DARF KEIN Fallback stattfinden. Das gilt auch bei `category: "unknown"`.
- **FR-004**: Der OpenAI-Pfad MUSS dieselbe Form `AiSummary = {category, summary}` liefern und die Antwort durch `parseSummaryResponse` schicken.
- **FR-005**: Prompts, Textaufbereitung und feste Texte MÜSSEN wortgleich mit dem n8n-Workflow sein und DÜRFEN NUR in `lib/ai-summary-prompts.ts` stehen. Einzige Ausnahme ist Standard 12.
- **FR-006**: Bei `low_participation` DARF der OpenAI-Pfad KEINEN zweiten Aufruf machen.
- **FR-007**: Ohne brauchbaren Key DARF KEIN anderer Key verwendet werden, die Meldung ist `UNAVAILABLE`.
- **FR-008**: Die Seite DARF NICHT zeigen, welcher Anbieter geantwortet hat.
- **FR-009**: Die Action MUSS spätestens **50 s** nach Beginn antworten. Es gibt eine globale Deadline (Abschnitt „Zeitbudget“), und die Seite setzt `maxDuration = 60`.
- **FR-010**: Es DARF KEINE automatischen Wiederholungen geben, weder bei n8n noch bei OpenAI.
- **FR-011**: Gesperrte Teilnehmer DÜRFEN KEINEN OpenAI-Fallback auslösen.
- **FR-012**: Die Komponente `AiSummaryButton` MUSS einen Fehler der Action abfangen (try/catch um den await) und dann `UNAVAILABLE` zeigen. Die Seite DARF NICHT abstürzen.

### Key-Verwaltung

- **FR-013**: Nur der Organisator (`requireOrganizer`) KANN je Abstimmung **einen** OpenAI-Key speichern, prüfen, ersetzen und entfernen.
- **FR-014**: Der Key MUSS vor dem Speichern mit AES-256-GCM verschlüsselt werden. Im Klartext DARF er NICHT stehen: nicht in der Datenbank, nicht in Logs, Fehlermeldungen, URLs oder Antworten an den Browser.
- **FR-015**: Der Organisator-Bereich DARF NUR zeigen: Hinweis (letzte 4 Zeichen), Status, Zeitpunkte.
- **FR-016**: Beim Speichern MUSS der Key auf sein Format und bei OpenAI (`GET /v1/models`) geprüft werden. Bei 401 DARF er NICHT gespeichert werden.
- **FR-017**: Speichern MUSS das angekreuzte Einverständnis verlangen. Ohne das gibt es den Fehler `CONSENT_MISSING`, und der Server prüft das.
- **FR-018**: Fehlt `AI_KEY_ENCRYPTION_KEYS` oder ist die Variable ungültig, MUSS Speichern abgelehnt und der Fallback übersprungen werden (fail-closed).
- **FR-019**: Der Key MUSS mit der Abstimmung gelöscht werden: per FK `on delete cascade`, also auch durch die 6-Monats-Löschung aus 0006.
- **FR-020**: Admin-Keys (`sk-admin-…`) MÜSSEN abgelehnt werden.
- **FR-021**: Im Erstell-Formular DARF es KEIN Key-Feld geben.
- **FR-022**: `ai-key-actions.ts` DARF NUR `setAiKeyAction` exportieren, `ai-summary-actions.ts` NUR `requestAiSummaryAction` (plus Typen). Keine exportierte Action nimmt eine `pollId` oder einen Klartext-Key als Parameter an (außer dem Formularfeld beim Speichern). Entschlüsseln, Laden des Records und OpenAI-Aufrufe stehen nur in `lib/`, ohne `"use server"`.
- **FR-023**: `lib/ai-key-store.ts` und `lib/openai-summary.ts` MÜSSEN `import "server-only"` haben (neue Abhängigkeit). Das reine Modul `lib/ai-key-crypto.ts` bekommt es **nicht**, damit Jest es testen kann.
- **FR-024**: Key-Record, Status und entschlüsselter Key DÜRFEN NICHT in `unstable_cache`, `"use cache"` oder Modulvariablen liegen. Erlaubt ist höchstens React `cache()` je Anfrage für den Status, nie für den entschlüsselten Key.

### Kosten und Bremsen

- **FR-025**: `ai_summary` (3 je IP in 10 min) MUSS je Klick genau einmal zählen, egal welcher Anbieter antwortet.
- **FR-026**: `ai_summary_poll` (20 je Abstimmung in 24 h, gleitend) MUSS je OpenAI-Durchlauf genau einmal zählen, direkt vor dem ersten OpenAI-Aufruf. Fehlgeschlagene Durchläufe zählen mit, n8n-Anfragen nicht.
- **FR-027**: `ai_key_check` MUSS vor jedem `GET /v1/models` zählen: höchstens 5 je IP und Stunde **und** 5 je Abstimmung und Tag.
- **FR-028**: Kann `ai_summary_poll` oder `ai_key_check` nicht gezählt werden, DARF OpenAI NICHT aufgerufen werden (fail-closed). Das gilt auch, wenn `APP_DB_KEY` fehlt.
- **FR-029**: `max_output_tokens` MUSS begrenzt sein: Einordnung 300, Zusammenfassung 1200. Der Eingabetext MUSS ≤ 40 000 Zeichen sein.
- **FR-030**: Der Request-Body an OpenAI DARF NUR die Felder aus dem Abschnitt „OpenAI-Aufruf“ enthalten. Kennungen, IP-Daten und Client-Header DÜRFEN NICHT gesendet werden.

### Rückmeldungen und Diagnose

- **FR-031**: Teilnehmer sehen bei allen Fehlern des OpenAI-Pfads `UNAVAILABLE`. Ausnahme ist `POLL_LIMIT`.
- **FR-032**: Klickt der Organisator selbst (`poll.viewer.isOrganizer`), MUSS er bei Key-Problemen den passenden Hinweis sehen (`AI_KEY_INVALID`, `AI_KEY_NO_QUOTA`, `AI_KEY_MODEL_MISSING`).
- **FR-033**: Teilnehmer-Meldungen und die Kennzeichnung DÜRFEN weder „n8n“ noch „Claude“ noch „OpenAI“ enthalten.
- **FR-034**: Jede Anfrage MUSS genau eine Logzeile schreiben, nach den Logging-Regeln:
  ```
  [ai-summary] result {n8n:{kind, status?, ms}, fallback:{attempted, skipReason?}, openai?:{step, status?, code?, type?, ms, requestId?}, provider, outcome, totalMs}
  ```
- **FR-035**: Dauerhafte Konfigurationsfehler MÜSSEN zusätzlich mit `console.error('[ai-summary] KONFIGURATIONSFEHLER', …)` geloggt werden:
  - n8n 401, 403 oder 404
  - OpenAI 400 oder 404 `model_not_found`
  - OpenAI 403 `unsupported_country_region_territory`
  - Zählfehler mit Postgres-Code 22023 oder 23514 (Bucket unbekannt, Migration fehlt)

## Vorbedingung: Migration 0017 (aus 013) korrigieren und anwenden

Ohne 0017 greift schon die IP-Bremse von 013 nicht. 0017 war unvollständig: Neben der Funktion `consume_rate_limit` erlaubt auch die Prüfregel `rate_limit_hits_bucket_valid` der Tabelle `private.rate_limit_hits` nur `poll_create` und `write` (0008, Zeile 55).

**Erledigt am 2026-10-05:** Die Datei 0017 ersetzt jetzt auch diese Prüfregel. Sie muss **vor** 014 angewendet werden. Prüfen kann man das so:
- `select pg_get_constraintdef(oid) from pg_constraint where conname = 'rate_limit_hits_bucket_valid'` enthält `ai_summary`.
- Der 4. Klick in 10 Minuten ergibt `RATE_LIMITED`.

## Ablauf / Entscheidungslogik

Die Logik steht als **reine Funktion** `runAiSummaryPipeline(input, deps)` in `lib/ai-summary-fallback.ts`. Die Action verdrahtet nur:

```
deps = { now, callN8n, loadPollId, isBlocked, loadKey, parseMasterKeys, decrypt,
         consumePollLimit, runOpenAi, setKeyStatus, log }
```

### Reihenfolge in `requestAiSummaryAction(pollToken)`

1. Beim Start `deadline = now() + 50_000`.
2. `getParticipantIdentity` und dann `getPoll`. Bei einem Fehler: `NOT_FOUND`.
3. `consumeRateLimit('ai_summary')` (IP, 3/600 s, fail-open wie bisher). Bei `false`: `RATE_LIMITED`.
4. `buildSummaryRequest(...)` aus den schon gefilterten `PollData`.
5. **n8n-Versuch**, wenn die Variablen gesetzt sind: POST wie in 013 mit `signal: AbortSignal.timeout(min(25_000, deadline - now()))`. Das Ergebnis heißt `N8nOutcome`:
   - `ok`: 2xx, und `parseSummaryResponse` liefert Text. Das gilt **auch bei `unknown`**. → Ergebnis zurückgeben.
   - `missing_env`: kein Netzaufruf.
   - `network`: `fetch` wirft (DNS, Verbindung, TLS). Geloggt wird nur `error.name`.
   - `timeout`: `TimeoutError`/`AbortError`, **auch beim Lesen des Bodys**.
   - `http`: jeder Status außer 2xx. Bei 401, 403 oder 404 zusätzlich KONFIGURATIONSFEHLER.
   - `unusable`: Body kein JSON, `summary` fehlt oder ist leer.
   - Die Qualität eines 2xx-Textes wird **nicht** bewertet (nicht im Umfang).
6. **Fallback-Voraussetzungen** in dieser Reihenfolge. Jede Ablehnung ergibt `UNAVAILABLE` bzw. den Organisator-Code, es wird nicht gezählt, und `skipReason` wird geloggt:
   1. `poll.viewer.blocked` ergibt `blocked`.
   2. `poll.id` per `select id from polls where token = …` holen (nur hier, nicht über `PollData`). Danach die Zeile aus `poll_ai_keys` laden. Gibt es keine, ergibt das `no_key`.
   3. Status `invalid`, `no_quota` oder `model_missing` ergibt den gleichnamigen `skipReason`. Klickt der Organisator, bekommt er den passenden `AI_KEY_*`-Code.
   4. `parseMasterKeys(env)` ist `null`: `master_missing`, einmal loggen.
   5. `decrypt(...)` ist `null`, oder das Ergebnis besteht `checkOpenAiKeyFormat` nicht: `decrypt_failed`, mit Log `{pollId, keyVersion}`.
   6. Restzeit < 15 s: `deadline`.
7. `consumePollLimit(poll.id)` ist fail-closed: `limited` ergibt `POLL_LIMIT`, `error` ergibt `UNAVAILABLE`.
8. **OpenAI-Durchlauf** (`runOpenAi`):
   1. **Einordnung** mit Timeout `min(10_000, Restzeit)`. Ergebnis-Tabelle siehe „Antwort auswerten“.
   2. Bei `low_participation` den festen Text zurückgeben, ohne zweiten Aufruf.
   3. Restzeit < 8 s: abbrechen, `UNAVAILABLE`.
   4. Sonst die **Zusammenfassung** mit dem Prompt der Kategorie, Timeout `min(20_000, Restzeit)`. Danach `parseSummaryResponse`.
9. Status-Update des Keys und die Logzeile laufen über `after()` aus `next/server`. Sie zählen nicht zur Antwortzeit. Das Update trifft nur `where poll_id = … and iv = <geladener IV>` und ändert `updated_at` **nicht**.

### Zeitbudget

| Schritt | höchstens |
|---|---|
| Datenbank, Kaltstart (begrenzt durch die Deadline) | Rest |
| n8n | 25 s |
| OpenAI-Einordnung | 10 s (nur bei Restzeit ≥ 15 s) |
| OpenAI-Zusammenfassung | 20 s (nur bei Restzeit ≥ 8 s) |
| **Deadline gesamt** | **50 s**, `maxDuration = 60` als Puffer |

- `export const maxDuration = 60;` gehört in `app/poll/[token]/page.tsx`. Server Actions erben die Einstellung der Seite. Ob der Vercel-Tarif das erlaubt, steht unter „Offene Punkte“.
- Neuer Wartehinweis: „Die KI liest alle Vorschläge und Argumente – das dauert meist etwa 10 Sekunden, manchmal bis zu einer Minute.“

### Keine doppelte Belastung

- `ai_summary` zählt einmal je Klick, `ai_summary_poll` einmal je OpenAI-Durchlauf (2 Aufrufe = 1).
- n8n und OpenAI laufen nie parallel. Eine späte n8n-Antwort wird verworfen. Ob n8n intern weiterläuft, betrifft den Kurszugang, nicht den Key des Organisators.
- Es gibt keinen Fallback bei `RATE_LIMITED`, `NOT_FOUND`, gesperrten Teilnehmern oder einem Key-Status ≠ `valid`/`unchecked`.

## Key-Speicherung (Sicherheit)

### Gewähltes Verfahren: AES-256-GCM in der App

Verworfen wurden:
- **Supabase Vault:** Die App müsste Klartext per RPC holen. Wer `APP_DB_KEY` und den Anon-Key hat, läse dann alle Keys.
- **Ableitung aus dem Admin-Key:** Teilnehmer-Klicks haben kein Admin-Cookie und könnten den Key nicht nutzen.
- **Externes KMS:** zu viel Aufwand. Ein Upgrade ist später über `key_version` möglich.

Begründung: Um die Keys zu lesen, müssen **zwei** getrennte Bereiche fallen: Supabase (Chiffrat) **und** Vercel (Master-Key). Ein DB-Dump, ein Backup oder ein geleakter `APP_DB_KEY` liefern allein nur Chiffrat.

### Tabelle (Migration `0018_poll_ai_keys.sql`)

```sql
create table if not exists public.poll_ai_keys (
  poll_id      uuid primary key references public.polls (id) on delete cascade,
  provider     text not null default 'openai' check (provider in ('openai')),
  key_version  smallint not null check (key_version between 1 and 32767),
  iv           text not null check (iv ~ '^[A-Za-z0-9_-]{16}$'),        -- 12 Byte, base64url
  auth_tag     text not null check (auth_tag ~ '^[A-Za-z0-9_-]{22}$'),  -- 16 Byte, base64url
  ciphertext   text not null check (char_length(ciphertext) between 20 and 400),
  key_hint     text not null check (key_hint ~ '^[A-Za-z0-9_-]{4}$'),   -- letzte 4 Zeichen
  check_status text not null default 'unchecked'
               check (check_status in ('valid', 'unchecked', 'invalid', 'no_quota', 'model_missing')),
  checked_at   timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
alter table public.poll_ai_keys enable row level security;
-- je eine Policy select/insert/update/delete mit ((select private.is_app_request())),
-- vorher jeweils "drop policy if exists" (Muster wie 0016 poll_logos).
```

- Die Tabelle ist eigenständig, keine Spalte in `polls`. So lädt kein bestehender `polls`-Select den Key mit.
- AAD = `poll_ai_keys:v1:<poll_id>:openai`. Eine kopierte Zeile lässt sich in einer anderen Abstimmung nicht entschlüsseln.
- `updated_at` ändert sich **nur** beim Speichern oder Ersetzen (upsert). Status-Updates setzen nur `check_status` und `checked_at`.
- Der IV dient als Kennung der Key-Generation, um gleichzeitiges Ersetzen zu erkennen. Ein Update mit dem IV einer alten Generation ändert 0 Zeilen.

### Module

- **`lib/ai-key-crypto.ts`** (rein, `node:crypto`, ohne Next-Import):
  - `parseMasterKeys(env)` liefert `{current, keys: Map<number, Buffer>}` oder `null`.
  - `encryptApiKey(plain, pollId, master)` verwendet bei jedem Aufruf einen neuen 12-Byte-IV.
  - `decryptApiKey(record, pollId, master)` liefert `string` oder `null`. Es wirft nie und gibt nie Inhalt preis.
  - `maskApiKey`, `keyHint`.
  - `checkOpenAiKeyFormat(s)` liefert `'ok' | 'format' | 'admin'`:
    - Zuerst wird auf `sk-admin-` geprüft.
    - Danach `^sk-[A-Za-z0-9_-]{20,250}$` (keine Leerzeichen).
- **`lib/ai-key-store.ts`** (`server-only`, `createClient`):
  - `loadAiKeyRecord(pollId)`
  - `getAiKeyStatus(pollId)`: selektiert nur `AI_KEY_PUBLIC_COLUMNS = key_hint, check_status, checked_at, updated_at, key_version`.
  - `upsertAiKey`, `deleteAiKey`, `setAiKeyStatus(pollId, status, loadedIv)`.
- **`lib/openai-summary.ts`** (`server-only`): `runOpenAiSummary`, `validateKey`, Fehlerzuordnung.
- **`lib/ai-summary-prompts.ts`** (rein): Prompts, `buildPollText`, `limitForOpenAi`.
- **`lib/ai-summary-fallback.ts`** (rein): `runAiSummaryPipeline`.

### Umgebungsvariablen

| Name | Inhalt | Wo |
|---|---|---|
| `AI_KEY_ENCRYPTION_KEYS` | `2:<base64 32 Byte>,1:<base64 32 Byte>`, der erste Eintrag ist der aktuelle. Erzeugen mit `openssl rand -base64 32`. | Vercel **nur Production**, als *sensitive*. **Nicht** in Preview, denn Preview-Code läuft gegen dieselbe Datenbank. Previews haben deshalb keinen Fallback. Lokal ein **eigener** Wert in `.env.local`. |
| `OPENAI_MODEL` | Modell-ID, Standard `gpt-6-luna` | optional, Production |
| `RATE_LIMIT_AI_SUMMARY_POLL_PER_DAY` | Zahl | nur lokal. Gilt nur außerhalb von Production, höchstens 20. |

- Es gibt **kein** `OPENAI_API_KEY` und **keine** Variable für die Basis-URL.
- Lokal und in Production gespeicherte Keys sind gegenseitig nicht lesbar (andere Master-Keys). Die App behandelt das als `decrypt_failed`.

### Der Key erreicht nie den Browser

- Entschlüsselt wird nur direkt vor dem `fetch` (Pipeline bzw. Test-Flow). Der Klartext lebt nur in einer lokalen Variable.
- Die Actions geben nur `{ok, notice?}` oder `{error}` zurück.
- `getPoll` selektiert `poll_ai_keys` nie. Für den Organisator kommt nur `aiKey: {hint, status, checkedAt, updatedAt, usable} | null` dazu. `usable` ist `false`, wenn `key_version` nicht in den Master-Keys steht.
- Eingabefeld:
  - `type="password"`, `name="openai_api_key"` (nicht „password“).
  - `autoComplete="off"`, `spellCheck={false}`.
  - `data-1p-ignore`, `data-lpignore="true"`, `data-form-type="other"`.
  - Nach dem Speichern geleert, nie als `defaultValue` gesetzt.

### Logging-Regeln

- **Nie loggen:** Klartext, Chiffrat, IV, Tag, Master-Key, `formData`, Request-Header, Response-Body von OpenAI (die 401-Meldung enthält Teile des Keys), `error.message` bzw. `error.cause` von fetch.
- **Erlaubt:** `poll.id`, `key_version`, HTTP-Status, `error.name`, OpenAI `error.code`/`error.type`, `x-request-id`, `provider`, `skipReason`, Dauer.
- Fehlt der Master-Key oder ist er ungültig: **einmal** `console.error('AI_KEY_ENCRYPTION_KEYS fehlt oder ungültig')`.

### Rotation und Notfall

1. Rotation: `AI_KEY_ENCRYPTION_KEYS='2:<neu>,1:<alt>'` setzen und neu deployen. Neue und ersetzte Keys bekommen Version 2.
2. **Lazy Re-Encrypt (MUSS):** Ist eine Zeile mit `key_version < current` erfolgreich entschlüsselt, wird sie neu verschlüsselt und gespeichert. Ein geänderter Status wird **im selben Update** geschrieben – je Anfrage gibt es genau einen Schreibvorgang auf die Key-Zeile, sonst überholen sich zwei Updates auf denselben IV (Code-Review).
3. Spätestens nach 6 Monaten gibt es keine v1-Zeile mehr (Löschung der Abstimmungen). Dann `1:` entfernen.
4. **Verdacht auf ein Leck des Master-Keys:**
   - `delete from public.poll_ai_keys`, dann rotieren.
   - Im Organisator-Bereich einmal anzeigen: „Dein Schlüssel wurde aus Sicherheitsgründen entfernt. Bitte widerrufe ihn in deinem OpenAI-Konto.“ Merker dafür: neue Spalte `polls.ai_key_revoked_notice boolean default false`.
   - Wo vorhanden: Mail an `organizer_email`.

### Fehlende Variable

Fail-closed:
- Speichern zeigt `STORAGE_UNAVAILABLE`.
- Der Fallback wird übersprungen, der n8n-Pfad bleibt unverändert.
- Der Klartext wird **niemals** als Notlösung gespeichert.

## OpenAI-Aufruf

### Endpunkt und gemeinsame Parameter

- `POST https://api.openai.com/v1/responses` als Konstante, keine Variable dafür.
- Header: `Authorization: Bearer <key>`, `Content-Type: application/json`.
- fetch-Optionen: `redirect: "error"`, `cache: "no-store"`.
- Erlaubte Body-Felder, und **nur** diese: `model`, `store`, `reasoning`, `temperature`, `max_output_tokens`, `input`, `text`.
  - `model: process.env.OPENAI_MODEL || 'gpt-6-luna'`
  - `store: false`
  - `reasoning: { effort: 'none' }`. Sonst nutzt das Modell `medium`, und das kostet Zeit, Geld und Ausgabe-Tokens.
  - `input`: der Prompt als **eine** Nutzer-Nachricht, wortgleich wie in n8n. Kein zusätzliches `instructions`.

### Einordnung

```json
{
  "model": "<OPENAI_MODEL>",
  "store": false,
  "reasoning": { "effort": "none" },
  "temperature": 0,
  "max_output_tokens": 300,
  "input": "<CLASSIFY_PROMPT(limitForOpenAi(pollText))>",
  "text": { "format": { "type": "json_schema", "name": "poll_category", "strict": true,
    "schema": { "type": "object",
      "properties": {
        "category": { "type": "string", "enum": ["clear_favorite", "close_race", "controversial", "low_participation"] },
        "reason": { "type": "string", "description": "Ein Satz Begruendung auf Deutsch" } },
      "required": ["category", "reason"], "additionalProperties": false } } }
}
```

Das entspricht dem Structured Output Parser aus n8n, plus `additionalProperties: false`, das der Strict-Modus verlangt.

### Zusammenfassung

- `temperature: 0.4`, `max_output_tokens: 1200`, kein `text.format` (Fließtext).
- n8n hatte 700 Tokens. Die höhere Grenze vermeidet `incomplete`. Die Länge regelt der Prompt mit „4 bis 6 Saetze“.

### Prompts (`lib/ai-summary-prompts.ts`, einzige Quelle)

Alle Texte entsprechen `specs/013-ki-zusammenfassung/n8n-workflow.json`, auch ohne Umlaute wie dort. Statt des n8n-Ausdrucks wird `pollText` eingesetzt.

- **`buildPollText(request)`** ist eine Portierung des Code-Nodes „Abstimmung als Text“:
  - Grenzen: 60 Optionen. `clip` auf Titel 200, Option 300, Autor 60, Argument 500 Zeichen. Je Option 20 Contra- und 20 Pro-Argumente.
  - Zeilen in dieser Reihenfolge:
    - `Titel: …`, `Status: beendet|laeuft noch`, `Stimmen gesamt: N`, `Anzahl Vorschlaege: N`, danach eine Leerzeile.
    - `${i+1}. "<text>" – vorgeschlagen von <author> – <votes> Stimmen`
    - `   Contra von <author> (<agrees> Zustimmungen): <text>`
    - `   Pro von <author> (<agrees> Zustimmungen): <text>`
  - Getrennt mit `\n`.
- **`limitForOpenAi(text)`**: ≤ 40 000 Zeichen. Sonst wird an der letzten Zeilengrenze davor abgeschnitten und `\n[… gekürzt: weitere Vorschlaege und Argumente ausgelassen]` angehängt.
- **`GUARD`**, **`STIL`**, **`DATA_BLOCK`**, **`CLASSIFY_PROMPT`**, **`SUMMARY_PROMPTS.{clear_favorite, close_race, controversial}`**: exakt aus dem Export. Der Aufbau unterscheidet sich:
  - Einordnung: Einleitung + GUARD + Kategorien + „Begruende …“ + Datenblock.
  - Zusammenfassungen: Aufgabe + STIL + GUARD + Datenblock.
- **`FIXED_TEXTS.low_participation`**: „Für eine Zusammenfassung ist es noch zu früh: Es gibt erst wenige Stimmen. Sobald mehr abgestimmt haben, lohnt sich ein neuer Versuch.“
- **`FIXED_TEXTS.unknown`**: „Die KI konnte diese Abstimmung gerade nicht einordnen. Bitte versuche es später noch einmal.“

Wird der n8n-Workflow geändert, MÜSSEN Export und Modul zusammen angepasst werden. Sonst schlägt der Test fehl.

### Antwort auswerten (`extractOutputText`)

`output[]` wird nach Typ durchsucht: `type === 'message'`, darin `content[]` mit `type === 'output_text'`, davon `.text`. `reasoning`-Items werden übersprungen.

| Fall | Einordnung | Zusammenfassung | Key-Status |
|---|---|---|---|
| gültig | Kategorie | Text | `valid` |
| `refusal` | unknown-Text (ok) | `UNAVAILABLE` | `valid` |
| ungültiges JSON / Kategorie nicht in der Liste | unknown-Text (ok) | – | `valid` |
| leerer Text | unknown-Text (ok) | `UNAVAILABLE` | `valid` |
| `status: incomplete` | `UNAVAILABLE` | `UNAVAILABLE` | unverändert |
| HTTP 200, aber `response.json()` wirft bzw. kein `output` | wie 5xx | wie 5xx | unverändert |

### Fehlerzuordnung

| OpenAI-Antwort | Key-Status | Teilnehmer | Organisator (eigener Klick) | Zusätzlich |
|---|---|---|---|---|
| Netzwerk / Timeout | unverändert | `UNAVAILABLE` | `UNAVAILABLE` | `error.name` |
| 400 | unverändert | `UNAVAILABLE` | `UNAVAILABLE` | KONFIGURATIONSFEHLER (`code`) |
| 401 | `invalid` | `UNAVAILABLE` | `AI_KEY_INVALID` | – |
| 403 `unsupported_country_region_territory` | unverändert | `UNAVAILABLE` | `UNAVAILABLE` | KONFIGURATIONSFEHLER |
| 403 sonst (Rechte des Projekt-Keys) | `invalid` | `UNAVAILABLE` | `AI_KEY_INVALID` | – |
| 404 `model_not_found` | `model_missing` | `UNAVAILABLE` | `AI_KEY_MODEL_MISSING` | KONFIGURATIONSFEHLER (Modell-ID) |
| 429 mit `type = insufficient_quota` oder `code` in `credit_balance_exhausted`, `organization_spend_limit_exceeded`, `project_spend_limit_exceeded`, `organization_usage_limit_exceeded` | `no_quota` | `UNAVAILABLE` | `AI_KEY_NO_QUOTA` | – |
| 429 sonst (Rate-Limit) | unverändert | `UNAVAILABLE` | `UNAVAILABLE` | `Retry-After` |
| 5xx | unverändert | `UNAVAILABLE` | `UNAVAILABLE` | Status |

Die Rolle kommt aus `poll.viewer.isOrganizer` (`getPoll` hat sie gegen den Hash geprüft). Damit wird nur der Fehlercode gewählt, abgelehnt wird niemand.

### Ergebnistyp und Meldungen

```ts
type AiSummaryError = 'NOT_FOUND' | 'RATE_LIMITED' | 'POLL_LIMIT' | 'UNAVAILABLE'
  | 'AI_KEY_INVALID' | 'AI_KEY_NO_QUOTA' | 'AI_KEY_MODEL_MISSING';
```

- `POLL_LIMIT` (= `RATE_LIMIT_MESSAGES.ai_summary_poll`): „Für diese Abstimmung ist die Zahl der KI-Zusammenfassungen für heute erreicht. Bitte versuche es in einigen Stunden noch einmal.“
- `AI_KEY_INVALID`: „Dein OpenAI-Schlüssel wurde abgelehnt – bitte ersetze ihn im Organisator-Bereich.“
- `AI_KEY_NO_QUOTA`: „Dein OpenAI-Guthaben oder Ausgabenlimit ist erschöpft. Lade es auf und klicke danach im Organisator-Bereich auf „Testen“.“
- `AI_KEY_MODEL_MISSING`: „Das benötigte KI-Modell ist für dein OpenAI-Konto nicht freigeschaltet.“
- Kennzeichnung: „Von einer KI erstellt – kann Fehler enthalten. Nur für dich sichtbar.“

## Organisator-Bereich

### Platzierung und Zugänglichkeit

- Neue Komponente `components/ai-key-form.tsx` (`'use client'`, `useActionState`, wie `PollMailForm`), in `OrganizerBox` direkt nach `PollMailForm`.
- Neue Prop: `aiKey: {hint, status, checkedAt, updatedAt, usable} | null`.
- Feld:
  - Sichtbares `<label htmlFor="ai-key-input">OpenAI-Schlüssel</label>`.
  - `aria-describedby` auf Hinweis- und Fehlertext, `aria-invalid` bei Fehler.
- „Ersetzen“ ist ein Button mit `aria-expanded`/`aria-controls`. Nach dem Einblenden springt der Fokus ins Feld.
- Während einer Prüfung:
  - Alle Buttons sind `disabled`.
  - `role="status"` zeigt „Prüfe den Schlüssel bei OpenAI …“.
- Erfolg mit `role="status"`, Fehler mit `role="alert"`.
- „Entfernen“ fragt nach: „Schlüssel wirklich entfernen?“
- Den Status gibt es immer auch als Text, nie nur über Farbe.
- Buttons haben `min-h-10` und `whitespace-normal`, damit sie bei großer Schrift umbrechen (siehe 013).

### Texte

- **Überschrift:** „KI-Zusammenfassung: eigener OpenAI-Schlüssel (optional)“
- **Erklärung:** „Die KI-Zusammenfassung läuft normalerweise über unseren eigenen KI-Dienst. Ist er nicht erreichbar, nutzt die App stattdessen deinen OpenAI-Schlüssel. Die Kosten gehen dann auf dein OpenAI-Konto – auch wenn Teilnehmer auf „Zusammenfassen lassen“ klicken. Pro Abstimmung sind es höchstens 20 Zusammenfassungen in 24 Stunden.“
- **Datenschutz-Hinweis:** „Wird dein Schlüssel genutzt, gehen Titel, Vorschläge, Stimmenzahlen und Argumente mit den Anzeigenamen der Teilnehmer über dein OpenAI-Konto an OpenAI (USA). Speichere den Schlüssel nur, wenn das für deine Gruppe in Ordnung ist.“ Dazu `<PrivacyLink />`, öffnet sich in einem neuen Tab.
- **Tipp:** „Lege bei OpenAI am besten einen eigenen Projekt-Schlüssel mit Ausgabenlimit an, schalte die Weitergabe von Daten an OpenAI (Data sharing) aus und widerrufe den Schlüssel, wenn die Abstimmung vorbei ist. Der Schlüssel wird verschlüsselt gespeichert und kann auch von dir nicht wieder angezeigt werden.“
- **Einverständnis** (Checkbox, Pflicht beim Speichern): „Ich habe den Hinweis gelesen und bin für die Nutzung meines OpenAI-Kontos verantwortlich.“
- Preise erscheinen **nicht** in der Oberfläche, nur in der README.

### Statuszeile (`formatAiKeyStatusLine`)

- Aufbau: „Hinterlegt: sk-…AbCd · <Status> · <Zeit>“.
- Zeit:
  - Bei `valid`, `invalid`, `no_quota` und `model_missing`: „geprüft am <checkedAt>“.
  - Bei `unchecked`: „gespeichert am <updatedAt>“.
  - Datum jeweils `de-DE`, Europe/Berlin.
- Status-Texte:
  - `valid`: „funktioniert“
  - `unchecked`: „noch nicht geprüft“
  - `invalid`: „von OpenAI abgelehnt – bitte ersetzen“
  - `no_quota`: „Guthaben oder Ausgabenlimit bei OpenAI erschöpft – nach dem Aufladen „Testen“ klicken“
  - `model_missing`: „benötigtes Modell im Konto nicht verfügbar“
- `usable = false`: „Schlüssel kann gerade nicht genutzt werden – bitte neu eingeben“ statt des Status.

### Server Actions (`app/poll/[token]/ai-key-actions.ts`)

`setAiKeyAction(pollToken, _prev, formData)` mit `mode = 'save' | 'test' | 'remove'`. Die Logik steht als reine Flows in `lib/ai-key-flow.ts`.

1. `requireOrganizer(pollToken, 'setAiKey')`.
2. `consumeRateLimit('write')`.
3. **save**:
   1. Einverständnis prüfen, sonst `CONSENT_MISSING`.
   2. `trim`, dann `checkOpenAiKeyFormat`. Ergibt das `format`, dann `KEY_FORMAT`, ergibt es `admin`, dann `KEY_ADMIN`.
   3. Master-Key vorhanden, sonst `STORAGE_UNAVAILABLE`.
   4. `ai_key_check` zählen (IP und Abstimmung, fail-closed).
   5. `GET /v1/models` mit Timeout 10 s, `redirect: "error"`.
   6. Ergebnis nach dieser Tabelle:

| Prüfung | save | test |
|---|---|---|
| 200, Modell in `data[].id` | speichern `valid`, `SAVED_VALID` | Status `valid`, `TEST_VALID` |
| 200, Modell fehlt | speichern `model_missing`, `SAVED_MODEL_MISSING` | Status `model_missing`, `TEST_MODEL_MISSING` |
| 401 | **nicht** speichern, alter Key bleibt, `KEY_REJECTED` | Status `invalid`, `KEY_REJECTED` |
| 403 / 429 / 5xx / Netzwerk | speichern `unchecked`, `SAVED_UNCHECKED` | Status unverändert, `TEST_UNCHECKED` |
| Entschlüsselung scheitert | – | `STORAGE_UNAVAILABLE` |

4. **test**: `ai_key_check` zählen, Key laden und entschlüsseln, prüfen wie in der Tabelle. Das Status-Update nutzt den geladenen IV.
5. **remove**: `delete from poll_ai_keys where poll_id = poll.id`.
6. `revalidatePath(`/poll/${pollToken}`)`.
   - Rückgabe bei Erfolg **nur** `{ok: true, notice}` mit `notice` ∈ `SAVED_VALID | SAVED_UNCHECKED | SAVED_MODEL_MISSING | TEST_VALID | TEST_UNCHECKED | TEST_MODEL_MISSING | REMOVED`.
   - Bei Fehlern `{error}` mit `error` ∈ `CONSENT_MISSING | KEY_FORMAT | KEY_ADMIN | KEY_REJECTED | NO_KEY | CHECK_LIMITED | OrganizerDenial | RATE_LIMITED | STORAGE_UNAVAILABLE | UNKNOWN`. `CHECK_LIMITED` = Prüf-Bremse erreicht, `NO_KEY` = „Testen“ ohne hinterlegten Key.

### Meldungen

- `SAVED_VALID`: „Gespeichert und geprüft – der Schlüssel funktioniert.“
- `SAVED_UNCHECKED`: „Gespeichert. OpenAI konnte den Schlüssel gerade nicht prüfen. Teste ihn später mit „Testen“ – genutzt wird er nur, wenn unser KI-Dienst ausfällt.“
- `SAVED_MODEL_MISSING` / `TEST_MODEL_MISSING`: „Gespeichert. Hinweis: Das benötigte KI-Modell ist für dieses OpenAI-Konto nicht freigeschaltet.“
- `TEST_VALID`: „Der Schlüssel funktioniert.“ Zusatzzeile: „Ob dein Guthaben reicht, kann dieser Test nicht prüfen. Das zeigt sich erst, wenn der Schlüssel bei einem Ausfall genutzt wird.“
- `TEST_UNCHECKED`: „OpenAI ist gerade nicht erreichbar. Bitte teste später noch einmal.“
- `REMOVED`: „Schlüssel entfernt. Widerrufe ihn am besten auch in deinem OpenAI-Konto.“
- `CONSENT_MISSING`: „Bitte bestätige zuerst den Hinweis zur Nutzung deines OpenAI-Kontos.“
- `KEY_FORMAT`: „Das sieht nicht wie ein OpenAI-Schlüssel aus. Er beginnt mit ‚sk-‘ und enthält keine Leerzeichen. Kopiere ihn am besten noch einmal aus deinem OpenAI-Konto.“
- `KEY_ADMIN`: „Bitte keinen Admin-Schlüssel verwenden, sondern einen normalen Projekt-Schlüssel.“
- `KEY_REJECTED`: „OpenAI hat diesen Schlüssel abgelehnt. Bitte prüfe ihn.“
- `FORBIDDEN`: „Nur der Organisator kann den Schlüssel ändern.“
- `NOT_FOUND`: `POLL_NOT_FOUND_MESSAGE`
- `RATE_LIMITED`: `RATE_LIMIT_MESSAGES.write` bzw. `ai_key_check`: „Zu viele Prüfungen in kurzer Zeit. Bitte versuche es später noch einmal.“
- `STORAGE_UNAVAILABLE`: „Der Schlüssel kann gerade nicht gespeichert werden. Bitte versuche es später noch einmal.“
- `UNKNOWN`: „Speichern fehlgeschlagen. Bitte versuche es erneut.“

### Was Teilnehmer sehen

Für Teilnehmer gibt es nichts Neues: keinen Key, keinen Anbieter, keine Kosten. Neu sind nur die allgemeine Kennzeichnung, der Wartehinweis und gegebenenfalls die Meldung `POLL_LIMIT`.

## Kostenschutz

- **Bucket `ai_summary_poll`:** `{limit: 20, windowSeconds: 86400}`.
  - Override mit `RATE_LIMIT_AI_SUMMARY_POLL_PER_DAY`, aber nur außerhalb von Production und höchstens 20.
  - Subject: `pollSubject(pollId, APP_DB_KEY) = HMAC-SHA256('poll:' + pollId)` als 64 Hex. Es enthält **nie** IP- oder clientId-Daten.
- **Key-Prüfungen:** Bucket `ai_key_check_ip` mit 5 je IP in 3600 s (IP-Subject, fällt unter die 1-Stunden-Löschung, 005/FR-012) **und** Bucket `ai_key_check` mit 5 je Abstimmung in 86 400 s (`pollSubject`). *Geändert nach Code-Review: Ein gemeinsamer Bucket hätte IP-Fingerabdrücke 24 h gespeichert.*
- **Gleitendes 24-Stunden-Fenster statt Kalendertag.** Gründe:
  - `consume_rate_limit` kann das schon (Fenster bis 86 400 s).
  - Es braucht keine Zeitzonen- oder Sommerzeit-Logik.
  - Um Mitternacht kann man das Limit nicht verdoppeln.
- **Gezählt wird** direkt vor dem ersten OpenAI-Aufruf, einmal je Durchlauf. Fehlgeschlagene Durchläufe zählen mit, denn Kosten können auch dann entstehen. Ein OpenAI-Ausfall kann so das Tageskontingent verbrauchen. Das ist bewusst so.
- **Nicht gezählt wird**, wenn n8n antwortet, der Klickende gesperrt ist, kein Key da ist, der Status `invalid`/`no_quota`/`model_missing` ist, der Master-Key fehlt oder die Entschlüsselung scheitert.
- **fail-closed:** Neue Funktion `consumeStrictRateLimit(bucket, subject)` in `lib/rate-limit.ts` liefert `'allowed' | 'limited' | 'error'`.
  - `error` gilt auch bei fehlendem `APP_DB_KEY`, RPC-Fehler oder einem Ergebnis, das kein boolean ist. Geloggt wird mit Postgres-`code`.
  - `consumeRateLimit` bleibt fail-open (005/FR-009). Es wird auf `Exclude<RateLimitBucket, 'ai_summary_poll' | 'ai_key_check'>` typisiert.
- **Kosten im ungünstigsten Fall:**
  - Je Durchlauf 2 × 40 000 Zeichen (≈ 2 × 10 000 Tokens) Eingabe plus höchstens 1 500 Tokens Ausgabe, also ≈ 21 500 Tokens.
  - × 20 je 24 h ergibt etwa 430 000 Tokens je Abstimmung und Tag. Mit `gpt-6-luna` sind das grob **unter 0,10 €**, im Normalfall weit unter 1 Cent.
  - Die Preise vor der Umsetzung prüfen und in die README schreiben.
- **Migration `0018`** (zusätzlich zur Tabelle):
  1. Die Prüfregel `rate_limit_hits_bucket_valid` und die Whitelist in `consume_rate_limit` um `'ai_summary_poll'`, `'ai_key_check'` und `'ai_key_check_ip'` erweitern (enthält auch die Korrektur der Prüfregel aus 0017).
  2. `private.purge_rate_limit_hits()` so ändern, dass Einträge der 24-h-Buckets erst nach 24 h gelöscht werden:
     ```sql
     where (bucket not in ('ai_summary_poll', 'ai_key_check') and created_at < now() - interval '1 hour')
        or created_at < now() - interval '24 hours'
     ```
  3. Spalte `polls.ai_key_revoked_notice` (Notfallablauf) anlegen.
- **Reihenfolge:** 0017 (korrigiert), dann 0018 anwenden und prüfen, **erst danach** den Code deployen. Sonst endet jeder Fallback mit `UNAVAILABLE` (22023/23514 im Log).

## Datenschutz

Ergänzungen in `app/(standard)/datenschutz/page.tsx`:

- **Abschnitt 5** (gespeicherte Daten), neuer Listenpunkt: „als Organisator, wenn du ihn freiwillig hinterlegst: deinen OpenAI-Schlüssel (verschlüsselt), seine letzten vier Zeichen, seinen Prüfstatus und Zeitpunkte. Wir nutzen ihn nur, um bei einem Ausfall unseres KI-Dienstes Zusammenfassungen für deine Abstimmung zu erstellen. Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung der von dir gewünschten Funktion).“
- **Abschnitt 6** (KI-Zusammenfassung), neuer Absatz: „Ist unser KI-Dienst (n8n) nicht erreichbar und hat der Organisator der Abstimmung einen eigenen OpenAI-Schlüssel hinterlegt, schickt unser Server dieselben Daten (Titel, Vorschläge, Stimmenzahlen, Contra- und Pro-Argumente jeweils mit Anzeigenamen; keine Kennungen, keine IP-Adresse) direkt an OpenAI. Die Anfrage läuft über das OpenAI-Konto des Organisators. Wir weisen OpenAI technisch an, die Anfrage nicht dauerhaft zu speichern. Wie lange OpenAI die Daten zur Missbrauchserkennung aufbewahrt und ob sie für andere Zwecke genutzt werden, richtet sich nach den Bedingungen von OpenAI und den Einstellungen im Konto des Organisators. Welcher der beiden Wege genutzt wurde, zeigt die Seite nicht an. Die Zusammenfassung wird nur dir angezeigt und von uns nicht gespeichert. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO.“
- **Abschnitt 7**, neuer Unterpunkt „Sonstige Empfänger“ (OpenAI **nicht** in der Liste der Auftragsverarbeiter): „Hat der Organisator einer Abstimmung einen eigenen OpenAI-Schlüssel hinterlegt und ist unser KI-Dienst nicht erreichbar, übermitteln wir die in Abschnitt 6 genannten Daten an OpenAI (OpenAI Ireland Ltd., Irland, bzw. OpenAI OpCo, LLC, USA). OpenAI verarbeitet sie dann im Auftrag des Organisators auf Grundlage von dessen Vertrag mit OpenAI, nicht in unserem Auftrag. Die Verarbeitung kann in den USA stattfinden (EU-U.S. Data Privacy Framework bzw. Standardvertragsklauseln von OpenAI).“
- **Abschnitt 3 und 8:** „spätestens nach 2 Stunden“ gilt nur für die IP-Fingerabdrücke. Neu kommt dazu: „Zähler für KI-Zusammenfassungen und Schlüssel-Prüfungen je Abstimmung (ohne IP-Adresse oder Personenbezug) werden nach 24 Stunden gelöscht.“
- **Abschnitt 8**, neuer Punkt zum Key: „Ein hinterlegter OpenAI-Schlüssel wird gelöscht, wenn der Organisator ihn entfernt, spätestens mit der Abstimmung. Sicherungskopien der Datenbank legt unser Datenbank-Tarif nicht an.“ (Supabase Free-Tarif: keine täglichen Backups, geprüft 2026-10-05.)
- **Namensdialog** (`components/display-name-dialog.tsx`), Satz ergänzen. Der Text kommt als Konstante in `lib/legal.ts`: „Für die KI-Zusammenfassung können Vorschläge und Argumente mit deinem Namen an KI-Anbieter (Anthropic über n8n oder OpenAI) geschickt werden.“
- `LEGAL_STAND` auf „Oktober 2026“ setzen.
- Verweis auf 014 in Spec 013 (Standards 6 und 7) und in der README.

## Success Criteria *(mandatory)*

- **SC-001**: Ohne `N8N_SUMMARY_URL` und mit gültigem Key kommt in mindestens 9 von 10 Versuchen innerhalb von 15 s eine Zusammenfassung.
- **SC-002**: Bei einem n8n-Webhook, der 30 s schweigt, kommt die Antwort innerhalb von 50 s, ohne Funktions-Timeout.
- **SC-003**: Bei funktionierendem n8n gibt es keine OpenAI-Aufrufe, weder in den Logs (`provider: n8n`) noch in der OpenAI-Nutzungsübersicht.
- **SC-004**: Eine Suche nach dem Key in HTML, RSC-Nutzlast, Action-Antworten, Vercel-Logs und `select * from poll_ai_keys` ergibt 0 Treffer.
- **SC-005**: Der 21. Durchlauf in 24 h, auch nach 20 fehlgeschlagenen, wird ohne OpenAI-Aufruf mit `POLL_LIMIT` abgelehnt. Die IP-Bremse greift beim 4. Klick in 10 min.
- **SC-006**: `npm test`, `npm run lint`, `npm run build` und GitHub Actions sind grün. Jeder neue Test schlägt ohne das Feature fehl.
- **SC-007**: Der Bereich „KI-Zusammenfassung“ nennt weder „n8n“ noch „Claude“ noch „OpenAI“: Ergebnis, Wartehinweis, Teilnehmer-Meldungen. „OpenAI“ dürfen nur der Organisator-Bereich und die `AI_KEY_*`-Meldungen für den Organisator nennen.

## Edge Cases

- n8n antwortet nach 24 s: Das n8n-Ergebnis zählt. Nach 25 s folgt der Abbruch und dann der Fallback. Eine späte Antwort wird verworfen.
- n8n liefert 2xx mit `unknown`: Der Text wird angezeigt, es gibt keinen Fallback (FR-003).
- n8n liefert 403 (falsches Secret) oder 404 (Workflow deaktiviert): Das wird als KONFIGURATIONSFEHLER geloggt, für Nutzer ist es ein Ausfall, also folgt der Fallback.
- Zwei Teilnehmer klicken gleichzeitig: Die Zählung ist atomar (Advisory-Lock), beide zählen.
- Der Key wird während einer Anfrage entfernt: Die Anfrage nutzt den schon geladenen Key. Das Status-Update trifft 0 Zeilen, ohne Fehler.
- Der Key wird ersetzt, während eine alte Anfrage mit 401 endet: Das Update mit dem alten IV trifft 0 Zeilen, der neue Key bleibt `valid`.
- Die Abstimmung wird gelöscht: Der Key fällt per Cascade weg.
- Alte Abstimmung ohne Organisator (`unrestricted`): `requireOrganizer` ergibt FORBIDDEN. Es gibt keinen Key und keinen Fallback.
- Die Abstimmung ist beendet: Der Key bleibt setzbar, Zusammenfassungen gehen weiter (013).
- Keine Optionen oder keine Stimmen: in der Regel `low_participation`, mit einem einzigen Aufruf.
- `key_version` fehlt in den Master-Keys, z. B. ein lokal gespeicherter Key in Production:
  - Die Pipeline behandelt das als `decrypt_failed`.
  - Im Organisator-Bereich gilt `usable = false` mit Hinweis „neu eingeben“.
- Das Modell lehnt `temperature` ab (400 `unsupported_parameter`): KONFIGURATIONSFEHLER, siehe Offene Punkte.
- Sehr lange Antwort: wird auf 3000 Zeichen gekürzt (`parseSummaryResponse`).
- Sehr große Abstimmung: Die Eingabe wird auf 40 000 Zeichen gekürzt (Standard 12).
- Prompt-Injection: GUARD und `<abstimmung>`-Block bleiben wie in n8n. Die Ausgabe ist reiner Text, kein HTML. Ein `unknown` löst keine Kosten aus (FR-003).
- Missbrauch über das Organisator-Konto: Ein Teilnehmer schreibt Inhalte gegen die OpenAI-Richtlinien.
  - Das Risiko trägt der Organisator.
  - Gemildert wird es durch den Wortfilter (008), Moderation und Sperren (009) und das Tageslimit.
  - Der Hinweis im Organisator-Bereich nennt die Datenübermittlung. Es wird bewusst **kein** `safety_identifier` geschickt (FR-030).
- Eingeschränkter Projekt-Key: `GET /v1/models` liefert 403, er wird als `unchecked` gespeichert. Beim Einsatz ergibt ein 403 `invalid` (außer Region).
- Ein Key mit Leerzeichen oder Zeilenumbruch innen wird mit `KEY_FORMAT` abgelehnt.

## Nicht im Umfang

- Betreiber-Key oder gemeinsamer Key, und ein Key für mehrere Abstimmungen.
- Key-Feld im Erstell-Formular.
- Andere Anbieter und die Wahl des Anbieters.
- Änderungen am n8n-Workflow.
- Anzeige des Anbieters, Speichern von Zusammenfassungen, Streaming.
- **Circuit Breaker.** Als Ersatz:
  - `N8N_SUMMARY_URL` in Vercel entfernen **und neu deployen**.
  - Danach zeigen Abstimmungen ohne Key sofort `UNAVAILABLE`.
  - Rückweg: Variable setzen und neu deployen. Das kommt auch in die README.
- Automatische Wiederholungen.
- Anzeige von Verbrauch oder Kosten, und eine vollständige Guthabenprüfung beim Speichern.
- Bewertung der Qualität eines n8n-Textes.
- EU-Datenresidenz (`eu.api.openai.com`) und externes KMS.

## Offene Punkte (vor der Umsetzung klären)

1. **Modell und Preise:** `gpt-6-luna` als Standard und die Preise stammen aus der Recherche der OpenAI-Doku (Oktober 2026). In der Preistabelle prüfen. Das Modell bleibt über `OPENAI_MODEL` austauschbar. – Modell geklärt 2026-10-13 (T025): `gpt-6-luna` besteht die Key-Prüfung und liefert Einordnung und Zusammenfassung; `OPENAI_MODEL` bleibt beim Standard. Die Preise sind nicht erneut geprüft.
2. ~~**`temperature` bei Reasoning-Modellen**~~ – geklärt 2026-10-13 (T025): Das Modell nimmt mit `reasoning.effort: 'none'` die Werte 0 und 0,4 an. Keine Abweichung von n8n nötig.
3. ~~**Vercel-Laufzeit**~~ – geklärt: 60 s liegen in jedem Vercel-Tarif im erlaubten Bereich.
4. **Rechtliche Prüfung** des fertigen Datenschutztextes vor der Veröffentlichung. Die Rollen: Betreiber ist Verantwortlicher für die Übermittlung, Organisator ist Verantwortlicher gegenüber OpenAI.
5. ~~**Backup-Aufbewahrung**~~ – geklärt: Free-Tarif ohne Backups.
6. ~~**Migrationen 0017 (korrigiert) und 0018**~~ – erledigt: vom Nutzer im Supabase-SQL-Editor eingespielt.

# Feature Specification: KI-Zusammenfassung über n8n

**Feature Branch**: `013-ki-zusammenfassung`

**Created**: 2026-10-02

**Status**: Draft

**Input**: User description: "Auf der Abstimmungsseite soll es einen Button geben. Wenn er geklickt wird, sollen alle Vorschläge mit dem Namen, von wem sie sind, sowie die Contra- und Pro-Argumente an n8n geschickt werden. Dort soll eine KI daraus einen Zusammenfassungstext erstellen, der zurück an die Seite geschickt wird und dort zu lesen ist."

## Mit dem Nutzer abgestimmt

- **Alle Teilnehmer** sehen den Button und dürfen ihn klicken.
- Die Zusammenfassung sieht **nur, wer geklickt hat**; sie wird nicht gespeichert.
- Die **Namen der Verfasser** gehen mit an n8n und die KI.
- Für die Übungsvorgabe (Webhook → KI-Einordnung → Switch → Aktion) ordnet die KI die Abstimmung zuerst ein; der Switch wählt die Art der Zusammenfassung.

## Gesetzte Standards

1. Der Browser ruft n8n nie direkt auf: eine Server Action prüft die Bremse und schickt die Daten mit geheimem Header (`X-Summary-Key`) an den Webhook.
2. Gesendet werden Titel, Status, Stimmen gesamt und je Vorschlag Text, Verfasser, Stimmen, Contra-/Pro-Argumente (Text, Verfasser, Zustimmungen) – schon durch den Wortfilter (008), ohne interne Kennungen.
3. Bremse: höchstens 3 Zusammenfassungen je IP und 10 Minuten.
4. Einordnung: `clear_favorite`, `close_race`, `controversial`, `low_participation`. Bei `low_participation` kein zweiter KI-Aufruf, sondern ein fester Hinweis.
5. Antwort von n8n: `{ "category": "...", "summary": "..." }`. Fehlt sie, ist sie leer oder dauert länger als 45 s: Meldung „gerade nicht verfügbar“, Fehler wird protokolliert.
6. Kennzeichnung: „Von einer KI (Claude) über n8n erstellt – kann Fehler enthalten. Nur für dich sichtbar.“
7. Datenschutzerklärung nennt n8n und Anthropic.

> **Weiterentwicklung geplant:** Automatischer OpenAI-Fallback mit eigenem Key des Organisators, wenn n8n nicht erreichbar ist – siehe [specs/014-ki-openai-fallback](../014-ki-openai-fallback/spec.md). Dort ändern sich n8n-Timeout (25 s), Kennzeichnung (ohne Anbieter) und Datenschutztexte.

## User Scenarios & Testing *(mandatory)*

1. **Given** eine Abstimmung mit Stimmen, **When** ein Teilnehmer „Zusammenfassen lassen“ klickt, **Then** sieht er „KI schreibt…“ und nach etwa 10 s die Einordnung und einen deutschen Text, der die Vorschläge nennt
2. **Given** eine Zusammenfassung bei Teilnehmer A, **When** Teilnehmer B die Seite öffnet, **Then** sieht B sie nicht
3. **Given** kaum Stimmen, **Then** kommt der Hinweis „Noch zu wenig Beteiligung“ statt eines KI-Textes
4. **Given** n8n ist nicht erreichbar, **Then** erscheint „gerade nicht verfügbar“
5. **Given** ein Aufruf ohne geheimen Schlüssel direkt an den Webhook, **Then** lehnt n8n mit 403 ab

## Requirements *(mandatory)*

- **FR-001**: Alle Teilnehmer KÖNNEN eine KI-Zusammenfassung anfordern
- **FR-002**: Die App MUSS die Daten wie oben beschrieben an n8n senden, nur serverseitig und mit geheimem Schlüssel
- **FR-003**: n8n MUSS die Abstimmung einordnen und per Switch die passende Zusammenfassung erzeugen
- **FR-004**: Die Zusammenfassung MUSS nur dem Anfordernden angezeigt und DARF NICHT gespeichert werden
- **FR-005**: Fehler (Zeitüberschreitung, kaputte Antwort) MÜSSEN freundlich gemeldet und protokolliert werden
- **FR-006**: Bremse 3 je 10 Minuten

## Assumptions

- n8n Cloud-Instanz des Kurses, Workflow „Jürgen – Abstimmung KI-Zusammenfassung“ (Export: `n8n-workflow.json`), Anthropic-Zugang des Kurses, Modell Claude Sonnet 5.
- Umgebungsvariablen `N8N_SUMMARY_URL`, `N8N_SUMMARY_SECRET`.

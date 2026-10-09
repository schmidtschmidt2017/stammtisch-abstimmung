# Contract: Ergänzungen der Datenschutzerklärung (FR-033)

Datei `app/(standard)/datenschutz/page.tsx`.

> **Entwurf.** Die rechtliche Prüfung liegt beim Betreiber. Die Konstellation entspricht 014: OpenAI ist Empfänger im Auftrag des Organisators, nicht Auftragsverarbeiter des Betreibers.

Nach dem Deploy der geänderten Seite den Index neu aufbauen (`npm run hilfe:index`). Erst dann kennt die Hilfe die neuen Abschnitte.

## Abschnitt 3 „Aufruf der Website“, Absatz „Schutz vor Missbrauch“

- **alt:** „Zähler für KI-Zusammenfassungen und Schlüssel-Prüfungen je Abstimmung enthalten keine IP-Adresse …“
- **neu:** „Zähler für KI-Zusammenfassungen, Schlüssel-Prüfungen und Fragen an die Hilfe je Abstimmung enthalten keine IP-Adresse und werden nach 24 Stunden gelöscht.“

## Abschnitt 5 „Teilnahme an Abstimmungen“, Listenpunkt OpenAI-Schlüssel

- **alt:** „Wir nutzen ihn nur, um bei einem Ausfall unseres KI-Dienstes Zusammenfassungen für deine Abstimmung zu erstellen.“
- **neu:** „Wir nutzen ihn nur, um bei einem Ausfall unseres KI-Dienstes Zusammenfassungen für deine Abstimmung zu erstellen und um deine Fragen an die Hilfe im Organisator-Bereich zu beantworten.“

## Abschnitt 6: Titel und neuer Absatz

**Titel:** „6. Benachrichtigung an den Betreiber, KI-Zusammenfassung und Hilfe“. Die Chunk-ID ändert sich dadurch. Das ist gewollt, der Index wird neu aufgebaut.

**Neuer Absatz am Ende:**

> **Hilfe im Organisator-Bereich:** Stellst du als Organisator eine Frage an die Hilfe, schickt unser Server deine Frage über deinen OpenAI-Schlüssel an OpenAI: zuerst, um passende Abschnitte aus unserem Produkthandbuch und dieser Datenschutzerklärung zu finden, dann zusammen mit diesen Abschnitten, um die Antwort zu schreiben. Kennungen, Cookies und deine IP-Adresse werden dabei nicht weitergegeben. Frage und Antwort werden nur dir angezeigt und von uns nicht gespeichert; wir protokollieren nur technische Angaben wie die Länge der Frage, die gefundenen Abschnitte und die Dauer. Bitte gib keine persönlichen Daten in die Frage ein. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung der von dir gewünschten Funktion).

## Abschnitt 7 „Empfänger …“, Absatz „Sonstige Empfänger“

- **alt:** „Hat der Organisator einer Abstimmung einen eigenen OpenAI-Schlüssel hinterlegt und ist unser KI-Dienst nicht erreichbar, übermitteln wir die in Abschnitt 6 genannten Daten an OpenAI …“
- **neu:** „Hat der Organisator einer Abstimmung einen eigenen OpenAI-Schlüssel hinterlegt, übermitteln wir die in Abschnitt 6 genannten Daten an OpenAI, wenn unser KI-Dienst nicht erreichbar ist oder wenn der Organisator eine Frage an die Hilfe stellt (OpenAI Ireland Ltd., Irland, bzw. OpenAI OpCo, LLC, USA). …“ (Rest unverändert)

## Abschnitt 8 „Speicherdauer“, Listenpunkt Bremsen

- **alt:** „… die Zähler je Abstimmung für KI-Zusammenfassungen und Schlüssel-Prüfungen nach 24 Stunden.“
- **neu:** „… die Zähler je Abstimmung für KI-Zusammenfassungen, Schlüssel-Prüfungen und Hilfe-Fragen nach 24 Stunden.“

## Nicht geändert

- `LEGAL_STAND` bleibt „Oktober 2026“.
- `AI_PROVIDER_NOTICE` (Namensdialog der Teilnehmer) bleibt unverändert. Die Hilfe verarbeitet keine Teilnehmerdaten, und Teilnehmer sehen sie nicht.
- Impressum: keine Änderung.

## Test

`tests/unit/help-privacy-source.test.ts` rendert die echte Seite und prüft:
- `htmlToSections` liefert ≥ 11 Abschnitte.
- Ein Abschnitt enthält „Hilfe im Organisator-Bereich“.
- Abschnitt 8 nennt „Hilfe-Fragen“.
- Es gibt keinen leeren Abschnitt.

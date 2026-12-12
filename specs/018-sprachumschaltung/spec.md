# Feature Specification: Sprachumschaltung

**Feature Branch**: direkt auf `main` (wie 006–017)
**Created**: 2026-12-12
**Status**: In Arbeit
**Input**: User description: "mache das Umschalten der Sprache." – aus dem Feldtest-Feedback (18.10.): „Eine Sprachumschaltung (ganze App übersetzen) überlegen.“

## Entscheidungen des Nutzers (2026-12-12)

- **Sprachen**: Deutsch, Englisch, Spanisch, Französisch.
- **Wer wählt**: jeder selbst. Umschalter in der Kopfzeile, die Wahl merkt sich der Browser. Beim ersten Besuch gilt die Browsersprache, sonst Deutsch.
- **Umfang**: die ganze Oberfläche, dazu Ergebnis-Mail, KI-Zusammenfassung, Hilfe-Chat, Impressum und Datenschutz. Vorschläge, Argumente, Titel und Namen der Leute bleiben, wie sie geschrieben wurden.

## Gesetzte Standards

- **Keine neue Adresse**: Die Sprache steht nicht in der URL (`/en/poll/…`), sondern in einem Cookie `sprache`. Alle schon verteilten Links funktionieren unverändert, und jeder sieht denselben Link in seiner Sprache.
- **Erkennung**: Cookie vor Browsersprache (`Accept-Language`, Gewichte beachtet, `en-US` → `en`) vor Deutsch.
- **Umschalter**: links in der Kopfzeile, Globus + Kürzel (DE/EN/ES/FR); die Liste zeigt die Namen in der eigenen Sprache (Deutsch, English, Español, Français). Ein natives `<select>`, darum auf dem Handy die gewohnte Auswahl. Beim Umschalten bleiben Eingaben auf der Seite erhalten (z. B. halb ausgefüllter Assistent).
- **Zeit**: Ende und Uhrzeiten bleiben deutsche Zeit (Europe/Berlin), nur das Format folgt der Sprache (z. B. „Tue, 29/09/2026, 19:30“).
- **Was in der Datenbank steht**: Der Name „Organisator“ für Startvorschläge ohne Namen wird in der Sprache des Erstellers gespeichert. Die Standard-Überschrift „Stammtisch-Abstimmung“ wird übersetzt angezeigt; jede Übersetzung des Standards gilt beim Speichern als Standard (null).
- **Ergebnis-Mail**: in der Sprache des Organisators. Sie wird beim Erstellen der Abstimmung gespeichert und beim Speichern der E-Mail-Adresse auf die dann gewählte Sprache gesetzt (neue Spalte `polls.locale`, Migration 0021, Standard `de`).
- **KI-Zusammenfassung**: Die App schickt die Antwortsprache mit (`language`: de/en/es/fr). Der OpenAI-Weg schreibt in dieser Sprache; der n8n-Workflow nimmt sie aus der Anfrage (Workflow-Datei angepasst, muss in n8n neu importiert werden). Die festen Texte (zu wenig Beteiligung, nicht einzuordnen) zeigt die App in der gewählten Sprache.
- **Hilfe-Chat**: Handbuch und Datenschutzerklärung im Index bleiben deutsch; die Hilfe antwortet in der gewählten Sprache. Quellen nennen den Dokumentnamen übersetzt, die Abschnittsüberschrift deutsch. Fragen in en/es/fr treffen die deutschen Abschnitte mit geringerer Ähnlichkeit (gemessen 2026-12-12, Golden Set übersetzt: erwartete Treffer ≥ 0,328, Ablehnungsfragen ≤ 0,200) – dafür gilt die Schwelle 0,27 statt 0,4; die zweite Stufe (Modell sagt „nicht gefunden“) bleibt.
- **Rechtstexte**: Impressum und Datenschutzerklärung gibt es in allen vier Sprachen; Übersetzungen tragen den Hinweis, dass die deutsche Fassung verbindlich ist. Die Datenschutzerklärung nennt das neue Cookie `sprache`.
- **Betreiber**: Die Benachrichtigungs-Mail an den Betreiber bleibt deutsch.

## User Scenarios & Testing

1. **Given** ein Browser mit Sprache Englisch und ohne Cookie, **When** er die Startseite öffnet, **Then** ist alles auf Englisch und der Umschalter zeigt „EN“.
2. **Given** eine Abstimmung auf Deutsch, **When** ein Teilnehmer „Español“ wählt, **Then** ist die Seite sofort auf Spanisch, ohne neue Adresse; beim nächsten Besuch ebenfalls.
3. **Given** der Assistent mit eingegebenem Titel in Schritt 2, **When** der Organisator die Sprache wechselt, **Then** bleiben Schritt und Eingaben erhalten.
4. **Given** ein Organisator mit Französisch, **When** er seine Adresse speichert und die Abstimmung endet, **Then** kommt die Ergebnis-Mail auf Französisch.
5. **Given** Englisch, **When** jemand „Summarize“ drückt, **Then** ist die Zusammenfassung auf Englisch (OpenAI sofort; n8n nach dem Neuimport des Workflows).
6. **Given** Englisch, **When** der Organisator die Hilfe fragt, **Then** antwortet sie auf Englisch mit Quellen.
7. **Given** Spanisch, **When** jemand „Privacidad“ öffnet, **Then** sieht er die spanische Datenschutzerklärung mit dem Hinweis auf die verbindliche deutsche Fassung.

## Anforderungen

- **FR-001**: Sprachen `de`, `en`, `es`, `fr`; Standard `de`.
- **FR-002**: Sprache = Cookie `sprache` (gültiger Wert) → `Accept-Language` → `de`.
- **FR-003**: Umschalter in jeder Kopfzeile (Standard und Abstimmung), beschriftet und per Tastatur bedienbar; setzt das Cookie (1 Jahr, `SameSite=Lax`) und rendert die Seite neu.
- **FR-004**: `<html lang>`, Tab-Titel und Beschreibung folgen der Sprache.
- **FR-005**: Alle Texte der Oberfläche kommen aus einem Wörterbuch je Sprache; alle Sprachen haben dieselben Schlüssel und dieselben Platzhalter (Typprüfung + Test).
- **FR-006**: Datum und Uhrzeit im Format der Sprache, Zeitzone Europe/Berlin.
- **FR-007**: Ergebnis-Mail und Text zum Teilen („Zwischenstand teilen“) in der Sprache des Organisators.
- **FR-008**: KI-Zusammenfassung in der gewählten Sprache (siehe Standards).
- **FR-009**: Hilfe-Antworten in der gewählten Sprache.
- **FR-010**: Impressum und Datenschutzerklärung in allen vier Sprachen; die deutsche Datenschutzerklärung bleibt die Quelle des Hilfe-Index.
- **FR-011**: Die Datenschutzerklärung nennt das Cookie `sprache` (Zweck, Laufzeit 1 Jahr, technisch notwendig).

## Technik

- `lib/i18n/config.ts` (rein): Sprachen, Cookie, `resolveLocale`, `matchAcceptLanguage`, Intl-Gebietsschema.
- `lib/i18n/messages/{de,en,es,fr}.ts`: Wörterbücher; `de` ist die Vorlage, der Typ `Messages` erzwingt Vollständigkeit.
- `lib/i18n/server.ts`: `getLocale()` / `getMessages()` aus Cookie und Kopfzeile (Server-Komponenten, Server Actions).
- `components/i18n-provider.tsx`: `LocaleProvider`, `useLocale()`, `useMessages()` für Client-Komponenten.
- `components/language-switcher.tsx` + `app/locale-actions.ts` (`setLocaleAction`).
- Texte aus `lib/` (Limits, Ende, KI, Hilfe, Schlüssel, Assistent, Zusammenfassung, Mail) ziehen in die Wörterbücher; Funktionen mit Textausgabe bekommen die Sprache als Parameter.

## Erfolgskriterien

- **SC-001**: `tests/unit/i18n.test.ts` prüft Erkennung, gleiche Schlüssel und Platzhalter in allen Sprachen und dass Komponenten keine deutschen Texte mehr fest enthalten; schlägt ohne das Feature fehl.
- **SC-002**: Typprüfung, Lint, alle Unit-Tests und Build grün.
- **SC-003**: Browsertest: Startseite und Abstimmung in allen vier Sprachen, Umschalten per Auswahl, Eingaben bleiben erhalten (ohne Absenden, lokal = Produktions-DB).

## Out of Scope

- Übersetzen von Inhalten der Nutzer (Titel, Vorschläge, Argumente).
- Übersetztes Handbuch für den Hilfe-Index.
- Sprache in der URL, eigene Sprache je Abstimmung.

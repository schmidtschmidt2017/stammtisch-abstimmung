# Tasks: Sprachumschaltung (018)

- [X] T001 Spec mit Entscheidungen des Nutzers (DE/EN/ES/FR, jeder wählt selbst, Umfang inkl. Mail, KI, Hilfe, Rechtstexte), gesetzten Standards und Anforderungen (spec.md)
- [X] T002 Test zuerst (rot): `tests/unit/i18n.test.ts` – Erkennung (Cookie, `Accept-Language` mit Gewichten), gleiche Schlüssel, Funktionen und Platzhalter in allen Wörterbüchern, keine leeren oder kopierten deutschen Texte, Datumsformat je Sprache, Quelltext-Prüfung: keine deutschen Texte fest in Komponenten und Seiten – schlug ohne `lib/i18n` fehl
- [X] T003 `lib/i18n/config.ts`, `server.ts`, `rich.tsx`, Wörterbücher `messages/{de,en,es,fr}.ts`; `components/i18n-provider.tsx`
- [X] T004 Texte aus `lib/` in die Wörterbücher (Limits, Ende, Sichtbarkeit, Argumente, KI, Schlüssel, Hilfe, Assistent, Zusammenfassung, Mail, Überschrift); Funktionen mit Textausgabe bekommen die Sprache; `lib/participation-link.ts` entfällt
- [X] T005 Umschalter `components/language-switcher.tsx` + `app/locale-actions.ts` (Cookie `sprache`, 1 Jahr, httpOnly, SameSite=Lax); Root-Layout mit `<html lang>`, Metadaten und `LocaleProvider`
- [X] T006 Alle Seiten und Komponenten auf `getRequestMessages()` / `useMessages()` umgestellt, Datum per `formatBerlin(…, locale)`
- [X] T007 Datenbank: Migration `0021_poll_locale.sql` (`polls.locale`, Standard `de`, Check); `createPoll` speichert Sprache und übersetzten Standardnamen, Speichern der Adresse setzt die Sprache, Versand liest sie
- [X] T008 KI-Zusammenfassung: `language` in der Anfrage, Prompts mit Sprache (n8n-Workflow-Export angepasst, Test vergleicht weiter wortgleich), feste Texte in der Sprache des Klickenden
- [X] T009 Hilfe: Anweisung und Schema mit Sprache, eigene gemessene Schwelle für en/es/fr, Dokumentnamen übersetzt, Hinweis „Quellen auf Deutsch“
- [X] T010 Rechtstexte: deutsche Datenschutzerklärung nach `components/legal/privacy-de.tsx` (Quelle des Hilfe-Index), Übersetzungen en/es/fr mit Hinweis auf die verbindliche Fassung, Cookie `sprache` in allen Fassungen, Stand Dezember 2026; Impressum über das Wörterbuch
- [X] T011 Alte Tests auf das Wörterbuch umgestellt; neue Tests `tests/unit/i18n-features.test.ts` (Cookie-Aktion, Erkennung, Kopfzeile, Mail auf Englisch, Speichern der Sprache, Teilen-Text, Datenschutz in vier Sprachen, KI- und Hilfe-Sprache)
- [X] T012 Produkthandbuch (Abschnitt „Sprache wählen“) und README
- [X] T013 Prüfung: Typprüfung, Lint, Unit-Tests, Build grün; Browsertest am Produktions-Build mit Edge headless bei 360 px und 800 px (Startseite in allen vier Sprachen, Umschalten per Auswahl, Eingabe bleibt erhalten, Impressum, Datenschutz, unbekannte Abstimmung, Erstbesuch mit französischem Browser) – ohne Absenden, lokal = Produktions-DB
- [X] T014 Auslieferung: Migration 0021 über Supabase eingespielt (Spalte `polls.locale` geprüft), Push auf main (27b7c15), CI grün, Vercel live; Online-Check per curl: Startseite de/es/fr nach Browsersprache, Cookie `sprache=en` schlägt Browsersprache, Datenschutz fr nennt das Cookie, echte Abstimmung auf en/fr
- [X] T015 Hilfe-Index neu aufgebaut (1 neu, 26 geändert, 29 gesamt), `npm run hilfe:pruefen` 6/6 (Suche 5/5), Golden Set 10/10 (Suche 8/8)
- [ ] T016 n8n-Workflow neu importieren (Nutzer) – bis dahin schreibt n8n deutsch

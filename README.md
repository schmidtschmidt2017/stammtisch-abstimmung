# Stammtisch-Abstimmung

Gruppen entscheiden gemeinsam, ohne Anmeldung: Vorschläge sammeln, Pro- und Contra-Argumente schreiben, abstimmen und das Ergebnis teilen. Seit Oktober 2026 nutzt ein echter Stammtisch die App.

**Ausprobieren:** https://vegans.vercel.app

![Abstimmung „Wohin geht unser Sommerausflug?“ mit KI-Zusammenfassung, Vorschlägen, Stimmen und Knöpfen für Pro- und Contra-Argumente](docs/stammtisch-abstimmung.jpg)

*English: A group voting app without login. Groups collect options, weigh them with pros and cons, vote and share the result. Built with Next.js, TypeScript and Supabase as the final project of an AI software engineering training.*

## Auf einen Blick

- **Funktionen:** Vorschläge, Stimmen und Argumente, offene oder geheime Abstimmung, Endzeit, Ergebnis-Mail, Moderation, Wortfilter, vier Sprachen
- **KI:** Zusammenfassung der Abstimmung (n8n mit Claude, OpenAI als Ersatz), Hilfe-Chat mit RAG, Übersetzung der Beiträge
- **Technik:** Next.js 16, React 19, TypeScript, Tailwind CSS, Supabase (PostgreSQL, pgvector), Vercel
- **Sicherheit:** Datenbank nur über die App erreichbar (Row Level Security mit App-Schlüssel), Rate-Limits, OpenAI-Keys der Organisatoren verschlüsselt gespeichert
- **Qualität:** 681 Unit-Tests; GitHub Actions prüft bei jedem Push Lint, Tests und Build
- **Arbeitsweise:** spec-getrieben mit KI-Agenten (Claude Code, GitHub Spec Kit). Zu jedem der 23 Features liegt die Spezifikation unter [specs/](specs/)

Abschlussprojekt der Weiterbildung zum AI Software Engineer (Digitale Leute School, 2026). Vorbild für den Ablauf war Tricider. Mehr zu den Entscheidungen: [TECH_STACK.md](TECH_STACK.md) und [DESIGN.md](DESIGN.md).

## Setup

```bash
npm install
```

`.env.local` anlegen (Werte aus dem Supabase-Projekt, siehe `.env.local.example`):

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

Datenbankschema anwenden (Migrationen unter [supabase/migrations](supabase/migrations)):

```bash
npx supabase link --project-ref <project-ref>
npx supabase db push
```

Oder lokal mit Docker (`npx supabase start` verwaltet dabei seinen eigenen Docker-Stack):

```bash
npx supabase start
npx supabase db reset
```

## Entwicklung

```bash
npm run dev
```

Alternativ per Docker:

```bash
docker compose up
```

## Tests

```bash
npm run test              # Unit-Tests (keine DB noetig)
npm run test:integration  # Integrationstests (benoetigt SUPABASE_URL + SUPABASE_ANON_KEY env vars, gegen lokale oder Remote-Instanz)
```

## Abstimmung erstellen

- Die Startseite führt in fünf Schritten durch das Erstellen: Thema (Titel, Name), Vorschläge (mind. 2, keine doppelten), Regeln (Ende mit Schnellwahl, offen/geheim), Aussehen (Überschrift), Prüfen (Zusammenfassung mit „Ändern“, Datenschutzhinweis, Erstellen). Zurück geht immer, nach vorne nur über gültige Schritte; Eingaben bleiben erhalten. Jeder Schritt ist ein Eintrag im Browser-Verlauf (ohne neue Adresse), die Zurück-Taste bzw. -Geste führt also zum vorigen Schritt
- Regeln in [lib/poll-wizard.ts](lib/poll-wizard.ts), Oberfläche in `components/poll-form.tsx` und `components/poll-wizard-steps.tsx`. Die Server Action `createPoll` und ihre Feldnamen sind unverändert und prüfen alles selbst. Details: [specs/017-erstellen-in-schritten](specs/017-erstellen-in-schritten/spec.md)

## Sprachen

- Deutsch, Englisch, Spanisch, Französisch. Die Sprache steht nicht in der URL: Cookie `sprache` (gesetzt nur durch den Umschalter oben links, 1 Jahr) → `Accept-Language` → Deutsch ([lib/i18n/config.ts](lib/i18n/config.ts), [lib/i18n/server.ts](lib/i18n/server.ts))
- Alle Texte in [lib/i18n/messages/](lib/i18n/messages/): `de.ts` ist die Vorlage, `en/es/fr.ts` müssen dieselbe Form haben (prüft `tests/unit/i18n.test.ts`, ebenso: keine deutschen Texte direkt in den Komponenten). Server: `getRequestMessages()`, Client: `useMessages()` / `useLocale()`
- Ergebnis-Mail in der Sprache von `polls.locale` (Migration `0021_poll_locale.sql`, gesetzt beim Erstellen und beim Speichern der Adresse). KI-Zusammenfassung schickt `language` an n8n (Workflow-Export neu importieren) und an den OpenAI-Fallback; die Hilfe antwortet in der Sprache, für Fragen in en/es/fr gilt eine eigene Schwelle (`HELP_MIN_SIMILARITY_OTHER_LANGUAGE`)
- Texte der Teilnehmer (Titel, eigene Überschrift, Vorschläge, Argumente; keine Namen) werden je Sprache mit dem Betreiber-Key `TITLE_OPENAI_API_KEY` gesammelt übersetzt und in `text_translations` gespeichert (Schlüssel: SHA-256 des gefilterten Texts, Migration `0023_text_translations.sql`, [lib/text-translation.ts](lib/text-translation.ts)). Ohne Key oder bei Fehlern erscheint das Original. Details: [specs/021-alles-uebersetzen](specs/021-alles-uebersetzen/spec.md)
- Datenschutzerklärung: verbindlich ist [components/legal/privacy-de.tsx](components/legal/privacy-de.tsx) (auch Quelle des Hilfe-Index), Übersetzungen daneben. Details: [specs/018-sprachumschaltung](specs/018-sprachumschaltung/spec.md)

## Organisator und Limits

- Beim Erstellen bekommt der Organisator neben dem Teilnahme-Link einen **Admin-Link** (`/poll/{token}/admin/{schlüssel}`). Wer ihn öffnet, ist auf diesem Gerät Organisator (Cookie `admin_<token>`)
- In der Datenbank steht nur der SHA-256-Hash des Schlüssels (`polls.admin_key_hash`), im Klartext nirgends. (Ursprünglich, weil `polls` für den Anon-Key lesbar war; seit Feature 005, Migration `0009_lock_api.sql`, liefert der Anon-Key ohne App-Schlüssel keine Daten mehr.) Wie die App den Organisator erkennt: [docs/organisator-rechte.md](docs/organisator-rechte.md)
- Mitglieder: höchstens **8 eigene Vorschläge** je Abstimmung und **10 Contra- + 10 Pro-Argumente** je Vorschlag. Der Organisator ist unbegrenzt. Abstimmungen ohne `admin_key_hash` (vor Feature 004 angelegt) bleiben ohne Limits
- Grenzwerte in [lib/limits.ts](lib/limits.ts); Details: [specs/004-organisator-limits](specs/004-organisator-limits/spec.md)

## Abstimmung beenden

- Beim Erstellen optional Datum und Uhrzeit des Endes (deutsche Zeit, `polls.ends_at`). Die Seite zeigt Ende und laufende aktuelle Zeit (Serverzeit)
- Ab dem Ende lehnt der Server jede Eintragung ab (`POLL_ENDED`); die Seite sperrt sich live und zeigt alles ohne Namensabfrage
- Der Organisator kann das Ende im Organisator-Bereich setzen, verschieben, entfernen oder sofort beenden. Details: [specs/006-abstimmung-beenden](specs/006-abstimmung-beenden/spec.md)

## Ergebnis-Mail

- Der Organisator kann im Organisator-Bereich optional seine E-Mail-Adresse hinterlegen (`polls.organizer_email`, nur ihm sichtbar)
- Nach dem Ende verschickt die App genau eine Mail mit Ranking und Argumenten: `pg_cron` ruft alle 2 Minuten `private.trigger_result_mails()` auf, das nur bei fälligen Abstimmungen per `pg_net` `POST /api/cron/result-mails` mit `Authorization: Bearer $RESULT_MAIL_CRON_SECRET` aufruft (Geheimnis und URL im Supabase-Vault). "Jetzt beenden" verschickt sofort
- Absender: `NOTIFY_FROM` (bestätigte Resend-Domain nötig, sonst stellt Resend nur an die Adresse des Resend-Kontos zu). Details: [specs/007-ergebnis-mail](specs/007-ergebnis-mail/spec.md)

## KI-Zusammenfassung (n8n)

- Button „Zusammenfassen lassen“ auf jeder Abstimmung, für alle Teilnehmer. Die Server Action `app/poll/[token]/ai-summary-actions.ts` schickt Titel, Vorschläge mit Verfasser und Stimmen sowie Contra-/Pro-Argumente (gefiltert, ohne Kennungen) mit Header `X-Summary-Key` an einen n8n-Webhook. Dort ordnet Claude die Abstimmung ein (klarer Favorit / knapp / umstritten / zu wenig Beteiligung), ein Switch wählt die passende Zusammenfassung, die Antwort `{category, summary}` erscheint nur beim Klickenden. Bremse: 3 je 10 Minuten. Variablen: `N8N_SUMMARY_URL`, `N8N_SUMMARY_SECRET`. Workflow-Export zum Import: [specs/013-ki-zusammenfassung/n8n-workflow.json](specs/013-ki-zusammenfassung/n8n-workflow.json). Details: [specs/013-ki-zusammenfassung](specs/013-ki-zusammenfassung/spec.md)

## OpenAI-Fallback der KI-Zusammenfassung

- Ist n8n nicht verfügbar (fehlende Variablen, Netzwerkfehler, keine Antwort nach 25 s, HTTP-Fehler, kaputte Antwort), fragt der Server direkt OpenAI (`/v1/responses`) – mit dem **eigenen Key des Organisators**, den er im Organisator-Bereich hinterlegt. Antwortet n8n mit 2xx (auch „konnte nicht einordnen“), gibt es keinen Fallback. Ohne Key: „gerade nicht verfügbar“. Die Seite zeigt nicht, wer geantwortet hat.
- Der Key wird mit AES-256-GCM verschlüsselt in `poll_ai_keys` gespeichert; der Master-Key `AI_KEY_ENCRYPTION_KEYS` liegt nur in Vercel (Production). Angezeigt werden nur die letzten 4 Zeichen und der Status.
- Kostenschutz (fail-closed): höchstens 20 OpenAI-Durchläufe je Abstimmung in 24 h (auch fehlgeschlagene), Key-Prüfungen 5 je IP/Stunde und 5 je Abstimmung/Tag, Eingabe auf 40 000 Zeichen begrenzt. Gesperrte Teilnehmer lösen keinen Fallback aus. Grobe Kosten: weit unter 1 Cent je Zusammenfassung (Preise des Modells in `OPENAI_MODEL`, Standard `gpt-6-luna`, vorher prüfen).
- **n8n abschalten (Ersatz für einen Circuit Breaker):** `N8N_SUMMARY_URL` in Vercel entfernen **und neu deployen** – danach geht jede Anfrage ohne Wartezeit an OpenAI bzw. zeigt ohne Key sofort „nicht verfügbar“. Rückweg: Variable wieder setzen und neu deployen.
- **Rotation des Master-Keys:** `AI_KEY_ENCRYPTION_KEYS="2:<neu>,1:<alt>"` setzen und deployen; alte Zeilen werden beim nächsten Einsatz neu verschlüsselt. Nach 6 Monaten `1:` entfernen.
- **Notfall (Master-Key geleakt):** im Supabase-SQL-Editor zuerst `update public.polls set ai_key_revoked_notice = true where id in (select poll_id from public.poll_ai_keys);`, dann `delete from public.poll_ai_keys;` (Reihenfolge wichtig), Master-Key rotieren. Organisatoren sehen im Organisator-Bereich den Hinweis, ihren Key bei OpenAI zu widerrufen; er verschwindet mit dem nächsten gespeicherten Key.
- Logs: je Anfrage eine Zeile `[ai-summary] result` (ohne Key), dauerhafte Fehler als `[ai-summary] KONFIGURATIONSFEHLER`. Details: [specs/014-ki-openai-fallback](specs/014-ki-openai-fallback/spec.md)

## Hilfe im Organisator-Bereich (RAG)

- Kasten „Hilfe fragen“ im Organisator-Bereich, nur mit hinterlegtem OpenAI-Key (014), bezahlt über diesen Key.
- Die Antworten kommen über eine deterministische RAG-Kette:
  1. Frage einbetten (`text-embedding-3-small`).
  2. Die Top 4 im Index `public.help_chunks` suchen (Supabase pgvector, `match_help_chunks`).
  3. Abschnitte unter der Mindest-Ähnlichkeit fallen weg. Bleibt nichts übrig, kommt ohne Modellaufruf die Ablehnung.
  4. Die Antwort kommt über die Responses API mit JSON-Schema `{found, answer, sources}`. Die Quellen bildet die App aus den Metadaten der Abschnitte.
- Quellen der Antworten:
  - [content/hilfe/produkthandbuch.md](content/hilfe/produkthandbuch.md): für Nutzer geschrieben, ohne Interna
  - die echte Seite `/datenschutz`: gerendert, keine zweite Fassung
- Grenzen:
  - Fragen höchstens 500 Zeichen
  - 5 Fragen je IP in 10 Minuten
  - **20 je Abstimmung in 24 h**, fail-closed
- Fragen und Antworten werden nicht gespeichert. Das Log `[help] result` enthält nur Länge, Treffer-IDs, Werte und Dauer.
- **Index aufbauen** (nur lokal, `.env.local` mit `HELP_INDEX_KEY` und `HELP_OPENAI_API_KEY` – beide **nie** in Vercel):
  1. Migration `supabase/migrations/0019_help_chunks.sql` anwenden.
  2. Den SHA-256 von `HELP_INDEX_KEY` in `private.help_index_key` eintragen (Einrichtung siehe [quickstart](specs/015-rag-hilfe-chat/quickstart.md)).
  3. `npm run hilfe:index`: Nur Neues und Geändertes wird vektorisiert. `-- --dry-run` zeigt die Abschnitte ohne Netzwerk.
- **Prüfen:**
  - `npm run hilfe:pruefen` („Test it“: 5 Fragen + 1 unbeantwortbare)
  - `npm run hilfe:pruefen -- --set golden` (Golden Set: 10 Paare)
  - `--only <id> --repeat <n>` für Einzelfragen
- **Nach jeder Änderung an Handbuch oder Datenschutzerklärung:** Deploy, dann `npm run hilfe:index`, dann `npm run hilfe:pruefen -- --set golden`.
- **Achtung:** Lokal und Production nutzen dieselbe Datenbank – der lokale Aufbau füllt den Index von Production.
- Details: [specs/015-rag-hilfe-chat](specs/015-rag-hilfe-chat/spec.md)

## Eigene Kopfzeile

- Kopfzeile: Überschrift mittig, Logo rechts. Der Organisator legt beim Erstellen optional eine eigene Überschrift fest (zugleich Titel im Browser-Tab, ≤ 60 Zeichen, leer = „Stammtisch-Abstimmung“) und kann sie im Organisator-Bereich ändern; dort tauscht er auch das Logo aus (Browser verkleinert auf 512 px, PNG). Gespeichert in `polls.site_title` und `poll_logos`, ausgeliefert über `/poll/{token}/logo?v=…`. Die Kopfzeile kommt aus `app/(standard)/layout.tsx` bzw. `app/poll/[token]/layout.tsx`. Details: [specs/012-eigene-kopfzeile](specs/012-eigene-kopfzeile/spec.md)

## Hintergrundbild

- Ohne Wahl hat eine Abstimmung kein Hintergrundbild. Der Organisator wählt optional eines von 4 Motiven (`public/images/hintergruende/`, Spalte `polls.background_preset`, [specs/022-hintergrund-auswahl](specs/022-hintergrund-auswahl/spec.md)) oder lädt ein eigenes Hintergrundbild hoch; beides schließt sich aus und gilt für alle in dieser Abstimmung. Ein eigenes Bild: Der Browser verkleinert es vorher (höchstens 1920 px, JPG ≤ 1 MB), der Server prüft den Dateikopf (JPG/PNG/WebP). Gespeichert in `poll_backgrounds`, ausgeliefert über `/poll/{token}/hintergrund?v=…`. Details: [specs/011-hintergrundbild](specs/011-hintergrundbild/spec.md)

## Automatisch aktualisieren

- Die Abstimmungsseite holt ihren Stand alle 20 Sekunden neu (`components/auto-refresh.tsx`, `router.refresh()`), nur solange sie sichtbar ist, und sofort beim Zurückwechseln in den Tab. Eingaben, aufgeklappte Argumente und ungespeicherte Häkchen bleiben erhalten. Details: [specs/010-auto-aktualisieren](specs/010-auto-aktualisieren/spec.md)

## Moderation und Teilen

- Nach dem Ende sieht jeder unter dem Hinweis eine Zusammenfassung aller Vorschläge mit Stimmen (ohne „Gewinner“, Gleichstand = gleicher Platz)
- Nur der Organisator: Ergebnis bzw. Zwischenstand kopieren oder per WhatsApp teilen, jeden Vorschlag und jedes Argument löschen, Verfasser sperren und wieder freigeben (`poll_blocks`, Kennungen verlassen den Server nie). Gesperrte können lesen, aber nichts eintragen
- Eigene Beiträge sind leicht hervorgehoben (`bg-mine`) und mit „(du)“ markiert. Details: [specs/009-teilen-moderation](specs/009-teilen-moderation/spec.md)

## Wortfilter

- Anstößige Wörter werden bei der Anzeige durch gleich viele Sternchen ersetzt (Titel, Vorschläge, Argumente, Namen, Ergebnis-Mail), auch in Wortteilen, Groß-/Kleinschreibung egal, ß/ss und ä/ae gleichwertig ([lib/censor.ts](lib/censor.ts)). Gespeichert bleibt der Originaltext
- Grundliste für alle Abstimmungen in `censor_words` (`poll_id` null), gepflegt über `/betreiber` – Zugang über den Betreiber-Link `/betreiber/zugang/<OPERATOR_KEY>` (Umgebungsvariable, nie committen). Organisatoren ergänzen eigene Wörter im Organisator-Bereich; nur der Organisator sieht die Liste über „Gefilterte Wörter anzeigen“. Details: [specs/008-wortfilter](specs/008-wortfilter/spec.md)

## Missbrauchsschutz

- **Schloss**: Die Datenbank antwortet nur Anfragen mit dem Kopfeintrag `x-app-db-key` (Umgebungsvariable `APP_DB_KEY`, nur serverseitig; in Vercel als *sensitive* hinterlegt). In der Datenbank steht nur der SHA-256 (`private.app_key`). Ohne den Schlüssel liefert der öffentliche Anon-Key keine Daten und kann nichts schreiben
- **Bremse**: je IP-Adresse höchstens 5 neue Abstimmungen pro Stunde und 30 Einträge pro Minute (`lib/limits.ts`), gezählt atomar in `public.consume_rate_limit`. Gespeichert wird nur ein HMAC der IP, spätestens nach 2 Stunden gelöscht (pg_cron `purge-rate-limit-hits`)
- Neuen Schlüssel setzen: Wert erzeugen, Hash in `private.app_key` eintragen, `APP_DB_KEY` in Vercel und `.env.local` aktualisieren, neu deployen. Details und Notfall-Rückweg: [specs/005-missbrauchsschutz/quickstart.md](specs/005-missbrauchsschutz/quickstart.md)

## Rechtliches & Datenschutz

- Seiten `/impressum` und `/datenschutz`; Betreiberangaben zentral in [lib/legal.ts](lib/legal.ts) – bei Änderungen dort anpassen und die Datenschutzerklärung prüfen
- Abstimmungen werden **6 Monate nach Erstellung automatisch gelöscht** (pg_cron-Job `delete-expired-polls`, täglich 03:15 UTC, siehe [supabase/migrations/0006_retention.sql](supabase/migrations/0006_retention.sql))
- Serverseitige Verarbeitung in **Frankfurt** (`vercel.json` → `fra1`), Datenbank in London (`eu-west-2`)
- Neue Datenverarbeitungen (Cookies, Dienste, E-Mails) immer auch in der Datenschutzerklärung nachtragen: `components/legal/privacy-de.tsx` (verbindlich, Quelle des Hilfe-Index) und die Übersetzungen `privacy-en/es/fr.tsx`
- Mit Vercel, Supabase und Resend müssen die Verträge zur Auftragsverarbeitung (DPA) abgeschlossen bzw. akzeptiert sein
- Details: [specs/003-rechtliches](specs/003-rechtliches/spec.md)

## Weitere Dokumentation

- [specs/001-tricider-kern-flow/quickstart.md](specs/001-tricider-kern-flow/quickstart.md) — manuelle End-to-End-Validierungsszenarien
- [specs/001-tricider-kern-flow/tasks.md](specs/001-tricider-kern-flow/tasks.md) — Implementierungs-Tasks
- [specs/002-pro-contra-argumente](specs/002-pro-contra-argumente/spec.md) — Pro- und Contra-Argumente
- [specs/003-rechtliches](specs/003-rechtliches/spec.md) — Impressum, Datenschutz, Löschfrist
- [specs/004-organisator-limits](specs/004-organisator-limits/spec.md) — Admin-Link, Limits für Mitglieder
- [specs/005-missbrauchsschutz](specs/005-missbrauchsschutz/spec.md) — Rate-Limiting, gesperrter Datenbankzugang
- [specs/006-abstimmung-beenden](specs/006-abstimmung-beenden/spec.md) — Endzeitpunkt, Nur-Lesen nach dem Ende
- [specs/007-ergebnis-mail](specs/007-ergebnis-mail/spec.md) — Ergebnis-Mail an den Organisator
- [specs/008-wortfilter](specs/008-wortfilter/spec.md) — Wortfilter mit Grundliste und eigenen Wörtern
- [specs/009-teilen-moderation](specs/009-teilen-moderation/spec.md) — Ergebnis teilen, Zusammenfassung, Moderation
- [specs/010-auto-aktualisieren](specs/010-auto-aktualisieren/spec.md) — Automatisch aktualisieren
- [specs/011-hintergrundbild](specs/011-hintergrundbild/spec.md) — Eigenes Hintergrundbild
- [specs/012-eigene-kopfzeile](specs/012-eigene-kopfzeile/spec.md) — Eigene Überschrift, Tab-Titel und Logo
- [specs/013-ki-zusammenfassung](specs/013-ki-zusammenfassung/spec.md) — KI-Zusammenfassung über n8n
- [specs/014-ki-openai-fallback](specs/014-ki-openai-fallback/spec.md) — OpenAI-Fallback mit eigenem Key des Organisators
- [specs/015-rag-hilfe-chat](specs/015-rag-hilfe-chat/spec.md) — Hilfe im Organisator-Bereich mit RAG über Handbuch und Datenschutzerklärung
- [DESIGN.md](DESIGN.md) — Design-Tokens und Layout-Referenz
- [docs/organisator-rechte.md](docs/organisator-rechte.md) — Organisator-Rechte: wie die App ohne Login den Organisator erkennt, vom Admin-Link bis zur Datenbank

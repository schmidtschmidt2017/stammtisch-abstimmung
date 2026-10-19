# Organisator-Rechte

Wie die Stammtisch-Abstimmung ohne Login erkennt, wer eine Abstimmung organisiert – und was die Organisator-Aktionen schützt, vom Admin-Link bis zur Datenbank.

Stand: 14.10.2026. Erstellt mit dem Lese-Agenten [auth-mapper](../.claude/agents/auth-mapper.md) und danach von fünf unabhängigen Lese-Agenten gegen Code und Datenbank geprüft. Verweise stehen als `datei#funktion`. Der Test [tests/unit/docs-organisator-rechte.test.ts](../tests/unit/docs-organisator-rechte.test.ts) prüft, dass es sie noch gibt.

## Rollen

| Rolle | Erkennung | Gilt für |
|---|---|---|
| Organisator | geheimer Admin-Schlüssel im Cookie `admin_<token>` | eine Abstimmung |
| Teilnehmer | Anzeigename und zufällige Kennung in den Cookies `display_name_<token>` und `client_id_<token>` | eine Abstimmung |
| Betreiber | Betreiber-Schlüssel im Cookie `operator_key` (nur Pfad `/betreiber`), gesetzt über den Betreiber-Link (`app/(standard)/betreiber/zugang/[key]/route.ts`) und zeitkonstant mit `OPERATOR_KEY` verglichen (`lib/operator.ts#isOperator`) | Grundliste des Wortfilters |
| Ergebnis-Mail-Cron (Maschine) | Bearer-Wert `RESULT_MAIL_CRON_SECRET`, zeitkonstant verglichen (`app/api/cron/result-mails/route.ts`) | Versand der Ergebnis-Mails |

Rollen gibt es nur im Server-Code von Next.js. Die Datenbank kennt keine Rollen: Über ihre öffentliche Schnittstelle gibt sie Daten nur bei Anfragen mit dem geheimen App-Schlüssel heraus (Kopfeintrag `x-app-db-key`). Diesen Schlüssel schickt der Next.js-Server mit. Lokal schicken ihn auch die Skripte und Integrationstests des Betreibers (`scripts/hilfe-pruefen.ts`, `tests/integration/supabase-test-client.ts`), denn lokal und Production teilen dieselbe Datenbank. Wer `.env.local` hat, hat also volle Rechte, ganz ohne Rolle. Den Hilfe-Index schreibt nur `scripts/hilfe-index.ts` mit einem eigenen Index-Schlüssel (`HELP_INDEX_KEY`).

## Ablauf vom Erstellen bis zur Datenbank

1. **Erstellen** – `app/actions.ts#createPoll` erzeugt den Token (`lib/token.ts#generateToken`) und einen Admin-Schlüssel aus 32 Zufallsbytes (`lib/admin-key.ts#generateAdminKey`). In der Datenbank steht nur der SHA-256-Hash in `polls.admin_key_hash` (`lib/admin-key.ts#hashAdminKey`, `supabase/migrations/0007_organizer_limits.sql`).
2. **Übergabe** – Der Schlüssel kommt in das Cookie `admin_<token>` (`lib/organizer.ts#adminKeyCookie`, `lib/organizer.ts#persistAdminKey`):
   - httpOnly und SameSite=Lax, in Production nur über HTTPS
   - ein Jahr gültig, also länger als die Abstimmung selbst, die nach 6 Monaten gelöscht wird

   Danach geht es direkt zur Abstimmung.
3. **Admin-Link** – Den Link `/poll/<token>/admin/<key>` zeigt die Organisator-Box zum Kopieren (`components/organizer-box.tsx`).
   - Öffnet man ihn auf einem anderen Gerät, vergleicht `app/poll/[token]/admin/[key]/route.ts` den Schlüssel mit dem Hash und setzt bei einem Treffer dasselbe Cookie.
   - Die Route leitet immer mit 303 weiter, damit der Schlüssel nicht in der Adresszeile bleibt. Sie antwortet mit `Cache-Control: no-store` und `Referrer-Policy: no-referrer`.
   - Bei einem falschen Schlüssel hängt sie `?admin=ungueltig` an, auch bei alten Abstimmungen ohne Hash. Bei einem unbekannten Token hängt sie nichts an, und die Seite meldet „Abstimmung nicht gefunden“.
   - Für falsche Schlüssel gibt es weder eine Bremse noch einen Log-Eintrag. Raten ist bei 256 Bit aussichtslos.
4. **Erkennen ohne Sitzung** – Überall, wo die Rolle gebraucht wird, bestimmt `lib/organizer.ts#resolveViewerRole` sie jedes Mal neu. Das sind der Seitenaufbau in `app/poll/[token]/actions.ts#getPoll`, `lib/poll-access.ts#requireOrganizer` und die Limits bei Vorschlägen und Argumenten.
   - Die Funktion liest das Cookie (`lib/organizer.ts#getAdminKey`), bildet den Hash und vergleicht ihn zeitkonstant (`lib/admin-key.ts#isValidAdminKey`).
   - Ergebnis ist `organizer`, `member` (kein oder falsches Cookie) oder `unrestricted`. `unrestricted` gilt für alte Abstimmungen ohne Hash: keine Limits, aber auch niemand mit Organisator-Rechten.
   - Ein gefälschtes Cookie ergibt nie `organizer`. Gespeichert wird die Rolle nirgends.
5. **Teilnehmer** – `lib/display-name.ts#getParticipantIdentity` liest Anzeigename und Kennung aus den Cookies.
   - Beide Cookies gelten ein Jahr (SameSite=Lax). Anders als das Admin-Cookie sind sie weder httpOnly noch Secure.
   - Die Kennung (`crypto.randomUUID()`) entsteht beim ersten Namen (`app/poll/[token]/actions.ts#setDisplayNameAction` → `lib/display-name.ts#persistDisplayName`). Auch der Organisator bekommt sie erst auf diesem Weg.
   - Die Kennung zählt für Stimmen, Zustimmungen, eigene Argumente, Sperren und die Mitglieder-Limits. Die Bremse gegen zu viele Aktionen zählt dagegen je IP-Adresse (`lib/rate-limit.ts#consumeRateLimit`).
6. **Prüfen** – Jede Organisator-Aktion ruft selbst `lib/poll-access.ts#requireOrganizer` auf, die reine Regel steht in `lib/access-rules.ts#decideOrganizerAccess`:
   - Gibt es zum Token keine Abstimmung, kommt `NOT_FOUND` zurück. Dasselbe passiert, wenn die Abfrage scheitert (Datenbank nicht erreichbar, `APP_DB_KEY` fehlt).
   - Ohne Organisator-Rolle kommt `FORBIDDEN`, auch bei alten Abstimmungen ohne Hash.
   - Abgelehnte Aufrufe stehen im Log als „[auth] denied“, mit Aktion und Grund und ohne persönliche Daten (`lib/access-rules.ts#accessDeniedLogEntry`).
   - Das Ende prüft `requireOrganizer` nicht. Organisator-Aktionen gehen also auch nach dem Ende, zum Beispiel die Moderation oder das Wieder-Öffnen über ein neues Ende.
   - Schreibende Teilnehmer-Aktionen (Name, Vorschlag, Stimmen, Argumente, Zustimmung) prüft `lib/poll-access.ts#checkWriteAccess` mit der reinen Regel `lib/access-rules.ts#decideWriteAccess`: zuerst „beendet“ (`POLL_ENDED`), dann „gesperrt“ (`BLOCKED`, `lib/poll-access.ts#isBlocked`). Das gilt auch für den Organisator, wenn er selbst mitmacht.
7. **Datenbank** – Jede Abfrage des Servers läuft über `lib/supabase/server.ts#createClient`.
   - Sie schickt den öffentlichen Anon-Key und den Kopfeintrag `x-app-db-key` (Wert aus `APP_DB_KEY`) mit. Fehlt `APP_DB_KEY`, geht die Anfrage ohne Kopfeintrag raus, und die Datenbank liefert nichts.
   - Row Level Security lässt nur Anfragen durch, deren Schlüssel zum Hash in `private.app_key` passt (`supabase/migrations/0008_app_key_rate_limit.sql#is_app_request`).
   - Die Policies stehen zuerst in `supabase/migrations/0009_lock_api.sql`, für spätere Tabellen in deren eigener Migration (0010, 0012, 0014–0016, 0018, 0019).
   - Einen Service-Role-Key benutzt die App nicht. Der Browser-Client `lib/supabase/client.ts` ist unbenutzt und bekäme ohne App-Schlüssel auch keine Daten.

## Organisator-Aktionen

| Aktion | Prüfung | Code |
|---|---|---|
| Ende setzen, verschieben, entfernen, sofort beenden (auch wieder öffnen) | `requireOrganizer("setPollEnd")` | `app/poll/[token]/actions.ts#setPollEndAction` |
| Mail-Adresse für die Ergebnis-Mail | `requireOrganizer("setOrganizerEmail")` | `app/poll/[token]/actions.ts#setOrganizerEmailAction` |
| Überschrift und Tab-Titel | `requireOrganizer("setSiteTitle")`, die Länge wird vorher geprüft | `app/poll/[token]/actions.ts#setSiteTitleAction` |
| Offen oder geheim (016) | `requireOrganizer("setVoteVisibility")`, danach nur wenn die Abstimmung noch keine Stimme hat | `app/poll/[token]/actions.ts#setVoteVisibilityAction` |
| Eigene Filterwörter | `requireOrganizer("setPollWord")` | `app/poll/[token]/actions.ts#setPollWordAction` |
| Vorschlag löschen | `requireOrganizer("deleteOption")` | `app/poll/[token]/moderation-actions.ts#deleteOptionAction` |
| Argument löschen | `requireOrganizer("moderateDeleteArgument")` | `app/poll/[token]/moderation-actions.ts#moderateDeleteArgumentAction` |
| Teilnehmer sperren | `requireOrganizer("blockAuthor")` | `app/poll/[token]/moderation-actions.ts#blockAuthorAction` |
| Teilnehmer entsperren | `requireOrganizer("unblock")` | `app/poll/[token]/moderation-actions.ts#unblockAction` |
| Logo und Hintergrundbild hochladen oder löschen | `requireOrganizer` mit `poll_logos.upload`, `poll_backgrounds.delete` usw. (403 bzw. 404); das Abrufen per GET ist öffentlich | `lib/poll-image-route.ts#createPollImageRoutes` |
| OpenAI-Schlüssel speichern, testen, entfernen | `requireOrganizer("setAiKey")` | `app/poll/[token]/ai-key-actions.ts#setAiKeyAction` |
| Frage an die Hilfe | `requireOrganizer("askHelp")` | `app/poll/[token]/help-actions.ts#askHelpAction` |
| Keine Limits beim Eintragen (sonst 8 Vorschläge, je Vorschlag 10 Pro- und 10 Contra-Argumente) | Rolle aus `resolveViewerRole`, die Limits gelten nur für `member` | `app/poll/[token]/actions.ts#addOptionAction`, `app/poll/[token]/argument-actions.ts#addArgumentAction` |
| Organisator-Daten der Seite (Mail, Filterwörter, Sperren, Text zum Teilen, Key-Status) | Rolle aus `resolveViewerRole`, alle anderen bekommen leere Werte | `app/poll/[token]/actions.ts#getPoll`; den Admin-Link gibt `app/poll/[token]/page.tsx` nur für den erkannten Organisator aus |
| Grundliste des Wortfilters | Betreiber-Cookie (`lib/operator.ts#isOperator`) | `app/(standard)/betreiber/actions.ts#setGlobalWordAction` (ändern), `app/(standard)/betreiber/page.tsx` (anzeigen) |

Ruft ein Teilnehmer eine der Aktionen mit `requireOrganizer` direkt auf, bekommt er `FORBIDDEN`, bei einem unbekannten Token `NOT_FOUND`, und nichts wird geändert. Es gibt ein paar Abweichungen:
- `setSiteTitleAction` meldet eine zu lange Überschrift (über 60 Zeichen) schon vor der Rollenprüfung, ohne Log-Eintrag.
- Die Bild-Routen antworten mit 403 bzw. 404.
- `getPoll` lehnt nicht ab, sondern liefert die Organisator-Felder leer.
- Die Betreiber-Action antwortet ohne Betreiber-Cookie mit `FORBIDDEN`, ohne Log-Eintrag.

Danach greifen die Bremsen je IP-Adresse (`lib/limits.ts`).

Bewusst nicht an den Organisator gebunden ist die KI-Zusammenfassung (`app/poll/[token]/ai-summary-actions.ts#requestAiSummaryAction`). Jeder mit dem Link darf sie anstoßen.
- Die Kosten auf dem OpenAI-Schlüssel des Organisators deckelt die Grenze von 20 OpenAI-Durchläufen je Abstimmung in 24 Stunden (gleitend, fail-closed). Gezählt wird nur, wenn n8n ausfällt und der Ausweichweg wirklich startet.
- Anfragen über n8n bremst nur die Grenze je IP-Adresse (3 in 10 Minuten, fail-open).
- Gesperrte Teilnehmer bekommen die Zusammenfassung weiter über n8n. Den Ausweichweg über OpenAI lösen sie nicht aus, solange sie ihre Cookies behalten.

Die Ergebnis-Mail verschickt ein pg_cron-Job alle 2 Minuten. Dabei ruft die Datenbank die App auf, nicht umgekehrt:
- Der Job ruft `POST /api/cron/result-mails` auf (`supabase/migrations/0011_result_mail.sql#trigger_result_mails`). URL und Geheimnis liegen im Supabase Vault.
- Die Route vergleicht den Bearer-Wert zeitkonstant mit `RESULT_MAIL_CRON_SECRET` (`app/api/cron/result-mails/route.ts`).
- Die Mail geht nur an `polls.organizer_email` (`lib/result-mail-send.ts`).

## Datenbank-Schicht

- **RLS:** Für alle Tabellen im Schema `public` ist RLS eingeschaltet. Die Policies prüfen nur `private.is_app_request()`, also „trägt die Anfrage den App-Schlüssel?“, nicht „wer ist es?“. Die Tabellen im Schema `private` (`app_key`, `rate_limit_hits`, `help_index_key`) sind für `anon` und `authenticated` ganz gesperrt (`REVOKE ALL`) und nur über Funktionen erreichbar.
- **Nur mit dem Anon-Key:** Über die Datenbank-API gibt es dann keine App-Daten und keine Schreibzugriffe.
  - `match_help_chunks` und `help_index_ready` laufen mit den Rechten des Aufrufers, RLS greift also. Sie liefern keine Zeilen bzw. nur `false` (`supabase/migrations/0019_help_chunks.sql#match_help_chunks`, `supabase/migrations/0019_help_chunks.sql#help_index_ready`).
  - `consume_rate_limit`, `help_index_state` und `sync_help_chunks` laufen dagegen mit den Rechten des Eigentümers (security definer, an RLS vorbei) und sind für `anon` freigegeben. Sie prüfen den Schlüssel deshalb selbst und brechen ohne App- bzw. Index-Schlüssel mit `forbidden` (42501) ab (`supabase/migrations/0019_help_chunks.sql#consume_rate_limit`, `supabase/migrations/0019_help_chunks.sql#help_index_state`, `supabase/migrations/0019_help_chunks.sql#sync_help_chunks`).
- **Keine Rollen in der Datenbank:** Sie unterscheidet nicht zwischen Organisator und Teilnehmer. Wer den App-Schlüssel hat, darf in jeder Abstimmung alles, was die Policies erlauben: lesen, anlegen und löschen, bei `polls`, `poll_backgrounds`, `poll_logos` und `poll_ai_keys` auch ändern. Abstimmungen löscht nur der tägliche Cron-Job nach 6 Monaten (`supabase/migrations/0006_retention.sql#delete_expired_polls`). Eine Aktion zum Löschen einer Abstimmung gibt es nicht.
- **Geheimnisse im Ruhezustand:**
  - Admin-, App- und Index-Schlüssel stehen nur als SHA-256-Hash in der Datenbank (`polls.admin_key_hash`, `private.app_key`, `private.help_index_key`).
  - Der OpenAI-Schlüssel ist mit AES-256-GCM verschlüsselt und über die Abstimmungs-ID an die Abstimmung gebunden (`lib/ai-key-crypto.ts#encryptApiKey`). Der Master-Schlüssel liegt nur in Vercel (`AI_KEY_ENCRYPTION_KEYS`). Im Klartext stehen nur die letzten 4 Zeichen als Hinweis (`key_hint`).
  - URL und Geheimnis des Ergebnis-Mail-Crons liegen im Supabase Vault.

## Regeln für neue Aktionen

- Jede exportierte Server Action ist ein öffentlicher Endpunkt und lässt sich per POST direkt aufrufen, auch wenn die Oberfläche den Knopf nur dem Organisator zeigt. Darum prüft jede Action selbst.
- Bei einer Organisator-Aktion `requireOrganizer` aufrufen, bevor irgendetwas passiert.
- Bei einer schreibenden Teilnehmer-Aktion `checkWriteAccess` aufrufen.
- Jede übergebene ID an die Abstimmung binden, so wie es `app/poll/[token]/argument-actions.ts#optionBelongsToPoll` und die Moderation tun. Seit 016 tut das auch `saveVotesAction` (Punkt 1 unten).
- Server Actions vergleichen in Next.js den Origin- mit dem Host-Header (Schutz vor CSRF). Für Route Handler beschreibt die Doku diesen Schutz nicht. Die Bild-Routen (POST, DELETE) schützt nur SameSite=Lax des Admin-Cookies.

## Grenzen und offene Punkte

1. **Gefunden und seit 016 behoben: Stimmen über eine andere Abstimmung.** Jetzt übernimmt `saveVotesAction` nur noch IDs aus A (`lib/vote-visibility.ts#onlyOwnOptionIds`, mit Test). Die Beschreibung bleibt zur Nachvollziehbarkeit stehen: `app/poll/[token]/actions.ts#saveVotesAction` prüft „beendet“ und „gesperrt“ nur für die Abstimmung A aus der Adresse. Ob die angekreuzten Vorschlags-IDs zu A gehören, prüft sie nicht; mit den Vorschlägen von A abgeglichen wird nur beim Löschen.
   - **Die Datenbank fängt das auch nicht ab:** `votes` hat keine Spalte für die Abstimmung, und der Fremdschlüssel prüft nur, dass es den Vorschlag gibt (`supabase/migrations/0003_votes.sql`). RLS prüft nur den App-Schlüssel, Trigger gibt es keine.
   - **So geht es:** Die IDs einer Abstimmung B stehen in ihrer Seite (Wert der Checkboxen in `components/option-list.tsx`), auch nach dem Ende und für Gesperrte. Wer den Link von B hat, kann mit den Entwicklerwerkzeugen des Browsers über eine offene Abstimmung A in B abstimmen. A kann auch eine selbst angelegte Abstimmung sein. Das klappt auch, wenn B beendet ist oder er dort gesperrt ist.
   - **Folgen:** Die Stimme zählt im Ergebnis und in der Ergebnis-Mail von B. Über A lässt sie sich nicht zurücknehmen; der Organisator von B kann sie nur zusammen mit dem ganzen Vorschlag löschen.
   - **Abhilfe (umgesetzt in 016):** nur IDs aus A zulassen, wie es `optionBelongsToPoll` für Argumente schon tut, mit Test.
2. **Die Teilnehmer-Kennung ist nicht fälschungssicher** (bewusst, es gibt kein Login). Die Cookies sind weder signiert noch httpOnly. Wer sie löscht oder von Hand setzt, ist für die App eine neue Person:
   - Er umgeht Sperre und Limits.
   - Er kann mehrfach abstimmen.

   Über alle Kennungen hinweg bremst nur die Grenze je IP-Adresse (30 Schreibaktionen pro Minute). Eine Sperre ist eine Bremse, kein harter Schutz.
3. **Admin-Schlüssel:** Das Cookie ist httpOnly, trotzdem steht der Schlüssel für den Organisator in der Seite, denn er sieht seinen Admin-Link zum Kopieren. Außerdem steht der Schlüssel im Pfad des Admin-Links und damit im Browserverlauf. Einen Weg, den Schlüssel zu wechseln oder zu widerrufen, gibt es nicht. Wer den Link hat, bleibt Organisator dieser Abstimmung: Er sieht zum Beispiel die Mail-Adresse und kann die Hilfe mit dem OpenAI-Schlüssel des Organisators nutzen (höchstens 20 Fragen in 24 Stunden).
4. **Keine globalen Sicherheits-Header** wie CSP oder X-Frame-Options: `next.config.ts` setzt keine, und einen Proxy gibt es nicht. HSTS kommt von Vercel. Eigene Header setzen nur einzelne Routen:
   - Admin-Link und Betreiber-Zugang: `Referrer-Policy: no-referrer` und `Cache-Control: no-store`
   - die Bild-Routen: `X-Content-Type-Options: nosniff`

   Das Risiko ist klein: Die Cookies sind SameSite=Lax und gehen in einem fremden iframe nicht mit, und die App gibt Texte der Teilnehmer nie als HTML aus.
5. **Die Prüfung ist nicht zentral erzwungen:** Jede neue Aktion muss die Regeln oben selbst einhalten; Punkt 1 war genau so eine Lücke.
   - Die Unit-Tests decken die reinen Regeln ab (`lib/access-rules.ts`), nicht die Verdrahtung in den Actions.
   - Die Integrationstests sprechen die Datenbank direkt an, nicht die Actions.
6. **Alte Abstimmungen ohne Hash** (vor Feature 004; am 14.10.2026 noch 12 vom 22. und 23.09.2026) haben keinen Organisator: keine Moderation, kein Ende, keine Ergebnis-Mail, und die Limits für Teilnehmer gelten dort nicht. Die Löschung nach 6 Monaten entfernt die letzte nach dem 23.03.2027.
7. **Supabase Auth** nutzt die App nicht (`auth.users` ist leer). Ob neue Registrierungen abgeschaltet sind, lässt sich per SQL nicht prüfen. Das muss man im Supabase-Dashboard unter Authentication nachsehen.

# Phase 0 Research: Rechtliches – Impressum und Datenschutz

Keine offenen „NEEDS CLARIFICATION“: alle Angaben hat der Nutzer geliefert. Die folgenden Punkte halten die tatsächliche Verarbeitung fest, die die Datenschutzerklärung beschreiben muss (SC-002), und die technischen Entscheidungen.

## 1. Bestandsaufnahme der Verarbeitung (Grundlage der Datenschutzerklärung)

Im Code geprüft (Stand v1.3):

| Verarbeitung | Daten | Wo | Quelle im Code |
|---|---|---|---|
| Seitenaufruf | IP-Adresse, Zeitpunkt, URL, Browser-Kennung (Server-/Zugriffsprotokolle) | Vercel | Plattform |
| Namensabfrage | Anzeigename, zufällige Kennung (UUID) | Cookies `display_name_<Abstimmungs-Token>`, `client_id_<Abstimmungs-Token>`, `path=/`, `maxAge` 1 Jahr, `SameSite=Lax` | `lib/display-name.ts` |
| Abstimmung erstellen | Titel, Optionen, Name des Organisators (als Ersteller der Optionen) | Datenbank | `app/actions.ts` |
| Option/Argument hinzufügen | Text, Anzeigename, Kennung des Verfassers (Argumente) | Datenbank | `actions.ts`, `argument-actions.ts` |
| Abstimmen | Kennung + Anzeigename je Stimme | Datenbank (`votes.display_name`) | `saveVotesAction` |
| Zustimmen | Kennung je Zustimmung (kein Name) | Datenbank | `setAgreementAction` |
| Benachrichtigung | Name, Uhrzeit, Titel, Link → E-Mail an Betreiber | Resend → Postfach des Betreibers | `lib/notify.ts` |

**Nicht vorhanden** (im Code gesucht): Analyse-/Tracking-Dienste, Google Fonts oder andere extern geladene Schriften (Systemschriften, siehe `tailwind.config.ts`), eingebettete Drittinhalte, Werbung, Login. Bilder (`/images/…`, `/icon.jpg`) liegen auf der eigenen Domain.

## 2. Cookies ohne Einwilligung

**Decision**: Kein Cookie-Banner. Die Datenschutzerklärung beschreibt die beiden Cookies als technisch notwendig nach § 25 Abs. 2 Nr. 2 TDDDG.

**Rationale**: Die Cookies sind unbedingt erforderlich, um die vom Nutzer gewünschte Funktion (an einer Abstimmung mit Namen teilnehmen, eigene Stimmen/Argumente wiedererkennen) bereitzustellen; es gibt keine Analyse- oder Marketing-Cookies.

## 3. Rechtsgrundlagen

**Decision**: Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einer einfachen Abstimmung ohne Konto bzw. am sicheren Betrieb) für alle Verarbeitungen; die E-Mail-Benachrichtigung ebenfalls lit. f (Betreiber möchte wissen, wer teilnimmt, um die Abstimmung zu organisieren). Speicherung/Auslesen der Cookies: § 25 Abs. 2 Nr. 2 TDDDG.

**Alternatives considered**: lit. a (Einwilligung) – hätte ein Opt-in und Widerrufsmechanik erfordert, passt nicht zu freiwilliger, pseudonymer Teilnahme; lit. b (Vertrag) – bei einer unentgeltlichen privaten Abstimmung ohne Konto nicht naheliegend.

## 4. Drittlandübermittlung

**Decision**: Nennung je Dienstleister: Vercel Inc. (USA; Verarbeitung künftig in Frankfurt am Main), Supabase Inc. (USA; Speicherort London, UK – Angemessenheitsbeschluss der EU-Kommission für das Vereinigte Königreich), Resend (USA). Für Übermittlungen in die USA: EU-U.S. Data Privacy Framework, soweit der Anbieter zertifiziert ist, sonst EU-Standardvertragsklauseln (Art. 46 DSGVO).

**Rationale**: Die Zertifizierungsstatus einzelner Anbieter können sich ändern; die Formulierung bleibt korrekt, ohne einen Status zu behaupten, der nicht geprüft ist. Der Betreiber muss die Auftragsverarbeitungsverträge der Anbieter abschließen (Assumption der Spec).

## 5. Aufsichtsbehörde

**Decision**: Bayerisches Landesamt für Datenschutzaufsicht (BayLDA), Promenade 18, 91522 Ansbach – zuständig für nicht-öffentliche Stellen einschließlich Privatpersonen in Bayern.

## 6. Automatische Löschung

**Decision**: `pg_cron` in Supabase; Funktion `public.delete_expired_polls()` löscht `polls where created_at < now() - interval '6 months'` und liefert die Anzahl; täglicher Job `delete-expired-polls` um 03:15 UTC. Die Fremdschlüssel mit `on delete cascade` (options → votes, arguments → argument_agreements) entfernen alle abhängigen Daten. `execute` auf die Funktion wird `public`, `anon` und `authenticated` entzogen, damit sie nicht über die öffentliche REST-Schnittstelle aufrufbar ist.

**Rationale**: Läuft in der Datenbank selbst, ohne Secret, ohne zusätzlichen Dienst und unabhängig davon, ob die App aufgerufen wird. Das Kriterium „Alter“ holt ausgefallene Läufe automatisch nach (FR-018). Die Funktion ist einzeln testbar.

**Alternatives considered**: Vercel Cron → API-Route – braucht ein Secret und Schreibrechte, die der Anon-Key nicht hat (keine Delete-Policy auf `polls`); Löschung beim Seitenaufruf – unzuverlässig, wenn niemand die App öffnet.

## 7. Region Frankfurt

**Decision**: `vercel.json` mit `"regions": ["fra1"]` (im Repo versioniert, auf Hobby ist genau eine Region erlaubt).

**Rationale**: Nachvollziehbar im Code statt nur in den Projekteinstellungen; Frankfurt ist EU und liegt nahe an London (Datenbank).

**Alternatives considered**: `lhr1` (London) – noch näher an der Datenbank, aber außerhalb der EU; der Nutzer hat Frankfurt gewählt.

## 8. Eine Quelle für Betreiberangaben

**Decision**: `lib/legal.ts` exportiert Betreiber (Name, Straße, PLZ/Ort, E-Mail), Speicherdauer in Monaten, Cookie-Laufzeit, Aufsichtsbehörde und das „Stand“-Datum; Impressum, Datenschutz, Hinweise und die Löschfrist-Angabe nutzen diese Werte.

**Rationale**: Verhindert widersprüchliche Angaben (FR-005: identisch mit Impressum).

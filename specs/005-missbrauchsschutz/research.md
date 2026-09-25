# Research: Missbrauchsschutz

## 1. Wie erkennt die Datenbank Anfragen der App? (Schloss)

**Decision**: Der Server schickt bei jeder Supabase-Anfrage den Kopfeintrag `x-app-db-key` mit einem geheimen Schlüssel (Umgebungsvariable `APP_DB_KEY`, 32 Zufallsbytes base64url). Die RLS-Policies aller fünf Tabellen verlangen `(select private.is_app_request())`. Die Funktion vergleicht `sha256(header)` mit dem Fingerabdruck in `private.app_key`.

**Rationale**: Vorab mit einer temporären Funktion geprüft (2026-09-25): PostgREST reicht eigene Kopfeinträge über `current_setting('request.headers')` bis in die Datenbank durch, ohne Kopfeintrag steht dort nichts. Damit bleibt der bestehende Code (Inserts, Deletes, Selects über `supabase-js`) unverändert, es ändern sich nur die Policies und der Client bekommt einen globalen Header. Der Browser nutzt Supabase nirgends direkt (`lib/supabase/client.ts` ist unbenutzt), daher kann auch das Lesen gesperrt werden.

**Alternatives considered**:
- Service-Role-/Secret-Key von Supabase auf dem Server: Neue Secret Keys lassen sich nur im Supabase-Dashboard anlegen, per MCP nicht abrufbar. Das wäre ein manueller Schritt für den Nutzer, und dieser Schlüssel umgeht RLS vollständig.
- Alle Schreibwege als `security definer`-RPC-Funktionen: großer Umbau jeder Action, gleiche Schutzwirkung.

## 2. Wo wird gezählt? (Bremse)

**Decision**: In der Datenbank: Tabelle `private.rate_limit_hits` und Funktion `public.consume_rate_limit(bucket, subject, limit, window_seconds)` (`security definer`). Sie verlangt ebenfalls den App-Schlüssel, nimmt einen Transaktions-Advisory-Lock je `bucket:subject`, löscht abgelaufene Treffer dieses Schlüssels, zählt und fügt nur unter der Grenze einen Treffer ein. Rückgabe `true` = erlaubt.

**Rationale**: Vercel-Funktionen laufen in mehreren Instanzen ohne gemeinsamen Speicher; eine Zählung im Arbeitsspeicher wäre wirkungslos. Die Datenbank ist ohnehin da, der Lock macht die Zählung atomar (FR-007). Keine neuen Dienste oder Kosten.

**Alternatives considered**: Vercel Firewall Rate Limiting – je nach Tarif begrenzt/kostenpflichtig, außerhalb des Repos konfiguriert und nicht fachlich unterscheidbar (Abstimmung vs. Eintrag). Upstash Redis – zusätzlicher Dienst.

## 3. IP-Adresse und Datenschutz

**Decision**: IP aus `x-real-ip`, sonst erster Eintrag von `x-forwarded-for`, sonst `"unbekannt"`. Gespeichert wird nur `HMAC-SHA256(APP_DB_KEY, ip)` als 64 Hex-Zeichen (`subject`). Aufräumen: bei jedem Aufruf für den eigenen Schlüssel, zusätzlich stündlich per pg_cron alles älter als 1 Stunde (→ spätestens nach 2 Stunden weg, FR-012).

**Rationale**: Vercel setzt beide Kopfeinträge selbst und überschreibt Angaben des Clients. Ein HMAC mit geheimem Schlüssel verhindert, dass man die ~4 Mrd. IPv4-Adressen einfach durchprobiert, wie es bei einem bloßen Hash ginge.

## 4. Verhalten bei Fehlern

**Decision**: Fehler der Zählfunktion → Aktion zulassen, `console.error` (FR-009). Fehlt `APP_DB_KEY` → keine Zählung (lokal ohne Schlüssel) und ein einmaliger Fehler im Log; mit aktivem Schloss schlagen dann ohnehin alle Datenbankzugriffe fehl.

**Rationale**: Die Bremse ist eine zusätzliche Schutzschicht und darf die App nicht lahmlegen. Das Schloss ist die harte Grenze.

## 5. Einführung ohne Ausfall

**Decision**: Zwei Migrationen. `0008_app_key_rate_limit.sql` (additiv: Schema `private`, Schlüssel-Tabelle, Funktionen, Zähl-Tabelle, Cron-Job; Policies unverändert) → Fingerabdruck per SQL eintragen (nicht im Repo) → `APP_DB_KEY` in Vercel und `.env.local` → Code veröffentlichen und prüfen → `0009_lock_api.sql` (Policies ersetzen). Für den Notfall liegt das Zurücksetzen der Policies als Abschnitt in quickstart.md.

**Rationale**: Der alte Code funktioniert mit 0008, der neue Code funktioniert mit und ohne 0009. Nur 0009 kann etwas aussperren; das geschieht erst, wenn der neue Code nachweislich läuft.

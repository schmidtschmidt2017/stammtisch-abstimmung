# Research: Organisator-Rechte und Limits für Mitglieder

Alle Punkte aus der Spec sind mit dem Nutzer geklärt; hier stehen die technischen Entscheidungen.

## 1. Admin-Schlüssel: Erzeugung und Speicherung

**Decision**: 32 zufällige Bytes (`crypto.randomBytes`), base64url-kodiert (43 Zeichen). In `polls.admin_key_hash` steht nur der SHA-256-Hash (64 Hex-Zeichen).

**Rationale**: `polls` ist per RLS für den öffentlichen Anon-Key lesbar (`polls_select_all`, 001 research.md Punkt 5), und der Anon-Key steckt im Browser-Bundle. Ein Klartext-Schlüssel in der Tabelle wäre für jeden abrufbar (FR-002, SC-004). Bei 256 Bit Zufall reicht ein schneller Hash ohne Salt: Raten oder Umkehren ist aussichtslos, ein langsamer Passwort-Hash (bcrypt/argon2) brächte hier nichts und eine neue Abhängigkeit.

**Alternatives considered**:
- Klartext in einer eigenen Tabelle ohne Select-Policy: Die Server Actions nutzen denselben Anon-Key, sie könnten ihn dann selbst nicht lesen. Ein Service-Role-Key wäre eine neue, sensible Konfiguration.
- Spaltenrechte (`revoke select (admin_key_hash)`): scheitert am selben Punkt, weil der Server mit dem Anon-Key liest.
- Signierter Cookie (HMAC mit Server-Geheimnis) statt Hash in der DB: bräuchte ein neues Secret in Vercel, und der Admin-Link ließe sich nach dem Erstellen nicht erneut anzeigen.

## 2. Organisator-Vermerk im Browser

**Decision**: Cookie `admin_<pollToken>` mit dem **Klartext-Schlüssel**, `httpOnly`, `secure` in Production, `sameSite=lax`, `path=/`, Laufzeit 1 Jahr (wie die anderen Cookies, 003). Jeder Seitenaufruf und jede Action prüft `sha256(cookie) == polls.admin_key_hash` mit `timingSafeEqual` (FR-006).

**Rationale**: Mit dem Klartext im Cookie kann die Seite den Admin-Link auf jedem Organisator-Gerät erneut anzeigen (Edge Case "Admin-Link verloren"), ohne ihn in der DB zu speichern. `httpOnly` hält ihn von Skripten fern. Ein bloßes Flag (`admin=1`) wäre fälschbar.

**Alternatives considered**: Flag-Cookie – fälschbar. Status an die `client_id` in der DB binden – bräuchte eine neue Tabelle und hilft nicht auf dem zweiten Gerät.

## 3. Admin-Link öffnen

**Decision**: Route Handler `GET /poll/[token]/admin/[key]`. Gültig → Cookie setzen, `303` auf `/poll/[token]`. Ungültiger Schlüssel oder Abstimmung ohne `admin_key_hash` → `303` auf `/poll/[token]?admin=ungueltig`; die Abstimmungsseite zeigt dann "Dieser Admin-Link ist ungültig." (FR-005). Unbekannter Token → `303` auf `/poll/[token]`, dort erscheint wie bisher "Abstimmung nicht gefunden".

**Rationale**: Server Components dürfen keine Cookies setzen, Route Handler schon. Die sofortige Weiterleitung entfernt den Schlüssel aus der Adresszeile (FR-004). Weil unter der Admin-URL keine Seite gerendert wird, geht er auch nicht als Referrer an Dritte. Eine Messenger-Link-Vorschau setzt den Cookie nur beim Vorschau-Dienst selbst.

**Alternatives considered**: Query-Parameter am Teilnahme-Link (`?admin=…`) – der Schlüssel bliebe in der Adresszeile und in Server-Logs mit derselben URL wie der Teilnahme-Link, und Verwechslungsgefahr beim Teilen.

## 4. Durchsetzung der Limits

**Decision**: In den Server Actions `addOptionAction` und `addArgumentAction`: Rolle bestimmen (Organisator / Mitglied / ohne Organisator), bei "Mitglied" vor dem Insert zählen:
- Vorschläge: `count(options where poll_id = ? and created_by_client_id = ?)` ≥ 8 → `OPTION_LIMIT_REACHED`
- Argumente: `count(arguments where option_id = ? and created_by_client_id = ? and side = ?)` ≥ 10 → `ARGUMENT_LIMIT_REACHED`

Neue Vorschläge speichern dafür `options.created_by_client_id` (neue, nullable Spalte). Startvorschläge bleiben `null` und zählen nie (FR-010).

**Rationale**: Folgt dem bestehenden Muster "fachliche Regeln in den Server Actions" (002 research.md Punkt 7). Eine DB-Trigger-Lösung brächte keinen echten Schutz: Wer die App umgeht, kann bei offenem Insert ohnehin eine beliebige `client_id` mitschicken. Das Gegenmittel dafür ist Rate-Limiting (F4).

**Alternatives considered**: Zählen und Einfügen atomar in einer SQL-Funktion mit Advisory-Lock – schließt die Doppel-Tab-Lücke (höchstens +1, siehe Spec Assumptions), ist aber für eine kooperative Gruppe zu viel Aufwand.

## 5. Anzeige der verbleibenden Beiträge

**Decision**: `getPoll` liefert zusätzlich `viewer = { isOrganizer, limitsApply, ownOptionCount }`. Die verbleibenden Argumente berechnet `ArgumentPanel` selbst aus seiner lokalen Liste (`isMine && side`). So stimmen sie sofort nach eigenem Schreiben oder Löschen, ohne Neuladen (FR-017), und ohne zusätzliche Server-Abfrage.

**Rationale**: Die Argumentliste ist schon clientseitig vorhanden und wird optimistisch gepflegt (002). Für Vorschläge gibt es keine lokale Liste; dort reicht der Stand nach dem ohnehin erfolgenden `revalidatePath`.

## 6. Vorschlags-Formular: Text bei Fehler erhalten

**Decision**: `OptionAddForm` nutzt `onSubmit` + `startTransition(formAction)` mit kontrolliertem Eingabefeld statt `<form action>`; bei Erfolg (`state.ok`) wird das Feld geleert.

**Rationale**: `<form action>` setzt das Formular in React 19 nach jeder Action zurück. Dann ginge der Text auch bei der Limit-Meldung verloren (FR-018). Das Muster ist dasselbe wie in `option-list.tsx`.

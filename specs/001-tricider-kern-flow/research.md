# Phase 0 Research: Tricider Clone – Kern-Flow

## 1. Teilnahme ohne Login: Zugriffskontrolle

**Decision**: Zugriff über einen zufälligen, nicht sequenziellen Token pro Poll (z. B. UUID v4) als Teil der URL (`/poll/[token]`). Kein Benutzerkonto; Identität eines Teilnehmers wird über einen im Browser gespeicherten Anzeigenamen (Cookie oder LocalStorage) plus einen zusätzlichen anonymen Client-Identifier (z. B. zufällige Client-ID im selben Cookie) abgebildet, damit Stimmen dem "Gerät" zugeordnet werden können.

**Rationale**: Erfüllt FR-004/FR-005 (kein Login, zufälliges Token) ohne zusätzliche Auth-Infrastruktur. UUID v4 ist in Postgres nativ unterstützt (`gen_random_uuid()` via `pgcrypto`/`pgcrypto`-Extension bzw. `uuid-ossp`).

**Alternatives considered**:
- Kurze Base62-Zufallsstrings (à la URL-Shortener) – lesbarer, aber zusätzliche Kollisions-/Bibliotheksabhängigkeit nötig; UUID reicht für den MVP-Umfang.
- Supabase Auth mit "Anonymous Sign-in" – würde eine echte Session pro Client erzeugen und RLS über `auth.uid()` vereinfachen, ist aber mehr Infrastruktur als für den Kern-Flow nötig. Bleibt als Option für spätere Härtung (siehe Assumptions in spec.md) vermerkt, aber für diesen Plan nicht gewählt.

## 2. Anzeigename-Persistenz

**Decision**: Anzeigename + anonyme Client-ID werden pro Poll in einem Cookie gespeichert (`display_name_<pollToken>`), das beim ersten Besuch gesetzt wird (FR-006/FR-007).

**Rationale**: Cookies funktionieren zuverlässig serverseitig (Server Components/Server Actions können sie lesen), decken die Assumption "Hosting-Umgebung unterstützt Cookies zuverlässig" aus der Spec ab.

**Alternatives considered**: LocalStorage – nur clientseitig lesbar, würde zusätzliche Client-Server-Roundtrips für Server Actions erschweren. Cookie ist die pragmatischere Wahl für Next.js Server Actions.

## 3. Mehrfachauswahl & Stimme entfernen

**Decision**: Tabelle `votes` mit Unique Constraint auf (`option_id`, `client_id`). Abstimmen = Insert, Stimme entfernen = Delete der entsprechenden Zeile. Mehrere Optionen gleichzeitig wählbar, da pro Option ein eigener Datensatz existiert (FR-011/FR-012).

**Rationale**: Einfachstes Datenmodell, das Mehrfachauswahl und Rücknahme direkt über Standard-SQL-Operationen abbildet, ohne Statusfeld/Toggle-Logik.

**Alternatives considered**: Ein JSON-Array von Options-IDs pro Teilnehmer – schwerer mit RLS/Constraints abzusichern und schwerer zu aggregieren (COUNT) fürs Ranking.

## 4. Ranking-Berechnung

**Decision**: Ranking wird zur Laufzeit per SQL-Aggregation (`COUNT(votes)` gruppiert nach `option_id`, `ORDER BY count DESC`) berechnet, keine denormalisierte Zählerspalte (FR-013).

**Rationale**: Bei ~130 Nutzern und wenigen Optionen ist die Aggregation performant genug (kein Skalierungsproblem); vermeidet Inkonsistenzen zwischen Zählerspalte und tatsächlichen `votes`-Zeilen.

**Alternatives considered**: Trigger-gepflegte `vote_count`-Spalte auf `options` – schnellere Reads, aber zusätzliche Komplexität (Trigger-Wartung) für den erwarteten Datenumfang nicht gerechtfertigt.

## 5. Zugriffssteuerung in der Datenbank (RLS)

**Decision**: Row Level Security aktiviert auf `polls`, `options`, `votes`. Lesezugriff (`SELECT`) für alle (`using (true)`), da der Token selbst die Zugriffsbeschränkung darstellt (Security-by-obscurity über das Token, kein feingranulares Berechtigungsmodell nötig). Schreibzugriff (`INSERT`/`DELETE`) ebenfalls offen für anonyme Requests, aber ausschließlich über serverseitige Server Actions mit Validierung (Titel-/Optionslänge, Rate-Basics), nicht direkt vom Client aus.

**Rationale**: Entspricht FR-017 (kein zwingender Drittdienst) und der Assumption "kein böswilliger Missbrauch in der ersten Testphase erwartet" – ein volles Berechtigungsmodell wäre Overengineering für 130 kooperative Testnutzer.

**Alternatives considered**: RLS-Policies, die Schreibzugriff an eine `client_id` aus einem JWT/Anonymous-Auth-Token binden – robuster, aber erfordert Supabase Anonymous Auth, was für den Kern-Flow als zusätzliche Komplexität bewusst zurückgestellt wird.

## 6. Testing-Strategie

**Decision**: Jest für Unit-Tests (z. B. Token-Generator, Validierungsfunktionen für Titel/Optionstext) und Integrationstests gegen eine lokale/Test-Supabase-Instanz (via Docker, `supabase start` oder Testcontainer-Ansatz).

**Rationale**: Entspricht der in `TECH_STACK.md` getroffenen Entscheidung ("Additional Tool: Docker, Jest").

**Alternatives considered**: Playwright/Cypress für echte E2E-Tests – sinnvolle spätere Ergänzung, aber nicht Teil dieses Kern-Flow-Plans; `quickstart.md` deckt die manuelle End-to-End-Validierung ab.

---

Alle ursprünglich offenen Punkte sind damit entschieden; keine verbleibenden [NEEDS CLARIFICATION]-Marker.

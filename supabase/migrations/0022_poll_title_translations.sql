-- Uebersetzte Hauptfrage je Sprache (specs/019-titel-uebersetzen).
-- Form: { "en": { "source": "<gefilterter Titel>", "text": "<Uebersetzung>" }, ... }
-- "source" haelt fest, aus welchem Text uebersetzt wurde: aendert sich der
-- (gefilterte) Titel, wird neu uebersetzt. Wird mit der Abstimmung geloescht.
-- Rein additiv: der bisherige Code liest die Spalte nicht.

alter table polls add column if not exists title_translations jsonb not null default '{}'::jsonb;

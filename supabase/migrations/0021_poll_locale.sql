-- Sprache des Organisators fuer die Ergebnis-Mail (specs/018-sprachumschaltung, FR-007).
-- Gesetzt beim Erstellen und beim Speichern der E-Mail-Adresse. Bestehende
-- Abstimmungen bekommen 'de' - so wie ihre Mails bisher geschrieben wurden.
-- Rein additiv: der bisherige Code liest die Spalte nicht und laeuft weiter.

alter table polls add column if not exists locale text not null default 'de';
alter table polls drop constraint if exists polls_locale_check;
alter table polls add constraint polls_locale_check check (locale in ('de', 'en', 'es', 'fr'));

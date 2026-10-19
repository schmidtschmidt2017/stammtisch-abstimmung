-- Geheime oder offene Abstimmung (specs/016-geheim-offen).
-- Bestehende Abstimmungen bleiben geheim (dort wurde unter dieser Annahme
-- abgestimmt): die Spalte kommt mit Standard 'secret' und fuellt so alle
-- vorhandenen Zeilen. Danach ist der Standard fuer neue Zeilen 'open'.
-- Rein additiv: der bisherige Code liest die Spalte nicht und laeuft weiter.

alter table polls add column if not exists vote_visibility text not null default 'secret';
alter table polls drop constraint if exists polls_vote_visibility_check;
alter table polls add constraint polls_vote_visibility_check check (vote_visibility in ('secret', 'open'));
alter table polls alter column vote_visibility set default 'open';

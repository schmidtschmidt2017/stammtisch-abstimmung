-- 022: vordefiniertes Hintergrundbild je Abstimmung (null = kein Bild).
-- Ein eigenes Bild in poll_backgrounds hat Vorrang; die App haelt beides exklusiv.
alter table polls add column if not exists background_preset text;
alter table polls drop constraint if exists polls_background_preset_check;
alter table polls add constraint polls_background_preset_check
  check (background_preset is null or background_preset in ('abendrot', 'wald', 'lichter', 'wellen'));

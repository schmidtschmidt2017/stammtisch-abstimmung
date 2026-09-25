-- Organisator-Rechte und Limits fuer Mitglieder.
-- Siehe specs/004-organisator-limits/data-model.md.
-- Rein additiv und nullable: der bisherige Code laeuft damit unveraendert.

-- SHA-256 des Admin-Schluessels. Nur der Hash, weil polls fuer den Anon-Key
-- lesbar ist (research.md Punkt 1). null = Abstimmung vor 004 angelegt, dort
-- gibt es keinen Organisator und keine Limits.
alter table polls add column if not exists admin_key_hash text;

alter table polls drop constraint if exists polls_admin_key_hash_format;
alter table polls add constraint polls_admin_key_hash_format check (
  admin_key_hash ~ '^[0-9a-f]{64}$'
);

-- Teilnehmer-Identitaet der Person, die den Vorschlag ergaenzt hat.
-- null bei Startvorschlaegen und bei Vorschlaegen vor 004 (zaehlen nie).
alter table options add column if not exists created_by_client_id uuid;

-- Fuer das Zaehlen eigener Vorschlaege bzw. Argumente je Seite.
create index if not exists options_poll_client_idx
  on options (poll_id, created_by_client_id);
create index if not exists arguments_option_client_side_idx
  on arguments (option_id, created_by_client_id, side);

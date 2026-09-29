-- Moderation durch den Organisator (specs/009-teilen-moderation).

-- Gesperrte Teilnehmer je Abstimmung, erkannt an der Browser-Kennung.
-- display_name nur zur Anzeige in der Gesperrten-Liste des Organisators.
create table if not exists poll_blocks (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references polls (id) on delete cascade,
  client_id uuid not null,
  display_name text not null,
  created_at timestamptz not null default now(),
  constraint poll_blocks_poll_client_unique unique (poll_id, client_id)
);

alter table poll_blocks enable row level security;
drop policy if exists "poll_blocks_select_app" on poll_blocks;
drop policy if exists "poll_blocks_insert_app" on poll_blocks;
drop policy if exists "poll_blocks_delete_app" on poll_blocks;
create policy "poll_blocks_select_app" on poll_blocks for select using ((select private.is_app_request()));
create policy "poll_blocks_insert_app" on poll_blocks for insert with check ((select private.is_app_request()));
create policy "poll_blocks_delete_app" on poll_blocks for delete using ((select private.is_app_request()));

-- Vorschlaege loeschen (Organisator); Stimmen und Argumente fallen per
-- Cascade mit weg. Wer loeschen darf, prueft die Server Action.
drop policy if exists "options_delete_app" on options;
create policy "options_delete_app" on options for delete using ((select private.is_app_request()));

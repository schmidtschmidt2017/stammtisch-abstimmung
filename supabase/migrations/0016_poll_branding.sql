-- Eigene Ueberschrift und eigenes Logo je Abstimmung (specs/012-eigene-kopfzeile).
-- site_title null = Standard "Stammtisch-Abstimmung"; Logo wie das
-- Hintergrundbild als Base64 (JPG/PNG/WebP, hoechstens 1 MB).

alter table polls add column if not exists site_title text;
alter table polls drop constraint if exists polls_site_title_length;
alter table polls add constraint polls_site_title_length check (site_title is null or char_length(site_title) between 1 and 60);

create table if not exists poll_logos (
  poll_id uuid primary key references polls (id) on delete cascade,
  mime text not null,
  data text not null,
  bytes integer not null,
  updated_at timestamptz not null default now(),
  constraint poll_logos_mime check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  constraint poll_logos_size check (bytes between 1 and 1000000)
);

alter table poll_logos enable row level security;
drop policy if exists "poll_logos_select_app" on poll_logos;
drop policy if exists "poll_logos_insert_app" on poll_logos;
drop policy if exists "poll_logos_update_app" on poll_logos;
drop policy if exists "poll_logos_delete_app" on poll_logos;
create policy "poll_logos_select_app" on poll_logos for select using ((select private.is_app_request()));
create policy "poll_logos_insert_app" on poll_logos for insert with check ((select private.is_app_request()));
create policy "poll_logos_update_app" on poll_logos for update using ((select private.is_app_request())) with check ((select private.is_app_request()));
create policy "poll_logos_delete_app" on poll_logos for delete using ((select private.is_app_request()));

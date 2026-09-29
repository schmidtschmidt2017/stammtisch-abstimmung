-- Eigenes Hintergrundbild je Abstimmung (specs/011-hintergrundbild).
-- Base64 (JPG/PNG/WebP, hoechstens 1 MB), mit der Abstimmung geloescht.

create table if not exists poll_backgrounds (
  poll_id uuid primary key references polls (id) on delete cascade,
  mime text not null,
  data text not null,
  bytes integer not null,
  updated_at timestamptz not null default now(),
  constraint poll_backgrounds_mime check (mime in ('image/jpeg', 'image/png', 'image/webp')),
  constraint poll_backgrounds_size check (bytes between 1 and 1000000)
);

alter table poll_backgrounds enable row level security;
drop policy if exists "poll_backgrounds_select_app" on poll_backgrounds;
drop policy if exists "poll_backgrounds_insert_app" on poll_backgrounds;
drop policy if exists "poll_backgrounds_update_app" on poll_backgrounds;
drop policy if exists "poll_backgrounds_delete_app" on poll_backgrounds;
create policy "poll_backgrounds_select_app" on poll_backgrounds for select using ((select private.is_app_request()));
create policy "poll_backgrounds_insert_app" on poll_backgrounds for insert with check ((select private.is_app_request()));
create policy "poll_backgrounds_update_app" on poll_backgrounds for update using ((select private.is_app_request())) with check ((select private.is_app_request()));
create policy "poll_backgrounds_delete_app" on poll_backgrounds for delete using ((select private.is_app_request()));

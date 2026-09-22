create table if not exists options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references polls (id) on delete cascade,
  text text not null,
  created_by_name text not null,
  created_at timestamptz not null default now(),
  constraint options_text_not_blank check (char_length(trim(text)) > 0)
);

create index if not exists options_poll_id_idx on options (poll_id);

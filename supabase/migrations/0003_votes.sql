create table if not exists votes (
  id uuid primary key default gen_random_uuid(),
  option_id uuid not null references options (id) on delete cascade,
  client_id uuid not null,
  display_name text not null,
  created_at timestamptz not null default now(),
  constraint votes_option_client_unique unique (option_id, client_id)
);

create index if not exists votes_option_id_idx on votes (option_id);

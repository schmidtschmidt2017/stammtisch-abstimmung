-- Pro- und Contra-Argumente zu Optionen und Zustimmungen dazu.
-- Siehe specs/002-pro-contra-argumente/data-model.md.

create table if not exists arguments (
  id uuid primary key default gen_random_uuid(),
  option_id uuid not null references options (id) on delete cascade,
  side text not null,
  text text not null,
  created_by_name text not null,
  created_by_client_id uuid not null,
  created_at timestamptz not null default now(),
  constraint arguments_side_valid check (side in ('pro', 'contra')),
  constraint arguments_text_length check (
    char_length(trim(text)) between 1 and 300
  )
);

create index if not exists arguments_option_id_idx on arguments (option_id);

create table if not exists argument_agreements (
  id uuid primary key default gen_random_uuid(),
  argument_id uuid not null references arguments (id) on delete cascade,
  client_id uuid not null,
  created_at timestamptz not null default now(),
  -- Hoechstens eine Zustimmung je Teilnehmer und Argument (FR-014); der
  -- Index dazu deckt auch Abfragen nach argument_id ab.
  constraint argument_agreements_argument_client_unique unique (argument_id, client_id)
);

-- Row Level Security nach dem Muster aus 0004_rls.sql: Lesen/Schreiben fuer
-- den Anon-Key offen, die fachlichen Regeln (Name gesetzt, gehoert zur
-- Abstimmung, nur eigene Argumente loeschen) setzen die Server Actions durch.
-- Bekanntes Restrisiko: specs/002-pro-contra-argumente/research.md Punkt 7.

alter table arguments enable row level security;
alter table argument_agreements enable row level security;

create policy "arguments_select_all" on arguments for select using (true);
create policy "arguments_insert_all" on arguments for insert with check (true);
create policy "arguments_delete_all" on arguments for delete using (true);

create policy "argument_agreements_select_all" on argument_agreements for select using (true);
create policy "argument_agreements_insert_all" on argument_agreements for insert with check (true);
create policy "argument_agreements_delete_all" on argument_agreements for delete using (true);

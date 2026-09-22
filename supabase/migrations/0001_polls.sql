create extension if not exists "pgcrypto";

create table if not exists polls (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),
  title text not null,
  created_at timestamptz not null default now(),
  constraint polls_title_length check (
    char_length(trim(title)) between 3 and 120
  )
);

-- Wortfilter (specs/008-wortfilter). poll_id null = Grundliste fuer alle
-- Abstimmungen (pflegt der Betreiber), sonst Ergaenzung einer Abstimmung
-- (pflegt deren Organisator). normalized dient nur gegen Dubletten.

create table if not exists censor_words (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid references polls (id) on delete cascade,
  word text not null,
  normalized text not null,
  created_at timestamptz not null default now(),
  constraint censor_words_length check (char_length(trim(word)) between 2 and 40)
);

create unique index if not exists censor_words_unique_idx
  on censor_words (coalesce(poll_id, '00000000-0000-0000-0000-000000000000'::uuid), normalized);
create index if not exists censor_words_poll_idx on censor_words (poll_id);

-- Wie alle Tabellen seit 0009: nur Anfragen der App.
alter table censor_words enable row level security;
drop policy if exists "censor_words_select_app" on censor_words;
drop policy if exists "censor_words_insert_app" on censor_words;
drop policy if exists "censor_words_delete_app" on censor_words;
create policy "censor_words_select_app" on censor_words for select using ((select private.is_app_request()));
create policy "censor_words_insert_app" on censor_words for insert with check ((select private.is_app_request()));
create policy "censor_words_delete_app" on censor_words for delete using ((select private.is_app_request()));

-- Grundliste: nur eindeutige Schimpfwoerter, damit harmlose Woerter nicht
-- getroffen werden (nicht "arsch" wegen "Barsch", nicht "dick", nicht
-- "cock" wegen "Cocktail"). normalized wie lib/censor.ts normalizeWord.
insert into censor_words (poll_id, word, normalized)
select null, w, lower(replace(replace(replace(replace(w, 'ß', 'ss'), 'ä', 'ae'), 'ö', 'oe'), 'ü', 'ue'))
from unnest(array[
  -- Deutsch
  'scheiße', 'arschloch', 'arschgeige', 'fotze', 'wichser', 'wixer', 'wichsen',
  'hurensohn', 'hurenbock', 'schlampe', 'fick', 'missgeburt', 'spast',
  'schwuchtel', 'neger', 'kanake', 'kanacke', 'drecksau', 'kacke', 'pisser',
  'bastard', 'pimmel', 'schwanzlutscher', 'fresse halten',
  -- Englisch
  'fuck', 'shit', 'bitch', 'asshole', 'cunt', 'motherfucker', 'whore', 'slut',
  'nigger', 'nigga', 'faggot', 'retard', 'wanker', 'twat', 'dickhead'
]) as w
on conflict do nothing;

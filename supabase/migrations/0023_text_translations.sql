-- Uebersetzte Texte der Teilnehmer je Sprache (specs/021-alles-uebersetzen):
-- Hauptfrage, eigene Ueberschrift, Vorschlaege, Argumente. Schluessel ist der
-- SHA-256 des gefilterten Originaltexts - aendert sich der Text oder der
-- Wortfilter, wird neu uebersetzt. Wird mit der Abstimmung geloescht.
-- Loest polls.title_translations (0022) ab; die Spalte bleibt vorerst stehen,
-- damit die laufende Version beim Einspielen nicht scheitert.

create table if not exists text_translations (
  poll_id uuid not null references polls (id) on delete cascade,
  locale text not null,
  source_hash text not null,
  text text not null,
  created_at timestamptz not null default now(),
  primary key (poll_id, locale, source_hash),
  constraint text_translations_locale check (locale in ('de', 'en', 'es', 'fr')),
  constraint text_translations_hash check (source_hash ~ '^[0-9a-f]{64}$'),
  constraint text_translations_length check (char_length(text) between 1 and 2000)
);

alter table text_translations enable row level security;
drop policy if exists "text_translations_select_app" on text_translations;
drop policy if exists "text_translations_insert_app" on text_translations;
create policy "text_translations_select_app" on text_translations for select using ((select private.is_app_request()));
create policy "text_translations_insert_app" on text_translations for insert with check ((select private.is_app_request()));

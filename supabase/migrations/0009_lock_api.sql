-- Missbrauchsschutz, Teil 2: das Schloss (specs/005-missbrauchsschutz).
-- Ersetzt die offenen Policies aus 0004_rls.sql und 0005_arguments.sql:
-- Lesen und Schreiben nur noch mit dem App-Schluessel (FR-001).
-- ERST anwenden, wenn der Code mit dem Header x-app-db-key live ist.
-- Notfall-Rueckweg: quickstart.md.

drop policy if exists "polls_select_all" on polls;
drop policy if exists "polls_insert_all" on polls;
drop policy if exists "options_select_all" on options;
drop policy if exists "options_insert_all" on options;
drop policy if exists "votes_select_all" on votes;
drop policy if exists "votes_insert_all" on votes;
drop policy if exists "votes_delete_all" on votes;
drop policy if exists "arguments_select_all" on arguments;
drop policy if exists "arguments_insert_all" on arguments;
drop policy if exists "arguments_delete_all" on arguments;
drop policy if exists "argument_agreements_select_all" on argument_agreements;
drop policy if exists "argument_agreements_insert_all" on argument_agreements;
drop policy if exists "argument_agreements_delete_all" on argument_agreements;

-- (select ...) statt direktem Aufruf: Postgres wertet die Funktion dann nur
-- einmal je Anfrage aus, nicht je Zeile.
create policy "polls_select_app" on polls for select using ((select private.is_app_request()));
create policy "polls_insert_app" on polls for insert with check ((select private.is_app_request()));

create policy "options_select_app" on options for select using ((select private.is_app_request()));
create policy "options_insert_app" on options for insert with check ((select private.is_app_request()));

create policy "votes_select_app" on votes for select using ((select private.is_app_request()));
create policy "votes_insert_app" on votes for insert with check ((select private.is_app_request()));
create policy "votes_delete_app" on votes for delete using ((select private.is_app_request()));

create policy "arguments_select_app" on arguments for select using ((select private.is_app_request()));
create policy "arguments_insert_app" on arguments for insert with check ((select private.is_app_request()));
create policy "arguments_delete_app" on arguments for delete using ((select private.is_app_request()));

create policy "argument_agreements_select_app" on argument_agreements for select using ((select private.is_app_request()));
create policy "argument_agreements_insert_app" on argument_agreements for insert with check ((select private.is_app_request()));
create policy "argument_agreements_delete_app" on argument_agreements for delete using ((select private.is_app_request()));

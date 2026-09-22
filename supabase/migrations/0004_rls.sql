-- Row Level Security: siehe specs/001-tricider-kern-flow/research.md Punkt 5.
-- Der Teilnahme-Token selbst ist die Zugriffsbeschraenkung (kein Login/Auth
-- in diesem Scope); Schreibzugriffe laufen ausschliesslich ueber validierende
-- Server Actions, nicht direkt vom Client.

alter table polls enable row level security;
alter table options enable row level security;
alter table votes enable row level security;

create policy "polls_select_all" on polls for select using (true);
create policy "polls_insert_all" on polls for insert with check (true);

create policy "options_select_all" on options for select using (true);
create policy "options_insert_all" on options for insert with check (true);

create policy "votes_select_all" on votes for select using (true);
create policy "votes_insert_all" on votes for insert with check (true);
create policy "votes_delete_all" on votes for delete using (true);

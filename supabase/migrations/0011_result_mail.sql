-- Ergebnis-Mail an den Organisator (specs/007-ergebnis-mail). Additiv.

create extension if not exists pg_net with schema extensions;

-- Optionale Adresse des Organisators; nur ihm angezeigt, mit der Abstimmung
-- geloescht (003).
alter table polls add column if not exists organizer_email text;
alter table polls drop constraint if exists polls_organizer_email_format;
alter table polls add constraint polls_organizer_email_format check (
  organizer_email is null
  or (char_length(organizer_email) <= 254 and organizer_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')
);

-- Versandstatus je Ende; setPollEndAction setzt ihn zurueck (FR-006).
alter table polls add column if not exists result_mail_sent_at timestamptz;
alter table polls add column if not exists result_mail_attempts integer not null default 0;

create index if not exists polls_result_mail_due_idx
  on polls (ends_at)
  where organizer_email is not null and result_mail_sent_at is null;

-- Ruft den geschuetzten Endpunkt der App auf, aber nur, wenn eine Mail
-- faellig ist. URL und Geheimnis stehen im Vault (nicht im Repo).
create or replace function private.trigger_result_mails()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  if not exists (
    select 1 from public.polls
    where organizer_email is not null
      and result_mail_sent_at is null
      and result_mail_attempts < 5
      and ends_at <= now()
  ) then
    return;
  end if;

  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'result_mail_cron_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'result_mail_cron_secret';
  if v_url is null or v_secret is null then
    raise warning 'Ergebnis-Mails: URL oder Geheimnis fehlt im Vault';
    return;
  end if;

  perform net.http_post(
    url := v_url,
    body := '{}'::jsonb,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || v_secret
    ),
    timeout_milliseconds := 20000
  );
end;
$$;
revoke execute on function private.trigger_result_mails() from public, anon, authenticated;

select cron.schedule(
  'result-mails',
  '*/2 * * * *',
  'select private.trigger_result_mails();'
);

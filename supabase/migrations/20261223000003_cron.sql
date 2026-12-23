-- Supabase Cron calls the website every minute; the website sends what is due.
-- The address and secret live in Supabase Vault (see README). Until they are set, this does nothing.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.call_dispatch() returns void
language plpgsql security definer set search_path = '' as $$
declare
  site text := (select decrypted_secret from vault.decrypted_secrets where name = 'site_url');
  secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret');
begin
  if site is null or secret is null then return; end if;
  perform net.http_post(
    url := rtrim(site, '/') || '/api/cron/dispatch',
    headers := jsonb_build_object('Authorization', 'Bearer ' || secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb, timeout_milliseconds := 55000);
end $$;
revoke execute on function private.call_dispatch() from public, anon, authenticated;
select cron.schedule('leo-cafe-dispatch', '* * * * *', 'select private.call_dispatch()');

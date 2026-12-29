-- Email can also go out through a Gmail account, which needs no domain.
create or replace function public.set_connection(p_name text, p_value text) returns void
language plpgsql security definer set search_path = '' as $$
declare found_id uuid;
begin
  if p_name not in ('WHATSAPP_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_BUSINESS_ID', 'WHATSAPP_APP_ID', 'WHATSAPP_APP_SECRET',
    'WHATSAPP_VERIFY_TOKEN', 'WHATSAPP_TEMPLATE_LANG', 'GMAIL_USER', 'GMAIL_APP_PASSWORD', 'RESEND_API_KEY', 'EMAIL_FROM', 'RESEND_WEBHOOK_SECRET') then
    raise exception 'unknown connection';
  end if;
  select id into found_id from vault.secrets where name = 'conn_' || p_name;
  if coalesce(p_value, '') = '' then delete from vault.secrets where id = found_id;
  elsif found_id is null then perform vault.create_secret(p_value, 'conn_' || p_name);
  else perform vault.update_secret(found_id, p_value);
  end if;
end $$;

-- In the demo with test mode on, the form says that nothing is sent and made-up numbers are fine.
-- Those numbers may belong to strangers, so they must stay silent after the owner goes live.
alter table public.customers add column no_messages boolean not null default false;
update public.customers c set no_messages = true from public.settings s
where s.test_mode and s.demo_since is not null and not c.is_demo and c.created_at >= s.demo_since;

create function public.mark_no_messages() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.no_messages := exists (select 1 from public.settings where test_mode and demo_since is not null);
  return new;
end $$;
create trigger mark_no_messages before insert on public.customers for each row execute function public.mark_no_messages();

create or replace function public.skip_sample_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'queued' and not new.is_test
    and exists (select 1 from public.customers where id = new.customer_id and (is_demo or no_messages)) then return null; end if;
  return new;
end $$;
revoke execute on function public.mark_no_messages() from public, anon, authenticated;

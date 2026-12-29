-- Setup from the admin panel: website address, WhatsApp and email keys, and the first owner login.
alter table public.settings add column site_url text not null default ''
  check (site_url = '' or site_url ~ '^https://[a-z0-9.-]+$');

-- Keys typed in the admin panel are kept encrypted in Supabase Vault. Only the server can read them.
create function public.get_connections() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(substr(name, 6), decrypted_secret), '{}')
  from vault.decrypted_secrets where name like 'conn\_%';
$$;

-- An empty value removes the key.
create function public.set_connection(p_name text, p_value text) returns void
language plpgsql security definer set search_path = '' as $$
declare found_id uuid;
begin
  if p_name not in ('WHATSAPP_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_BUSINESS_ID', 'WHATSAPP_APP_ID', 'WHATSAPP_APP_SECRET',
    'WHATSAPP_VERIFY_TOKEN', 'WHATSAPP_TEMPLATE_LANG', 'RESEND_API_KEY', 'EMAIL_FROM', 'RESEND_WEBHOOK_SECRET') then
    raise exception 'unknown connection';
  end if;
  select id into found_id from vault.secrets where name = 'conn_' || p_name;
  if coalesce(p_value, '') = '' then delete from vault.secrets where id = found_id;
  elsif found_id is null then perform vault.create_secret(p_value, 'conn_' || p_name);
  else perform vault.update_secret(found_id, p_value);
  end if;
end $$;

-- The first owner is created with a one-time code. Only its fingerprint is stored.
create table private.setup_code (
  id boolean primary key default true check (id),
  hash text not null,
  expires_at timestamptz not null
);
create function public.setup_open(p_code text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.setup_code
      where hash = encode(sha256(convert_to(p_code, 'UTF8')), 'hex') and expires_at > public.clock())
    and not exists (select 1 from public.admin_users where role = 'owner');
$$;
create function public.finish_setup(p_code text, p_user uuid, p_email text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.setup_open(p_code) then return false; end if;
  -- Deleting the code locks it, so two people cannot both use it.
  delete from private.setup_code where hash = encode(sha256(convert_to(p_code, 'UTF8')), 'hex');
  if not found then return false; end if;
  insert into public.admin_users (user_id, email, role) values (p_user, p_email, 'owner');
  return true;
end $$;

revoke execute on function public.get_connections(), public.set_connection(text, text), public.setup_open(text),
  public.finish_setup(text, uuid, text) from public, anon, authenticated;
grant execute on function public.get_connections(), public.set_connection(text, text), public.setup_open(text),
  public.finish_setup(text, uuid, text) to service_role;

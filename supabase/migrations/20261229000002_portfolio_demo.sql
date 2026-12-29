-- Portfolio demo: visitors can look around the admin panel, but only at made-up customers.
-- On while demo_since is set. Turn it off in Settings and all of this closes.
alter table public.settings add column demo_since timestamptz;
alter table public.customers add column is_demo boolean not null default false;
create index on public.customers (is_demo);
alter table public.admin_users drop constraint admin_users_role_check;
alter table public.admin_users add constraint admin_users_role_check check (role in ('owner', 'staff', 'viewer'));

create function public.is_viewer() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_role('{viewer}') and exists (select 1 from public.settings where demo_since is not null);
$$;
create function public.is_sample(p_customer uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.customers where id = p_customer and is_demo);
$$;

-- Read only, and never a real sign-up.
create policy "demo reads samples" on public.customers for select to authenticated using (is_demo and (select public.is_viewer()));
create policy "demo reads sample consents" on public.consents for select to authenticated using ((select public.is_viewer()) and public.is_sample(customer_id));
create policy "demo reads sample coupons" on public.coupons for select to authenticated using ((select public.is_viewer()) and public.is_sample(customer_id));
create policy "demo reads sample messages" on public.message_logs for select to authenticated using ((select public.is_viewer()) and public.is_sample(customer_id));
create policy "demo reads campaigns" on public.campaigns for select to authenticated using ((select public.is_viewer()));
create policy "demo reads settings" on public.settings for select to authenticated using ((select public.is_viewer()));

-- Demo visitors may try the coupon desk with the code they claimed themselves.
create or replace function public.check_coupon(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r record; viewer boolean := public.is_viewer();
begin
  if not (viewer or public.is_role('{owner,staff}')) then raise exception 'not allowed' using errcode = '42501'; end if;
  select k.*, case when viewer and not c.is_demo then 'a demo guest' else split_part(c.name, ' ', 1) end as first_name,
    coalesce(m.name, 'Welcome offer') as offer_name into r
  from public.coupons k join public.customers c on c.id = k.customer_id
  left join public.campaigns m on m.id = k.campaign_id where k.code = p_code;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  return jsonb_build_object(
    'status', case when r.redeemed_at is not null then 'used' when r.expires_at < public.clock() then 'expired' else 'valid' end,
    'code', r.code, 'name', r.first_name, 'offer', r.offer_name, 'percent', r.discount_percent,
    'min_order', r.min_order, 'expires_at', r.expires_at, 'redeemed_at', r.redeemed_at);
end $$;
create or replace function public.redeem_coupon(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare done uuid; info jsonb; viewer boolean := public.is_viewer();
begin
  if not (viewer or public.is_role('{owner,staff}')) then raise exception 'not allowed' using errcode = '42501'; end if;
  if viewer and exists (select 1 from public.coupons where code = p_code and public.is_sample(customer_id)) then
    raise exception 'sample coupon' using errcode = 'P0001';
  end if;
  -- One statement, so two people pressing the button together cannot both succeed.
  update public.coupons set redeemed_at = public.clock(), redeemed_by = auth.uid()
  where code = p_code and redeemed_at is null and expires_at >= public.clock() returning id into done;
  info := public.check_coupon(p_code);
  return case when done is not null then info || '{"status":"redeemed"}' else info end;
end $$;

-- Sample customers have numbers that cannot exist. Even so, never queue a real message to one.
create function public.skip_sample_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'queued' and not new.is_test and public.is_sample(new.customer_id) then return null; end if;
  return new;
end $$;
create trigger skip_sample_message before insert on public.message_logs for each row execute function public.skip_sample_message();

-- Rebuilds the sample customers with fresh dates. Removes them when the demo is off.
create function public.refresh_demo() returns void
language plpgsql security definer set search_path = '' as $$
declare
  names constant text[] := array['Aarav Mehta','Diya Nair','Kabir Shah','Ananya Iyer','Rohan Das','Meera Joshi','Ishaan Verma','Sara Khan','Vihaan Reddy','Tara Bose',
    'Arjun Pillai','Naina Kapoor','Dev Malhotra','Riya Sen','Neel Chatterjee','Zoya Ali','Aditya Rao','Kavya Menon','Yash Gupta','Pooja Bhat',
    'Farhan Sheikh','Isha Kulkarni','Karan Sethi','Leela Thomas','Manav Jain','Nisha Patil','Om Desai','Priya Ghosh','Rahul Naik','Simran Gill',
    'Tanvi Shetty','Uday Kumar','Varun Mishra','Aisha Qureshi','Zara D''Souza','Nikhil Roy','Maya Fernandes','Sahil Arora','Anika Dutta','Reyansh Singh'];
  s public.settings; i int; w int; cust uuid; k public.coupons; friday public.campaigns; joined timestamptz; sent timestamptz; consent boolean; failed boolean;
  today date := (public.clock() at time zone 'Asia/Kolkata')::date; now_at timestamptz := public.clock();
begin
  delete from public.customers where is_demo;
  select * into s from public.settings where id = 1;
  if s.demo_since is null then return; end if;
  select * into friday from public.campaigns where kind = 'weekly' order by created_at limit 1;
  for i in 1..array_length(names, 1) loop
    -- Newest first and closer together lately, as if the cafe were growing.
    joined := now_at - make_interval(mins => (90 + 45 * i * i + (i * 37) % 200)::int);
    consent := i % 4 <> 0;
    insert into public.customers (name, phone, email, marketing_opt_in, birth_day, birth_month, created_at, is_demo)
    values (names[i], '9100000' || lpad(i::text, 5, '0'), case when i % 3 = 0 then 'guest' || i || '@example.com' end, consent,
      -- Two birthdays every day, so the birthday offer always has something to do.
      case when consent then case when i in (5, 11) then extract(day from today) else 1 + (i * 7) % 28 end end,
      case when consent then case when i in (5, 11) then extract(month from today) else 1 + (i * 5) % 12 end end, joined, true)
    returning id into cust;
    if consent then insert into public.consents (customer_id, granted, wording, source, created_at)
      values (cust, true, 'Send me Leo Cafe offers on WhatsApp or email. I can stop anytime.', 'offer form', joined); end if;
    insert into public.coupons (code, customer_id, discount_percent, min_order, expires_at, created_at, redeemed_at)
    values (public.new_coupon_code(), cust, s.discount_percent, s.min_order, joined + make_interval(days => s.coupon_days), joined,
      case when i % 5 in (1, 2, 4) and joined + interval '26 hours' < now_at then joined + interval '26 hours' end) returning * into k;
    if not consent then continue; end if;
    failed := i % 9 = 0; -- number not on WhatsApp, so email took over
    insert into public.message_logs (customer_id, coupon_id, kind, run_key, channel, status, subject, body, code, offer, expiry, attempts, error, send_before, created_at, updated_at)
    select cust, k.id, 'welcome', 'welcome', v.channel, v.status, 'Welcome to Leo Cafe', 'Welcome to Leo Cafe! Here is your code for ' || k.discount_percent || '% off.',
      k.code, k.discount_percent || '% off', to_char(k.expires_at at time zone 'Asia/Kolkata', 'FMDD Mon YYYY'), 1, v.error, joined + interval '2 days', joined + v.wait, joined + v.wait
    from (values ('whatsapp', case when failed then 'failed' else 'delivered' end, case when failed then 'WhatsApp: this number is not on WhatsApp' end, interval '1 minute'),
      ('email', 'delivered', null, interval '2 minutes')) v(channel, status, error, wait)
    where v.channel = 'whatsapp' or failed;
    if friday.id is null then continue; end if;
    for w in 1..4 loop -- the last four weekly offers
      sent := public.ist(today - ((extract(dow from today)::int - friday.weekday + 7) % 7) - 7 * w, friday.send_time);
      continue when sent < joined;
      insert into public.coupons (code, customer_id, campaign_id, run_key, discount_percent, min_order, expires_at, created_at, redeemed_at)
      values (public.new_coupon_code(), cust, friday.id, to_char(sent at time zone 'Asia/Kolkata', 'YYYY-MM-DD'), friday.discount_percent, s.min_order,
        sent + interval '7 days', sent, case when (i + w) % 3 = 0 then sent + interval '1 day' end) returning * into k;
      insert into public.message_logs (customer_id, campaign_id, coupon_id, kind, run_key, channel, status, subject, body, code, offer, expiry, attempts, send_before, created_at, updated_at)
      values (cust, friday.id, k.id, 'campaign', k.run_key, 'whatsapp', case when (i + w) % 11 = 0 then 'sent' else 'delivered' end, friday.name || ' at Leo Cafe',
        replace(replace(friday.message, '{{offer}}', friday.discount_percent || '% off'), '{{name}}', split_part(names[i], ' ', 1)), k.code, friday.discount_percent || '% off',
        to_char(k.expires_at at time zone 'Asia/Kolkata', 'FMDD Mon YYYY'), 1, sent + interval '4 hours', sent, sent);
    end loop;
  end loop;
end $$;

revoke execute on function public.is_viewer(), public.is_sample(uuid), public.skip_sample_message(), public.refresh_demo() from public, anon, authenticated;
grant execute on function public.is_viewer(), public.is_sample(uuid) to authenticated, service_role;
grant execute on function public.refresh_demo() to service_role;
select cron.schedule('leo-cafe-demo-refresh', '30 22 * * *', 'select public.refresh_demo()'); -- 4 AM in India

-- Offer sign-up, coupon redemption and the message queue.
-- Local time everywhere means Asia/Kolkata.

create function public.ist(d date, t time) returns timestamptz
language sql immutable set search_path = '' as $$ select (d + t) at time zone 'Asia/Kolkata' $$;

create function public.new_coupon_code() returns text
language plpgsql volatile set search_path = '' as $$
declare
  letters constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; -- no 0/O or 1/I/L
  result text; len int; bytes bytea;
begin
  for attempt in 1..50 loop
    len := case when attempt <= 10 then 4 else 6 end;
    bytes := extensions.gen_random_bytes(len);
    result := 'LEO-';
    for i in 0..len - 1 loop
      result := result || substr(letters, get_byte(bytes, i) % length(letters) + 1, 1);
    end loop;
    if not exists (select 1 from public.coupons where code = result) then return result; end if;
  end loop;
  raise exception 'could not make a unique coupon code';
end $$;

create function public.hit_rate_limit(p_key text, p_max int, p_seconds int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  delete from public.rate_limits where resets_at < public.clock() - interval '1 day';
  insert into public.rate_limits as r values (p_key, 1, public.clock() + make_interval(secs => p_seconds))
  on conflict (key) do update set
    hits = case when r.resets_at < public.clock() then 1 else r.hits + 1 end,
    resets_at = case when r.resets_at < public.clock() then excluded.resets_at else r.resets_at end
  returning hits into n;
  return n > p_max;
end $$;

-- Sign-up: customer, consent, coupon and welcome message in one step.
create function public.claim_offer(p_name text, p_phone text, p_email text, p_consent boolean, p_wording text,
  p_birth_day int default null, p_birth_month int default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.settings; cust uuid; k public.coupons; until text;
begin
  select * into s from public.settings where id = 1;
  insert into public.customers (name, phone, email, marketing_opt_in, birth_day, birth_month)
  values (p_name, p_phone, nullif(p_email, ''), p_consent, p_birth_day, p_birth_month)
  on conflict (phone) do nothing returning id into cust;
  if cust is null then return jsonb_build_object('status', 'exists'); end if;

  if p_consent then
    insert into public.consents (customer_id, granted, wording, source) values (cust, true, p_wording, 'offer form');
  end if;
  insert into public.coupons (code, customer_id, discount_percent, min_order, expires_at)
  values (public.new_coupon_code(), cust, s.discount_percent, s.min_order,
          public.ist((public.clock() at time zone 'Asia/Kolkata')::date + s.coupon_days, '23:59'))
  returning * into k;
  if p_consent then
    until := to_char(k.expires_at at time zone 'Asia/Kolkata', 'FMDD Mon YYYY');
    insert into public.message_logs (customer_id, coupon_id, kind, run_key, channel, is_test, subject, body, code, offer, expiry, send_before)
    values (cust, k.id, 'welcome', 'welcome', 'whatsapp', s.test_mode,
      'Welcome to Leo Cafe: your ' || k.discount_percent || '% off code',
      'Welcome to Leo Cafe! Here is your code for ' || k.discount_percent || '% off.',
      k.code, k.discount_percent || '% off', until, least(k.expires_at, public.clock() + interval '2 days'));
  end if;
  return jsonb_build_object('status', 'ok', 'code', k.code, 'percent', k.discount_percent,
    'min_order', k.min_order, 'expires_at', k.expires_at);
end $$;

-- Staff: look up and redeem. Both check the caller's role themselves.
create function public.check_coupon(p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r record;
begin
  if not public.is_role('{owner,staff}') then raise exception 'not allowed' using errcode = '42501'; end if;
  select k.*, split_part(c.name, ' ', 1) as first_name, coalesce(m.name, 'Welcome offer') as offer_name into r
  from public.coupons k join public.customers c on c.id = k.customer_id
  left join public.campaigns m on m.id = k.campaign_id where k.code = p_code;
  if not found then return jsonb_build_object('status', 'not_found'); end if;
  return jsonb_build_object(
    'status', case when r.redeemed_at is not null then 'used' when r.expires_at < public.clock() then 'expired' else 'valid' end,
    'code', r.code, 'name', r.first_name, 'offer', r.offer_name, 'percent', r.discount_percent,
    'min_order', r.min_order, 'expires_at', r.expires_at, 'redeemed_at', r.redeemed_at);
end $$;

create function public.redeem_coupon(p_code text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare done uuid; info jsonb;
begin
  if not public.is_role('{owner,staff}') then raise exception 'not allowed' using errcode = '42501'; end if;
  -- One statement, so two people pressing the button together cannot both succeed.
  update public.coupons set redeemed_at = public.clock(), redeemed_by = auth.uid()
  where code = p_code and redeemed_at is null and expires_at >= public.clock() returning id into done;
  info := public.check_coupon(p_code);
  return case when done is not null then info || '{"status":"redeemed"}' else info end;
end $$;

create function public.set_consent(p_customer uuid, p_granted boolean, p_wording text, p_source text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.customers set marketing_opt_in = p_granted
  where id = p_customer and marketing_opt_in is distinct from p_granted;
  if not found then return; end if;
  insert into public.consents (customer_id, granted, wording, source) values (p_customer, p_granted, p_wording, p_source);
  if not p_granted then
    update public.message_logs set status = 'skipped', error = 'Customer unsubscribed', updated_at = public.clock()
    where customer_id = p_customer and status = 'queued';
  end if;
end $$;

-- Campaign dates -------------------------------------------------------------
-- What counts as "the same send": the day for weekly and monthly offers, the year for
-- festivals and birthdays (so correcting a date cannot send twice), and once ever for one-time offers.
create function public.campaign_run_key(c public.campaigns, p_at timestamptz) returns text
language sql stable set search_path = '' as $$
  select case when c.kind in ('weekly', 'monthly') then to_char(p_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD')
              when c.kind = 'birthday' then to_char(p_at at time zone 'Asia/Kolkata', 'YYYY')
              when c.kind = 'one_time' then 'once' else to_char(c.start_date, 'YYYY') end;
$$;

create function public.campaign_next_run(c public.campaigns, p_after timestamptz) returns timestamptz
language plpgsql stable set search_path = '' as $$
declare d date; first_day date; t timestamptz; today date := (p_after at time zone 'Asia/Kolkata')::date;
begin
  if c.kind = 'weekly' then
    d := greatest(c.start_date, today);
    d := d + ((c.weekday - extract(dow from d)::int + 7) % 7);
    t := public.ist(d, c.send_time);
    if t <= p_after then d := d + 7; t := public.ist(d, c.send_time); end if;
  elsif c.kind = 'birthday' then -- looks for birthdays every day
    d := greatest(c.start_date, today);
    t := public.ist(d, c.send_time);
    if t <= p_after then d := d + 1; t := public.ist(d, c.send_time); end if;
  elsif c.kind = 'monthly' then
    first_day := date_trunc('month', greatest(c.start_date, today))::date;
    for i in 0..2 loop
      -- Day 31 becomes the last day of a shorter month.
      d := least(first_day + c.month_day - 1, (first_day + interval '1 month')::date - 1);
      t := public.ist(d, c.send_time);
      exit when t > p_after and d >= c.start_date;
      first_day := (first_day + interval '1 month')::date;
    end loop;
  else
    if c.last_run_key = public.campaign_run_key(c, p_after) or c.end_date < today then return null; end if;
    return greatest(public.ist(c.start_date, c.send_time), p_after);
  end if;
  return case when c.end_date is null or d <= c.end_date then t end;
end $$;

create function public.campaign_schedule() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.next_run_at := case when new.enabled then public.campaign_next_run(new, public.clock()) end;
  return new;
end $$;
create trigger campaign_schedule before insert or update
  of kind, start_date, end_date, weekday, month_day, send_time, enabled, date_confirmed
  on public.campaigns for each row execute function public.campaign_schedule();

create function public.in_audience(p_audience text, p_customer uuid, p_joined timestamptz) returns boolean
language sql stable set search_path = '' as $$
  select case p_audience
    when 'new' then p_joined > public.clock() - interval '30 days'
    when 'visited' then exists (select 1 from public.coupons where customer_id = p_customer and redeemed_at is not null)
    when 'not_visited' then not exists (select 1 from public.coupons where customer_id = p_customer and redeemed_at is not null)
    else true end;
$$;

-- Is this birthday within p_days days starting at p_from? 29 February counts as the 28th in other years.
create function public.birthday_within(p_day int, p_month int, p_from date, p_days int) returns boolean
language sql immutable set search_path = '' as $$
  select exists (select 1 from generate_series(0, p_days - 1) i, lateral (select p_from + i as d) x
    where extract(month from d) = p_month and (extract(day from d) = p_day
      or (p_day = 29 and p_month = 2 and extract(day from d) = 28 and extract(day from d + 1) = 1)));
$$;

create function public.campaign_rank(p_kind text) returns int
language sql immutable set search_path = '' as $$
  select case p_kind when 'weekly' then 1 when 'monthly' then 2 when 'birthday' then 4 else 3 end;
$$;

-- Turn every due campaign into queued messages. Returns how many were queued.
create function public.enqueue_due_campaigns() returns int
language plpgsql security definer set search_path = '' as $$
declare
  s public.settings; c public.campaigns; p record; k public.coupons;
  run text; deadline timestamptz; expiry timestamptz; until text; offer text; v_code text;
  today date := (public.clock() at time zone 'Asia/Kolkata')::date; total int := 0;
begin
  -- Two overlapping cron calls must not both do this.
  if not pg_try_advisory_xact_lock(20261223) then return 0; end if;
  select * into s from public.settings where id = 1;
  -- After downtime, forget repeating runs from earlier days but still do today's.
  update public.campaigns x set next_run_at = public.campaign_next_run(x, public.ist(today, '00:00'))
  where x.enabled and x.kind in ('weekly', 'monthly', 'birthday') and x.next_run_at < public.ist(today, '00:00');
  for c in select * from public.campaigns where enabled and next_run_at <= public.clock()
           order by public.campaign_rank(kind) desc, next_run_at for update loop
    run := public.campaign_run_key(c, c.next_run_at);
    deadline := public.ist(case when c.kind in ('weekly', 'monthly', 'birthday')
      then (c.next_run_at at time zone 'Asia/Kolkata')::date else c.end_date end, '20:00');
    offer := c.discount_percent || '% off';
    expiry := public.ist(case when c.kind in ('weekly', 'monthly', 'birthday') then today + c.coupon_days
      else least(today + c.coupon_days, c.end_date) end, '23:59');
    until := to_char(expiry at time zone 'Asia/Kolkata', 'FMDD Mon YYYY');

    if public.clock() < deadline then
      for p in
        select cu.id, cu.name, cu.birth_day, cu.birth_month from public.customers cu
        where cu.marketing_opt_in and public.in_audience(c.audience, cu.id, cu.created_at)
          and (c.channel <> 'email' or cu.email is not null)
          and (c.kind <> 'birthday' or public.birthday_within(cu.birth_day, cu.birth_month, today, 1))
          and not exists (select 1 from public.message_logs m where m.campaign_id = c.id
            and m.customer_id = cu.id and m.run_key = run and m.is_test = s.test_mode)
          -- Weekly limit: messages in the last 7 days, plus more important offers due in
          -- the next 7, so a routine offer never uses up the slot a festival or birthday needs.
          -- A birthday comes once a year, so the birthday message itself is always sent.
          and (c.kind = 'birthday' or (select count(distinct (m.campaign_id, m.run_key)) from public.message_logs m
               where m.customer_id = cu.id and m.kind = 'campaign' and m.is_test = s.test_mode
                 and m.status in ('queued', 'sending', 'sent', 'delivered', 'test')
                 and (m.created_at at time zone 'Asia/Kolkata')::date > today - 7)
            + (select count(*) from public.campaigns h where h.enabled and h.id <> c.id and h.kind <> 'birthday'
               and public.campaign_rank(h.kind) > public.campaign_rank(c.kind)
               and (h.next_run_at at time zone 'Asia/Kolkata')::date < today + 7
               and (h.channel <> 'email' or cu.email is not null)
               and public.in_audience(h.audience, cu.id, cu.created_at))
            + (select count(*) from public.campaigns h where h.enabled and h.kind = 'birthday' and c.kind <> 'birthday'
               and public.birthday_within(cu.birth_day, cu.birth_month, today, 7)
               and (h.channel <> 'email' or cu.email is not null)
               and public.in_audience(h.audience, cu.id, cu.created_at)
               and not exists (select 1 from public.message_logs m where m.campaign_id = h.id and m.customer_id = cu.id
                 and m.is_test = s.test_mode and m.created_at > public.clock() - interval '30 days')) < s.weekly_cap)
      loop
        k := null; v_code := 'LEO-TEST';
        if not s.test_mode then
          insert into public.coupons (code, customer_id, campaign_id, run_key, discount_percent, min_order, expires_at)
          values (public.new_coupon_code(), p.id, c.id, run, c.discount_percent, s.min_order, expiry) returning * into k;
          v_code := k.code;
        end if;
        insert into public.message_logs (customer_id, campaign_id, coupon_id, kind, run_key, channel, allow_fallback,
          is_test, subject, body, code, offer, expiry, send_before)
        values (p.id, c.id, k.id, 'campaign', run, case when c.channel = 'email' then 'email' else 'whatsapp' end,
          c.channel = 'auto', s.test_mode, c.name || ' at Leo Cafe',
          replace(replace(replace(replace(c.message, '{{offer}}', offer), '{{code}}', v_code), '{{expiry}}', until),
            '{{name}}', split_part(p.name, ' ', 1)),
          v_code, offer, until, deadline);
        total := total + 1;
      end loop;
    end if;

    if c.kind in ('weekly', 'monthly', 'birthday') then
      update public.campaigns set last_run_key = run, next_run_at = public.campaign_next_run(c, public.clock()) where id = c.id;
    else
      -- A finished festival waits for the owner to confirm next year's date. A practice run in
      -- test mode is not remembered, so the same offer can still go out for real.
      update public.campaigns set last_run_key = case when s.test_mode then last_run_key else run end,
        enabled = false, date_confirmed = false where id = c.id;
    end if;
  end loop;
  return total;
end $$;

-- Hand a batch of messages to the sender. Rows are locked, so none is taken twice.
create function public.take_messages(p_limit int)
returns table (id uuid, channel text, kind text, is_test boolean, subject text, body text, code text, offer text,
  expiry text, attempts smallint, allow_fallback boolean, name text, phone text, email text, unsubscribe_token uuid)
language plpgsql security definer set search_path = '' as $$
begin
  -- Interrupted sends: email is safe to repeat (Resend removes duplicates), WhatsApp is not.
  update public.message_logs m set status = case when m.channel = 'email' and m.attempts < 4 then 'queued' else 'failed' end,
    error = 'Interrupted while sending', updated_at = public.clock()
  where m.status = 'sending' and m.updated_at < public.clock() - interval '10 minutes';
  update public.message_logs m set status = 'failed', error = 'Too late to send', updated_at = public.clock()
  where m.status = 'queued' and m.send_before < public.clock();

  if (public.clock() at time zone 'Asia/Kolkata')::time not between '10:00' and '19:59' then return; end if;
  return query
  with picked as (
    select m.id from public.message_logs m where m.status = 'queued' and m.next_attempt_at <= public.clock()
    order by m.created_at limit p_limit for update skip locked
  ), taken as (
    update public.message_logs m set status = 'sending', attempts = m.attempts + 1, updated_at = public.clock()
    from picked where m.id = picked.id returning m.*
  )
  select t.id, t.channel, t.kind, t.is_test, t.subject, t.body, t.code, t.offer, t.expiry, t.attempts, t.allow_fallback,
    c.name, c.phone, c.email, c.unsubscribe_token
  from taken t join public.customers c on c.id = t.customer_id;
end $$;

-- Final failure. Queues the email version when WhatsApp could not deliver.
create function public.fail_message(p_id uuid, p_error text) returns void
language plpgsql security definer set search_path = '' as $$
declare m public.message_logs;
begin
  update public.message_logs set status = 'failed', error = p_error, updated_at = public.clock()
  where id = p_id and status in ('queued', 'sending', 'sent') returning * into m;
  if m.id is null or m.channel <> 'whatsapp' or not m.allow_fallback or m.send_before < public.clock() then return; end if;
  insert into public.message_logs (customer_id, campaign_id, coupon_id, kind, run_key, channel, allow_fallback, is_test,
    subject, body, code, offer, expiry, send_before)
  select m.customer_id, m.campaign_id, m.coupon_id, m.kind, m.run_key, 'email', false, m.is_test,
    m.subject, m.body, m.code, m.offer, m.expiry, m.send_before
  from public.customers c where c.id = m.customer_id and c.email is not null and c.marketing_opt_in
  on conflict do nothing;
end $$;

-- Only the server may call these. Supabase grants everything to everyone by default.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
grant execute on function public.clock(), public.is_role(text[]), public.check_coupon(text), public.redeem_coupon(text) to authenticated;
grant execute on function public.campaign_next_run(public.campaigns, timestamptz),
  public.campaign_run_key(public.campaigns, timestamptz), public.ist(date, time) to authenticated;

import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { anon, customer, db, login, q, reset, service, setClock } from './helpers';

let owner: SupabaseClient, staff: SupabaseClient;
beforeAll(async () => { await db.connect(); owner = await login('owner'); staff = await login('staff'); });
beforeEach(reset);
afterAll(async () => { await reset(); await q('update public.settings set test_mode = true'); await db.end(); });

type C = Record<string, unknown>;
const campaign = async (o: C = {}) => {
  const c: C = { name: 'T: offer', kind: 'one_time', message: 'Hi {{name}}, {{offer}} {{code}} {{expiry}}', discount_percent: 20,
    start_date: '2027-03-01', end_date: '2027-03-05', send_time: '11:00', enabled: true, date_confirmed: true, ...o };
  const keys = Object.keys(c);
  return (await q(`insert into public.campaigns (${keys}) values (${keys.map((_, i) => `$${i + 1}`)}) returning id, next_run_at`, ...Object.values(c)))[0];
};
const enqueue = async () => (await q('select public.enqueue_due_campaigns() as n'))[0].n;
const logs = (id: string) => q('select * from public.message_logs where campaign_id = $1 order by created_at', id);
const ist = (d: Date) => d.toLocaleString('sv', { timeZone: 'Asia/Kolkata' }).slice(0, 16);

test('the public cannot read or write anything private', async () => {
  const { phone } = await customer();
  const a = anon();
  for (const t of ['customers', 'consents', 'coupons', 'campaigns', 'message_logs', 'settings', 'admin_users', 'rate_limits', 'campaign_results']) {
    const { data, error } = await a.from(t).select('*');
    expect(error ?? data, t).toMatchObject({ code: '42501' });
  }
  expect((await a.from('products').select('id')).data!.length).toBeGreaterThan(0);
  expect((await a.from('products').insert({ name: 'x', category_id: 1, price: 1 })).error).toBeTruthy();
  for (const [f, args] of Object.entries({
    claim_offer: { p_name: 'x', p_phone: phone, p_email: '', p_consent: true, p_wording: '' }, check_coupon: { p_code: 'x' }, redeem_coupon: { p_code: 'x' },
    take_messages: { p_limit: 1 }, enqueue_due_campaigns: {}, hit_rate_limit: { p_key: 'x', p_max: 1, p_seconds: 1 } }))
    expect((await a.rpc(f, args)).error?.code, f).toBe('42501');
});

test('staff can redeem coupons and nothing else', async () => {
  const { code } = await customer();
  for (const t of ['customers', 'consents', 'coupons', 'campaigns', 'message_logs', 'settings'])
    expect((await staff.from(t).select('*')).data, t).toEqual([]);
  expect((await staff.from('products').insert({ name: 'x', category_id: 1, price: 1 })).error).toBeTruthy();
  expect((await staff.from('admin_users').update({ role: 'owner' }).neq('email', '')).error).toBeTruthy();
  expect((await staff.rpc('take_messages', { p_limit: 1 })).error?.code).toBe('42501');
  expect((await staff.rpc('check_coupon', { p_code: code })).data).toMatchObject({ status: 'valid', name: 'Asha', percent: 25 });
});

test('a code can be used only once, even when pressed at the same moment', async () => {
  const { code } = await customer();
  const r = await Promise.all(Array.from({ length: 8 }, () => staff.rpc('redeem_coupon', { p_code: code })));
  expect(r.map(x => x.data.status).sort()).toEqual(['redeemed', ...Array(7).fill('used')]);
});

test('an expired code is refused', async () => {
  const { code } = await customer();
  await q("update public.coupons set expires_at = now() - interval '1 minute' where code = $1", code);
  expect((await staff.rpc('redeem_coupon', { p_code: code })).data.status).toBe('expired');
});

test('one welcome offer per phone, and a repeat reveals nothing', async () => {
  const args = { p_name: 'Asha', p_phone: '919812345678', p_email: '', p_consent: true, p_wording: 'w' };
  const r = await Promise.all(Array.from({ length: 6 }, () => service.rpc('claim_offer', args)));
  expect(r.filter(x => x.data.status === 'ok')).toHaveLength(1);
  expect(r.find(x => x.data.status !== 'ok')!.data).toEqual({ status: 'exists' });
});

test('without the tick there is a coupon, but no consent and no message', async () => {
  const c = await customer({ consent: false });
  expect(c.code).toMatch(/^LEO-[A-Z2-9]{4}$/);
  expect(await q('select 1 from public.message_logs')).toHaveLength(0);
  expect(await q('select 1 from public.consents')).toHaveLength(0);
});

test('a campaign reaches only customers who gave consent, with placeholders filled in', async () => {
  const yes = await customer({ name: 'Ravi Shah' }); await customer({ consent: false });
  const c = await campaign();
  await setClock('2027-03-01 11:00'); expect(await enqueue()).toBe(1);
  const [m] = await logs(c.id);
  expect(m.customer_id).toBe(yes.id);
  expect(m.body).toBe(`Hi Ravi, 20% off ${m.code} 5 Mar 2027`);
  expect((await staff.rpc('check_coupon', { p_code: m.code })).data).toMatchObject({ percent: 20, offer: 'T: offer' });
});

test('the same campaign never reaches a customer twice', async () => {
  await customer(); await q('update public.settings set weekly_cap = 7');
  const c = await campaign({ kind: 'festival' });
  await setClock('2027-03-01 11:00'); expect(await enqueue()).toBe(1); expect(await enqueue()).toBe(0);
  // The owner corrects the date afterwards and switches it on again.
  await q("update public.campaigns set start_date = '2027-03-02', date_confirmed = true, enabled = true where id = $1", c.id);
  await setClock('2027-03-02 11:00'); expect(await enqueue()).toBe(0);
  // Next year it may go out again.
  await q("update public.campaigns set start_date = '2028-03-10', end_date = '2028-03-11', date_confirmed = true, enabled = true where id = $1", c.id);
  await setClock('2028-03-10 11:00'); expect(await enqueue()).toBe(1);
});

test('weekly and monthly dates are right in India time', async () => {
  await setClock('2027-01-20 09:00');
  const next = async (o: C) => ist((await campaign({ start_date: '2027-01-01', end_date: null, ...o })).next_run_at);
  expect(await next({ kind: 'weekly', weekday: 3 })).toBe('2027-01-20 11:00');
  expect(await next({ kind: 'weekly', weekday: 2 })).toBe('2027-01-26 11:00');
  expect(await next({ kind: 'monthly', month_day: 31 })).toBe('2027-01-31 11:00');
  await setClock('2027-02-01 09:00');
  expect(await next({ kind: 'monthly', month_day: 31 })).toBe('2027-02-28 11:00');
  await setClock('2027-12-31 12:00');
  expect(await next({ kind: 'monthly', month_day: 31 })).toBe('2028-01-31 11:00');
  await expect(campaign({ send_time: '21:00' })).rejects.toThrow();
});

test('a weekly offer goes out every week within the limit of one', async () => {
  await customer();
  await setClock('2027-01-20 09:00');
  const c = await campaign({ kind: 'weekly', weekday: 3, start_date: '2027-01-01', end_date: null });
  for (const day of ['2027-01-20 11:01', '2027-01-27 11:00', '2027-02-03 11:00']) { await setClock(day); expect(await enqueue(), day).toBe(1); }
  await setClock('2027-02-04 11:00');
  await campaign({ name: 'T: extra', start_date: '2027-02-04', end_date: '2027-02-04' });
  expect(await enqueue()).toBe(0);
  expect(await logs(c.id)).toHaveLength(3);
});

test('a routine offer gives way to a festival later that week', async () => {
  await customer();
  await setClock('2027-10-25 09:00');
  const weekly = await campaign({ kind: 'weekly', weekday: 1, start_date: '2027-10-01', end_date: null });
  const diwali = await campaign({ name: 'T: Diwali', kind: 'festival', start_date: '2027-10-29', end_date: '2027-10-31' });
  await setClock('2027-10-25 11:00'); await enqueue();
  await setClock('2027-10-29 11:00'); await enqueue();
  expect(await logs(weekly.id)).toHaveLength(0);
  expect(await logs(diwali.id)).toHaveLength(1);
});

test('a festival cannot be switched on before its date is confirmed', async () => {
  await expect(campaign({ kind: 'festival', date_confirmed: false })).rejects.toThrow();
});

test('audiences', async () => {
  const visited = await customer(), fresh = await customer();
  await q('update public.coupons set redeemed_at = now() where customer_id = $1', visited.id);
  await q("update public.customers set created_at = '2026-01-01' where id = $1", visited.id);
  await q("update public.customers set created_at = '2027-02-20' where id = $1", fresh.id);
  await q('update public.settings set weekly_cap = 7');
  const got: Record<string, string[]> = {};
  await setClock('2027-03-01 09:00');
  for (const audience of ['new', 'visited', 'not_visited']) {
    const c = await campaign({ name: `T: ${audience}`, audience });
    await setClock('2027-03-01 11:00'); await enqueue(); got[audience] = (await logs(c.id)).map(m => m.customer_id);
    await setClock('2027-03-01 09:00');
  }
  expect(got).toEqual({ new: [fresh.id], visited: [visited.id], not_visited: [fresh.id] });
});

test('messages leave only between 10 AM and 8 PM', async () => {
  await setClock('2027-03-01 21:00'); await customer();
  const take = async () => (await q('select * from public.take_messages(10)')).length;
  expect(await take()).toBe(0);
  await setClock('2027-03-02 09:59'); expect(await take()).toBe(0);
  await setClock('2027-03-02 10:00'); expect(await take()).toBe(1);
  expect(await take()).toBe(0);
});

test('test mode uses no real coupon and does not use up the real send', async () => {
  await customer(); await q('update public.settings set test_mode = true');
  const c = await campaign();
  await setClock('2027-03-01 11:00'); expect(await enqueue()).toBe(1);
  expect((await logs(c.id))[0]).toMatchObject({ is_test: true, code: 'LEO-TEST', coupon_id: null });
  await q('update public.settings set test_mode = false');
  await q('update public.campaigns set enabled = true, date_confirmed = true where id = $1', c.id);
  expect(await enqueue()).toBe(1);
});

test('unsubscribing is recorded and cancels waiting messages', async () => {
  const c = await customer();
  await service.rpc('set_consent', { p_customer: c.id, p_granted: false, p_wording: 'STOP', p_source: 'whatsapp' });
  expect((await q('select marketing_opt_in from public.customers'))[0].marketing_opt_in).toBe(false);
  expect((await q('select granted from public.consents order by id')).map(r => r.granted)).toEqual([true, false]);
  expect((await q('select status from public.message_logs'))[0].status).toBe('skipped');
});

test('a WhatsApp failure moves to email once, and only if there is an email', async () => {
  const a = await customer({ email: 'a@example.com' }), b = await customer();
  for (const { id } of [a, b]) {
    const [{ id: log }] = await q('select id from public.message_logs where customer_id = $1', id);
    await service.rpc('fail_message', { p_id: log, p_error: 'x' });
    await service.rpc('fail_message', { p_id: log, p_error: 'x' });
  }
  const rows = async (id: string) => (await q('select channel, status from public.message_logs where customer_id = $1 order by channel desc', id)).map(r => `${r.channel} ${r.status}`);
  expect(await rows(a.id)).toEqual(['whatsapp failed', 'email queued']);
  expect(await rows(b.id)).toEqual(['whatsapp failed']);
});

test('the owner can add a product, and deleting a customer removes all their data', async () => {
  const p = await owner.from('products').insert({ name: 'T: tea', category_id: 2, price: 50 }).select('id').single();
  expect(p.error).toBeNull();
  expect((await anon().from('products').select('name').eq('id', p.data!.id)).data).toEqual([{ name: 'T: tea' }]);
  await owner.from('products').delete().eq('id', p.data!.id);
  const c = await customer();
  expect((await owner.from('customers').delete().eq('id', c.id)).error).toBeNull();
  for (const t of ['consents', 'coupons', 'message_logs']) expect(await q(`select 1 from public.${t}`)).toHaveLength(0);
});

const birthday = (o: C = {}) => campaign({ name: 'T: birthday', kind: 'birthday', start_date: '2027-01-01', end_date: null, send_time: '10:00', ...o });

test('a birthday message goes out on the day, once a year, only with consent', async () => {
  const asha = await customer({ birthday: [14, 6] });
  await customer({ birthday: [15, 6] }); await customer({ birthday: [14, 6], consent: false }); await customer();
  await setClock('2027-06-13 09:00');
  const c = await birthday();
  const sent: number[] = [];
  for (const t of ['2027-06-13 10:00', '2027-06-14 10:00', '2027-06-14 10:05', '2028-06-14 10:00']) { await setClock(t); sent.push(await enqueue()); }
  expect(sent).toEqual([0, 1, 0, 1]);
  expect((await logs(c.id)).map(m => m.customer_id)).toEqual([asha.id, asha.id]);
});

test('a 29 February birthday is kept on the 28th in other years', async () => {
  await customer({ birthday: [29, 2] });
  await setClock('2027-02-27 09:00'); await birthday();
  await setClock('2027-02-28 10:00'); expect(await enqueue()).toBe(1);
  await setClock('2028-02-28 10:00'); expect(await enqueue()).toBe(0);
  await setClock('2028-02-29 10:00'); expect(await enqueue()).toBe(1);
});

test('birthdays always arrive, and weekly offers hold back for them', async () => {
  const c = await customer({ birthday: [2, 1] }); // also crosses a new year
  await setClock('2027-12-27 09:00');
  await birthday();
  const weekly = await campaign({ kind: 'weekly', weekday: 1, start_date: '2027-12-01', end_date: null });
  const fest = await campaign({ name: 'T: New Year', kind: 'festival', start_date: '2027-12-31', end_date: '2028-01-01' });
  await setClock('2027-12-27 11:00'); await enqueue();
  expect(await logs(weekly.id)).toHaveLength(0);
  await q("insert into public.message_logs (customer_id, campaign_id, kind, run_key, channel, status, subject, body, code, offer, expiry, send_before) values ($1, $2, 'campaign', '2027', 'whatsapp', 'sent', '', '', '', '', '', now())", c.id, fest.id);
  await setClock('2028-01-02 10:00');
  expect(await enqueue()).toBe(1);
});

test('nobody but the server can read keys or use the setup functions', async () => {
  await q("select public.set_connection('WHATSAPP_TOKEN', 'secret-token')");
  for (const who of [anon(), staff, owner]) for (const [f, args] of Object.entries({ get_connections: {}, set_connection: { p_name: 'WHATSAPP_TOKEN', p_value: 'x' },
    setup_open: { p_code: 'x' }, finish_setup: { p_code: 'x', p_user: '00000000-0000-0000-0000-000000000000', p_email: 'x' } }))
    expect((await who.rpc(f, args)).error, f).toMatchObject({ code: '42501' });
  expect((await service.rpc('get_connections')).data).toEqual({ WHATSAPP_TOKEN: 'secret-token' });
  expect((await q("select secret from vault.secrets where name = 'conn_WHATSAPP_TOKEN'"))[0].secret).not.toContain('secret-token');
  expect((await service.rpc('set_connection', { p_name: 'cron_secret', p_value: 'x' })).error).toBeTruthy();
});

test('the setup code makes one owner, once, and only while there is none', async () => {
  const code = (hash = 'good', when = '1 day') => q("insert into private.setup_code (hash, expires_at) values (encode(sha256(convert_to($1, 'UTF8')), 'hex'), now() + $2::interval) on conflict (id) do update set hash = excluded.hash, expires_at = excluded.expires_at", hash, when);
  const open = async (c: string) => (await q('select public.setup_open($1) as o', c))[0].o;
  const team = await q('select * from public.admin_users');
  await code(); expect(await open('good')).toBe(false); // an owner exists
  await q('delete from public.admin_users');
  try {
    expect(await open('good')).toBe(true); expect(await open('bad')).toBe(false); expect(await open('')).toBe(false);
    await code('good', '-1 day'); expect(await open('good')).toBe(false); await code();
    const [a, b] = team.map(t => t.user_id);
    const done = await Promise.all([a, b].map(u => service.rpc('finish_setup', { p_code: 'good', p_user: u, p_email: 'o@example.com' })));
    expect(done.map(d => d.data).sort()).toEqual([false, true]);
    expect(await q('select role from public.admin_users')).toEqual([{ role: 'owner' }]); expect(await open('good')).toBe(false);
  } finally {
    await q('delete from public.admin_users'); await q('delete from private.setup_code');
    for (const t of team) await q('insert into public.admin_users (user_id, email, role) values ($1, $2, $3)', t.user_id, t.email, t.role);
  }
});

test('a demo visitor reads made-up customers only, changes nothing, and is shut out when the demo ends', async () => {
  const viewer = await login('viewer');
  const real = await customer({ name: 'Real Person' });
  await q('update public.settings set demo_since = now()');
  await q('select public.refresh_demo()');
  try {
    const { data } = await viewer.from('customers').select('id, is_demo');
    expect(data!.length).toBe(40);
    expect(data!.every(c => c.is_demo)).toBe(true);
    for (const t of ['consents', 'coupons', 'message_logs']) {
      const rows = (await viewer.from(t).select('customer_id')).data!;
      expect(rows.length, t).toBeGreaterThan(0);
      expect(rows.some(r => r.customer_id === real.id), t).toBe(false);
    }
    expect((await viewer.from('admin_users').select('role')).data).toEqual([{ role: 'viewer' }]);
    // Nothing can be changed.
    for (const [t, change] of Object.entries({ settings: { discount_percent: 99 }, products: { price: 1 }, campaigns: { enabled: true }, customers: { name: 'x' } }))
      expect((await viewer.from(t).update(change).not('created_at', 'is', null).select()).data ?? [], t).toEqual([]);
    expect((await viewer.from('settings').update({ discount_percent: 99 }).eq('id', 1).select()).data ?? []).toEqual([]);
    expect((await viewer.from('customers').delete().eq('is_demo', true).select()).data ?? []).toEqual([]);
    expect((await viewer.from('products').insert({ name: 'x', category_id: 1, price: 1 })).error).toBeTruthy();
    expect((await viewer.rpc('refresh_demo')).error?.code).toBe('42501');
    expect((await viewer.rpc('get_connections')).error).toBeTruthy();
    // The coupon desk works on a claimed code without giving the name away.
    expect((await viewer.rpc('check_coupon', { p_code: real.code })).data).toMatchObject({ status: 'valid', name: 'a demo guest' });
    expect((await viewer.rpc('redeem_coupon', { p_code: real.code })).data).toMatchObject({ status: 'redeemed' });
    expect((await viewer.rpc('redeem_coupon', { p_code: real.code })).data).toMatchObject({ status: 'used' });
    const [sample] = await q('select k.code from public.coupons k join public.customers c on c.id = k.customer_id where c.is_demo and k.redeemed_at is null limit 1');
    expect((await viewer.rpc('redeem_coupon', { p_code: sample.code })).error?.message).toBe('sample coupon');
    // Test mode is off here, and still nothing is queued for a made-up customer.
    await setClock('2027-03-01 11:00');
    const c = await campaign();
    await enqueue();
    expect((await logs(c.id)).map(l => l.customer_id)).toEqual([real.id]);
    await setClock(null);
    // Ending the demo removes the samples, keeps the real sign-up and closes the door.
    await q('update public.settings set demo_since = null');
    await q('select public.refresh_demo()');
    expect((await q('select name from public.customers')).map(r => r.name)).toEqual(['Real Person']);
    expect((await viewer.from('settings').select('id')).data).toEqual([]);
    expect((await viewer.rpc('check_coupon', { p_code: real.code })).error?.code).toBe('42501');
  } finally { await q('update public.settings set demo_since = null'); }
});

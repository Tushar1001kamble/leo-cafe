import { createHmac } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest';
import { customer, db, local, q, reset, setClock } from './helpers';
import { smtp } from './smtp';

// Stand-ins for Meta and Resend: they record what they were sent and answer as told.
type Call = { url: string; body: any; headers: Record<string, any> };
let calls: Call[] = [], n = 0;
let reply: (c: Call) => [number, unknown];
const server = createServer((req, res) => {
  let s = ''; req.on('data', d => (s += d)).on('end', () => {
    const c = { url: req.url!, body: s ? JSON.parse(s) : null, headers: req.headers }; calls.push(c);
    const [code, body] = reply(c); res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  });
});
const ok = (c: Call): [number, unknown] => (c.url.includes('/messages') ? [200, { messages: [{ id: `wamid.${++n}` }] }] : [200, { id: `re_${++n}` }]);
const env = { SITE_URL: 'https://leo.example', CRON_SECRET: 'cron', FORM_SECRET: 'form', WHATSAPP_TOKEN: 't', WHATSAPP_PHONE_NUMBER_ID: '123', WHATSAPP_APP_SECRET: 'app', WHATSAPP_VERIFY_TOKEN: 'verify',
  RESEND_API_KEY: 're_x', EMAIL_FROM: 'Leo Cafe <o@leo.example>', RESEND_WEBHOOK_SECRET: `whsec_${Buffer.from('mail').toString('base64')}` };
let dispatch: typeof import('@/lib/messages').dispatch;

beforeAll(async () => {
  await db.connect(); await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  Object.assign(process.env, env, { SUPABASE_URL: local.API_URL, SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY, SUPABASE_SECRET_KEY: local.SECRET_KEY, WHATSAPP_API_URL: url, RESEND_API_URL: url });
  ({ dispatch } = await import('@/lib/messages'));
});
beforeEach(async () => { await reset(); await setClock('2027-03-01 12:00'); calls = []; reply = ok; Object.assign(process.env, env); });
afterAll(async () => { await reset(); await q('update public.settings set test_mode = true'); await db.end(); server.close(); });
const rows = async () => (await q('select channel, status, attempts, error, provider_id from public.message_logs order by channel desc'));

test('the welcome message uses the approved template and the real code', async () => {
  const c = await customer({ name: 'Asha Rao' });
  await dispatch();
  expect(calls).toHaveLength(1);
  expect(calls[0].body).toMatchObject({ to: c.phone, type: 'template', template: { name: 'leo_welcome' } });
  expect(calls[0].body.template.components[0].parameters.map((p: any) => p.text)).toEqual(['Asha', '25% off', c.code, expect.stringMatching(/^\d+ \w{3} \d{4}$/)]);
  expect(await rows()).toMatchObject([{ status: 'sent', attempts: 1 }]);
});

test('test mode sends nothing', async () => {
  await q('update public.settings set test_mode = true');
  await customer({ email: 'a@example.com' }); await dispatch();
  expect(calls).toHaveLength(0); expect(await rows()).toMatchObject([{ status: 'test' }]);
});

test('switching test mode on also stops messages already waiting', async () => {
  await customer(); await q('update public.settings set test_mode = true'); await dispatch();
  expect(calls).toHaveLength(0); expect(await rows()).toMatchObject([{ status: 'test' }]);
});

test('email takes over when WhatsApp refuses, with a working unsubscribe link', async () => {
  await customer({ email: 'a@example.com', name: '<b>Asha</b>' });
  reply = c => (c.url.includes('/messages') ? [400, { error: { code: 131026, message: 'Undeliverable' } }] : ok(c));
  await dispatch();
  expect((await rows()).map(r => `${r.channel} ${r.status}`)).toEqual(['whatsapp failed', 'email sent']);
  const mail = calls[1].body, [{ unsubscribe_token }] = await q('select unsubscribe_token from public.customers');
  expect(mail.html).toContain(`https://leo.example/unsubscribe/${unsubscribe_token}`);
  expect(mail.headers['List-Unsubscribe']).toContain(`/api/unsubscribe/${unsubscribe_token}`);
  expect(mail.html).not.toContain('<b>Asha');
  const { POST } = await import('@/app/api/unsubscribe/[token]/route');
  expect((await POST(new Request('http://x', { method: 'POST' }), { params: Promise.resolve({ token: unsubscribe_token }) })).status).toBe(303);
  expect((await q('select marketing_opt_in from public.customers'))[0].marketing_opt_in).toBe(false);
});

test('email is used when WhatsApp is not connected', async () => {
  process.env.WHATSAPP_TOKEN = ''; await customer({ email: 'a@example.com' }); await dispatch();
  expect(calls.map(c => c.url)).toEqual(['/emails']);
});

test('a busy WhatsApp is retried three times, then email takes over', async () => {
  await customer({ email: 'a@example.com' });
  reply = c => (c.url.includes('/messages') ? [429, { error: { code: 130429, message: 'Slow down' } }] : ok(c));
  for (let i = 0; i < 5; i++) { await dispatch(); await dispatch(); await q("update public.message_logs set next_attempt_at = '2020-01-01' where status = 'queued'"); }
  expect(calls.filter(c => c.url.includes('/messages'))).toHaveLength(4);
  expect((await rows()).map(r => `${r.channel} ${r.status}`)).toEqual(['whatsapp failed', 'email sent']);
});

test('two overlapping runs send each message once', async () => {
  for (let i = 0; i < 30; i++) await customer();
  await Promise.all([dispatch(), dispatch(), dispatch()]);
  expect(new Set(calls.map(c => c.body.to)).size).toBe(30); expect(calls).toHaveLength(30);
});

const hook = async (body: unknown, secret = 'app') => {
  const raw = JSON.stringify(body), { POST } = await import('@/app/api/webhooks/whatsapp/route');
  return (await POST(new Request('http://x', { method: 'POST', body: raw, headers: { 'x-hub-signature-256': `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}` } }))).status;
};
const value = (v: unknown) => ({ entry: [{ changes: [{ value: v }] }] });

test('replying STOP unsubscribes, and a forged request does not', async () => {
  const c = await customer(), stop = value({ messages: [{ from: c.phone, text: { body: 'Stop.' } }] });
  const opted = async () => (await q('select marketing_opt_in as o from public.customers'))[0].o;
  expect(await hook(stop, 'wrong')).toBe(401); expect(await opted()).toBe(true);
  expect(await hook(value({ messages: [{ from: c.phone, text: { body: 'When does the bus stop?' } }] }))).toBe(200); expect(await opted()).toBe(true);
  expect(await hook(stop)).toBe(200); expect(await opted()).toBe(false);
  await dispatch(); expect(calls).toHaveLength(0);
});

test('delivery reports update the log, and a late failure moves to email once', async () => {
  await customer(); await customer({ email: 'b@example.com' }); await dispatch();
  const [a, b] = (await q('select l.provider_id from public.message_logs l join public.customers c on c.id = l.customer_id order by c.email nulls first')).map(r => r.provider_id);
  await hook(value({ statuses: [{ id: a, status: 'delivered' }, { id: b, status: 'failed', errors: [{ title: 'Undeliverable' }] }] }));
  await hook(value({ statuses: [{ id: a, status: 'sent' }, { id: b, status: 'failed' }] }));
  await dispatch();
  expect((await rows()).map(r => `${r.channel} ${r.status}`).sort()).toEqual(['email sent', 'whatsapp delivered', 'whatsapp failed']);
});

test('a spam complaint unsubscribes; Resend signatures are checked', async () => {
  await customer({ email: 'a@example.com' });
  const { POST } = await import('@/app/api/webhooks/resend/route');
  const raw = JSON.stringify({ type: 'email.complained', data: { email_id: 'x', to: ['a@example.com'] } }), t = String(Math.floor(Date.now() / 1000));
  const send = (key: string) => POST(new Request('http://x', { method: 'POST', body: raw, headers: { 'svix-id': 'm', 'svix-timestamp': t, 'svix-signature': `v1,${createHmac('sha256', key).update(`m.${t}.${raw}`).digest('base64')}` } }));
  expect((await send('bad')).status).toBe(401); expect((await send('mail')).status).toBe(200);
  expect((await q('select marketing_opt_in as o from public.customers'))[0].o).toBe(false);
});

test('the cron address and the Meta check need their secrets', async () => {
  const cron = await import('@/app/api/cron/dispatch/route'), wa = await import('@/app/api/webhooks/whatsapp/route');
  expect((await cron.POST(new Request('http://x', { method: 'POST' }))).status).toBe(401);
  expect((await cron.POST(new Request('http://x', { method: 'POST', headers: { authorization: 'Bearer cron' } }))).status).toBe(200);
  const get = (t: string) => wa.GET(new Request(`http://x/?hub.mode=subscribe&hub.verify_token=${t}&hub.challenge=42`));
  expect((await get('no')).status).toBe(403); expect(await (await get('verify')).text()).toBe('42');
});

const save = (k: string, v: string) => q('select public.set_connection($1, $2)', k, v);

test('keys saved in the admin panel are used before the server ones, and removing them goes back', async () => {
  await save('WHATSAPP_PHONE_NUMBER_ID', '999888'); await save('WHATSAPP_TOKEN', 'saved-token'); await save('WHATSAPP_APP_SECRET', 'saved-secret');
  await customer(); await dispatch();
  expect(calls[0].url).toBe('/999888/messages'); expect(calls[0].headers.authorization).toBe('Bearer saved-token');
  expect(await hook({ entry: [] })).toBe(401); expect(await hook({ entry: [] }, 'saved-secret')).toBe(200);
  await save('WHATSAPP_PHONE_NUMBER_ID', ''); await customer(); await dispatch();
  expect(calls[1].url).toBe('/123/messages');
});

test('email links use the website address from Settings', async () => {
  process.env.WHATSAPP_TOKEN = ''; await q("update public.settings set site_url = 'https://real.example'");
  await customer({ email: 'a@example.com' }); await dispatch();
  expect(calls[0].body.html).toContain('https://real.example/unsubscribe/'); expect(calls[0].body.html).not.toContain('leo.example/');
});

test('the WhatsApp setup creates only missing templates and connects the webhook', async () => {
  const { setUpWhatsApp } = await import('@/lib/connections');
  const c = { WHATSAPP_TOKEN: 'tok', WHATSAPP_PHONE_NUMBER_ID: '123', WHATSAPP_BUSINESS_ID: '456', WHATSAPP_APP_ID: '789', WHATSAPP_APP_SECRET: 'sec', WHATSAPP_VERIFY_TOKEN: 'v' };
  reply = x => x.url.startsWith('/456/message_templates?') ? [200, { data: [{ name: 'leo_welcome', status: 'APPROVED', language: 'en' }, { name: 'leo_offer', status: 'APPROVED', language: 'hi' }] }]
    : x.url === '/456/message_templates' ? [200, { id: '1', status: 'PENDING' }] : x.url.startsWith('/123?') ? [200, { verified_name: 'Leo Cafe', display_phone_number: '+91 1' }] : [200, { success: true }];
  const steps = await setUpWhatsApp(c, 'https://real.example');
  expect(steps.map(s => s.ok)).toEqual([true, true, true]); expect(steps[1].note).toBe('leo_welcome: approved, leo_offer: pending');
  const made = calls.filter(x => x.url === '/456/message_templates'); expect(made).toHaveLength(1);
  expect(made[0].body).toMatchObject({ name: 'leo_offer', language: 'en', category: 'MARKETING' }); expect(made[0].body.components[0].example.body_text[0]).toHaveLength(4);
  const sub = calls.find(x => x.url === '/789/subscriptions')!;
  expect(sub.body).toMatchObject({ object: 'whatsapp_business_account', callback_url: 'https://real.example/api/webhooks/whatsapp', verify_token: 'v', fields: ['messages'] });
  expect(sub.headers.authorization).toBe('Bearer 789|sec'); expect(calls.some(x => x.url === '/456/subscribed_apps')).toBe(true);
  reply = () => [401, { error: { code: 190, message: 'Token expired' } }];
  expect((await setUpWhatsApp({ ...c, WHATSAPP_APP_ID: undefined }, 'https://x.example')).map(s => s.note)).toEqual(['Token expired', 'Token expired', 'Add the App ID first.']);
});

test('a sample goes out in test mode without touching customers', async () => {
  await q('update public.settings set test_mode = true'); await customer();
  const { sendSample } = await import('@/lib/messages');
  expect(await sendSample({ phone: '919812345678' })).toHaveProperty('id');
  expect(calls).toHaveLength(1); expect(calls[0].body).toMatchObject({ to: '919812345678', template: { name: 'leo_welcome' } });
  expect(await rows()).toMatchObject([{ status: 'queued' }]);
});

test('Gmail sends the email when there is no domain, and handles refusals', async () => {
  const box = await smtp();
  Object.assign(process.env, { WHATSAPP_TOKEN: '', RESEND_API_KEY: '', GMAIL_USER: 'leo@gmail.example', GMAIL_APP_PASSWORD: 'abcdabcdabcdabcd', SMTP_HOST: '127.0.0.1', SMTP_PORT: String(box.port) });
  const mail = async () => (await q("select status, attempts, error from public.message_logs where channel = 'email' order by created_at desc limit 1"))[0];
  try {
    const c = await customer({ email: 'a@example.com', name: 'Asha Rao' }); await dispatch();
    expect(await mail()).toMatchObject({ status: 'sent' });
    const [{ unsubscribe_token }] = await q('select unsubscribe_token from public.customers');
    expect(box.mails).toHaveLength(1);
    for (const part of ['From: Leo Cafe <leo@gmail.example>', 'To: a@example.com', c.code, `https://leo.example/unsubscribe/${unsubscribe_token}`, 'List-Unsubscribe-Post: List-Unsubscribe=One-Click'])
      expect(box.mails[0]).toContain(part);
    box.refuse = 'busy'; await q('delete from public.customers'); await customer({ email: 'b@example.com' }); await dispatch();
    expect(await mail()).toMatchObject({ status: 'failed', attempts: 4 }); // three retries, all at once on this test clock
    box.refuse = 'full'; await q('delete from public.customers'); await customer({ email: 'c@example.com' }); await dispatch();
    expect(await mail()).toMatchObject({ status: 'failed', attempts: 1 });
    box.refuse = 'login'; await q('delete from public.customers'); await customer({ email: 'd@example.com' }); await dispatch();
    expect((await mail()).error).toContain('app password');
    box.refuse = 'hangup'; await q('delete from public.customers'); await customer({ email: 'e@example.com' }); await dispatch();
    expect(await mail()).toMatchObject({ status: 'failed', error: expect.stringContaining('may or may not') }); // never a second copy
    expect(box.mails).toHaveLength(1);
  } finally { box.close(); for (const k of ['GMAIL_USER', 'GMAIL_APP_PASSWORD', 'SMTP_HOST', 'SMTP_PORT']) delete process.env[k]; }
});

test('people who signed up while the demo promised silence are never messaged after going live', async () => {
  await q('update public.settings set demo_since = now(), test_mode = true');
  const quiet = await customer({ name: 'Made Up' }); await dispatch();
  await q('update public.settings set test_mode = false');
  const real = await customer({ name: 'Real One' });
  await q(`insert into public.campaigns (name, kind, message, discount_percent, start_date, end_date, send_time, enabled, date_confirmed)
    values ('T: live', 'one_time', 'Hello', 10, '2027-03-02', '2027-03-02', '11:00', true, true)`);
  await dispatch(); await q("update public.settings set weekly_cap = 5"); await setClock('2027-03-02 11:01'); await dispatch();
  expect(calls.length).toBe(2); // welcome and campaign
  expect(calls.every(c => c.body.to === real.phone)).toBe(true);
  expect(calls.some(c => c.body.to === quiet.phone)).toBe(false);
});

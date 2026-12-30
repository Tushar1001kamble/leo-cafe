import 'server-only';
import { randomUUID } from 'node:crypto';
import { Resend } from 'resend';
import type { Database } from './database.types';
import { emailReady, getConnections, gmail, meta, metaSays, resendReady, templateName, whatsappReady, type Connections } from './connections';
import { siteUrl } from './site';
import { serviceDb } from './supabase';

type Message = Pick<Database['public']['Functions']['take_messages']['Returns'][number],
  'id' | 'channel' | 'kind' | 'is_test' | 'subject' | 'body' | 'code' | 'offer' | 'expiry' | 'attempts' | 'name' | 'phone' | 'email' | 'unsubscribe_token'>;
type Outcome = { id: string | null } | { error: string; retry?: boolean; unsure?: boolean };

const first = (name: string) => name.trim().split(/\s+/)[0];
/** WhatsApp refuses template values with line breaks, tabs or long gaps. */
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
// Meta error codes that mean "busy, try later": https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes
const BUSY = new Set([1, 2, 4, 80007, 130429, 131000, 131016, 131048, 131056, 133004]);

async function sendWhatsApp(m: Message, c: Connections): Promise<Outcome> {
  if (!whatsappReady(c)) return { error: 'WhatsApp is not connected' };
  const welcome = m.kind === 'welcome';
  const values = [first(m.name), welcome ? m.offer : oneLine(m.body), m.code, m.expiry];
  let res: Awaited<ReturnType<typeof meta<{ messages?: { id: string }[] }>>>;
  try {
    res = await meta(`${c.WHATSAPP_PHONE_NUMBER_ID}/messages`, c.WHATSAPP_TOKEN!, {
      messaging_product: 'whatsapp', to: m.phone, type: 'template',
      template: {
        name: templateName(welcome ? 'welcome' : 'offer'), language: { code: c.WHATSAPP_TEMPLATE_LANG || 'en' },
        components: [{ type: 'body', parameters: values.map(text => ({ type: 'text', text })) }],
      },
    });
  } catch (err) {
    // Never connected: safe to retry. Anything else may have been sent, so do not risk a second copy.
    const code = (err as { cause?: { code?: string } }).cause?.code ?? '';
    return /ECONNREFUSED|ENOTFOUND|EAI_AGAIN|UND_ERR_CONNECT_TIMEOUT/.test(code)
      ? { error: 'Could not reach WhatsApp', retry: true } : { error: 'WhatsApp did not answer, so it may or may not have arrived', unsure: true };
  }
  if (!res.error) return { id: res.data?.messages?.[0]?.id ?? null };
  return { error: `WhatsApp: ${metaSays(res.error, res.status)}`.slice(0, 300), retry: res.status === 429 || res.status >= 500 || BUSY.has(res.error.code ?? 0) };
}

type Mail = { to: string; subject: string; headers?: Record<string, string>; text: string; html: string };
async function sendGmail(id: string, mail: Mail, c: Connections): Promise<Outcome> {
  const server = gmail(c.GMAIL_USER!, c.GMAIL_APP_PASSWORD!);
  try {
    await server.sendMail({ ...mail, from: { name: 'Leo Cafe', address: c.GMAIL_USER! }, messageId: `<leo-${id}@${c.GMAIL_USER!.split('@')[1]}>` });
    return { id: null }; // Gmail sends no delivery reports, so these stay at "sent"
  } catch (err) {
    const e = err as Error & { code?: string; responseCode?: number };
    if (e.code === 'EAUTH') return { error: 'Gmail refused the app password. Save it again under Connections.' };
    if (e.responseCode) return { error: `Gmail: ${e.message}`.slice(0, 300), retry: e.responseCode < 500 };
    // Never got through: safe to retry. Any other cut-off may have come after the email was accepted, so do not risk a second copy.
    return e.code === 'EDNS' || /ECONNREFUSED|ENOTFOUND|EAI_AGAIN|Connection timeout|Greeting never received/.test(e.message)
      ? { error: 'Could not reach Gmail', retry: true } : { error: 'Gmail did not answer, so it may or may not have arrived', unsure: true };
  } finally { server.close(); }
}

/** Uses Resend when a domain is set up there, or else Gmail. */
async function deliver(id: string, mail: Mail, c: Connections): Promise<Outcome> {
  if (!resendReady(c)) return sendGmail(id, mail, c);
  const { data, error } = await new Resend(c.RESEND_API_KEY, process.env.RESEND_API_URL ? { baseUrl: process.env.RESEND_API_URL } : undefined)
    .emails.send({ ...mail, from: c.EMAIL_FROM! }, { idempotencyKey: `leo-${id}` }); // Resend ignores a repeat of the same key
  if (!error) return { id: data.id };
  return { error: `Email: ${error.message}`.slice(0, 300), retry: !error.statusCode || error.statusCode === 429 || error.statusCode >= 500 };
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
async function sendEmail(m: Message, c: Connections, address: string, site: string): Promise<Outcome> {
  if (!emailReady(c)) return { error: 'Email is not connected' };
  if (!m.email) return { error: 'No email address' };
  const page = `${site}/unsubscribe/${m.unsubscribe_token}`, oneClick = `${site}/api/unsubscribe/${m.unsubscribe_token}`;
  const mail = {
    to: m.email, subject: m.subject,
    headers: { 'List-Unsubscribe': `<${oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    text: `Hi ${first(m.name)},\n\n${m.body}\n\nYour code: ${m.code}\nShow it at the counter before ${m.expiry}.\n\nLeo Cafe${address ? `\n${address}` : ''}\n\nStop these emails: ${page}`,
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#faf5ec;color:#2e1f18;font-family:Arial,sans-serif"><div style="max-width:520px;margin:auto;padding:36px 20px">
<p style="font:600 28px Georgia,serif;color:#b4532a;margin:0 0 26px">Leo Cafe</p>
<p style="font-size:17px;line-height:1.6">Hi ${esc(first(m.name))},</p><p style="font-size:17px;line-height:1.6">${esc(m.body).replace(/\n/g, '<br>')}</p>
<div style="background:#fffdf8;border:2px dashed #b4532a;border-radius:16px;padding:24px;margin:26px 0;text-align:center"><p style="margin:0;font:600 38px Georgia,serif">${esc(m.code)}</p><p style="margin:10px 0 0">${esc(m.offer)}. Show this at the counter before ${esc(m.expiry)}.</p></div>
<p style="font-size:13px;line-height:1.6;color:#6b564a">Leo Cafe${address ? `, ${esc(address)}` : ''}<br>You agreed to receive our offers. <a href="${page}" style="color:#6b564a">Unsubscribe</a></p></div></body></html>`,
  };
  return deliver(m.id, mail, c);
}

const WAIT_MINUTES = [2, 10, 30]; // three retries
/** Queue what is due, then send until the queue is empty or time runs out. Called every minute. */
export async function dispatch(budgetMs = 40_000) {
  const db = serviceDb(), stopAt = Date.now() + budgetMs;
  const must = <T>({ data, error }: { data: T; error: { message: string } | null }) => { if (error) throw new Error(error.message); return data; };
  const queued = must(await db.rpc('enqueue_due_campaigns'));
  const settings = must(await db.from('settings').select('test_mode, address').single())!;
  const [connections, site] = await Promise.all([getConnections(), siteUrl()]);
  let handled = 0;

  const settle = async (m: Message) => {
    const now = new Date().toISOString();
    const save = (row: Database['public']['Tables']['message_logs']['Update']) =>
      db.from('message_logs').update({ ...row, updated_at: now }).eq('id', m.id).eq('status', 'sending').then(must);
    if (m.is_test || settings.test_mode) return save({ status: 'test', is_test: true, error: null });
    const r = m.channel === 'email' ? await sendEmail(m, connections, settings.address, site) : await sendWhatsApp(m, connections);
    if ('id' in r) return save({ status: 'sent', provider_id: r.id, error: null });
    if (r.retry && m.attempts <= WAIT_MINUTES.length)
      return save({ status: 'queued', error: r.error, next_attempt_at: new Date(Date.now() + WAIT_MINUTES[m.attempts - 1] * 60_000).toISOString() });
    if (r.unsure) return save({ status: 'failed', error: r.error });
    must(await db.rpc('fail_message', { p_id: m.id, p_error: r.error }));
  };

  while (Date.now() < stopAt) {
    const batch = must(await db.rpc('take_messages', { p_limit: 20 })) ?? [];
    if (!batch.length) break;
    handled += batch.length;
    const emails = batch.filter(m => m.channel === 'email');
    await Promise.all([
      Promise.all(batch.filter(m => m.channel === 'whatsapp').map(settle)),
      (async () => { for (const m of emails) { await settle(m); if (!m.is_test && !settings.test_mode && emailReady(connections)) await new Promise(r => setTimeout(r, 500)); } })(), // stay under the mail service's rate limit
    ]);
  }
  return { queued, handled };
}

/** Sends one sample welcome message to the owner's own phone or email, even in test mode. */
export async function sendSample(to: { phone: string } | { email: string }) {
  const [c, site] = await Promise.all([getConnections(), siteUrl()]);
  const m: Message = { id: randomUUID(), channel: 'email', kind: 'welcome', is_test: true, subject: 'Leo Cafe: test message', body: 'This is a test from your admin panel.',
    code: 'LEO-TEST', offer: '25% off', expiry: '31 Dec 2030', attempts: 1, name: 'Leo', phone: '', email: '', unsubscribe_token: randomUUID(), ...to };
  return 'phone' in to ? sendWhatsApp(m, c) : sendEmail(m, c, '', site);
}

/** Emails a one-time link to someone who has an owner or staff login. Does nothing for any other address. */
export async function sendReset(email: string) {
  const db = serviceDb();
  const { data: member, error } = await db.from('admin_users').select('email').eq('email', email).in('role', ['owner', 'staff']).maybeSingle();
  if (error) throw new Error(error.message);
  if (!member) return;
  const [c, site, link] = await Promise.all([getConnections(), siteUrl(), db.auth.admin.generateLink({ type: 'recovery', email: member.email })]);
  if (link.error) throw new Error(link.error.message);
  const url = `${site}/admin/reset?token=${encodeURIComponent(link.data.properties.hashed_token)}`;
  const r = await deliver(randomUUID(), {
    to: member.email, subject: 'Choose a new Leo Cafe password',
    text: `Someone asked to reset the password for your Leo Cafe login.\n\nChoose a new one here: ${url}\n\nThe link works once and for one hour. If you did not ask, ignore this email and your password stays the same.`,
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#faf5ec;color:#2e1f18;font-family:Arial,sans-serif"><div style="max-width:520px;margin:auto;padding:36px 20px;font-size:17px;line-height:1.6">
<p style="font:600 28px Georgia,serif;color:#b4532a;margin:0 0 26px">Leo Cafe</p><p>Someone asked to reset the password for your Leo Cafe login.</p>
<p style="margin:28px 0"><a href="${url}" style="background:#b4532a;color:#fffdf8;padding:14px 26px;border-radius:999px;text-decoration:none">Choose a new password</a></p>
<p style="font-size:14px;color:#6b564a">The link works once and for one hour. If you did not ask, ignore this email and your password stays the same.</p></div></body></html>`,
  }, c);
  if ('error' in r) throw new Error(r.error);
}

/** A delivery report from WhatsApp or Resend. */
export async function report(providerId: string, status: 'delivered' | 'failed', why = 'Not delivered') {
  const db = serviceDb();
  if (status === 'delivered') {
    const { error } = await db.from('message_logs').update({ status, updated_at: new Date().toISOString() }).eq('provider_id', providerId).eq('status', 'sent');
    if (error) throw new Error(error.message);
    return;
  }
  const { data, error } = await db.from('message_logs').select('id').eq('provider_id', providerId).maybeSingle();
  if (error) throw new Error(error.message);
  if (data) { const r = await db.rpc('fail_message', { p_id: data.id, p_error: why.slice(0, 300) }); if (r.error) throw new Error(r.error.message); }
}

export async function unsubscribe(by: { phone: string } | { email: string } | { token: string }, wording: string, source: string) {
  const db = serviceDb();
  const q = db.from('customers').select('id');
  const { data, error } = await ('phone' in by ? q.eq('phone', by.phone) : 'email' in by ? q.eq('email', by.email) : q.eq('unsubscribe_token', by.token));
  if (error) throw new Error(error.message);
  for (const c of data) {
    const r = await db.rpc('set_consent', { p_customer: c.id, p_granted: false, p_wording: wording.slice(0, 200), p_source: source });
    if (r.error) throw new Error(r.error.message);
  }
  return data.length > 0;
}

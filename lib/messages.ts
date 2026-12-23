import 'server-only';
import { Resend } from 'resend';
import type { Database } from './database.types';
import { env } from './env';
import { serviceDb } from './supabase';

type Message = Database['public']['Functions']['take_messages']['Returns'][number];
type Outcome = { id: string | null } | { error: string; retry?: boolean; unsure?: boolean };

const e = process.env;
export const whatsappReady = () => !!(e.WHATSAPP_TOKEN && e.WHATSAPP_PHONE_NUMBER_ID);
export const emailReady = () => !!(e.RESEND_API_KEY && e.EMAIL_FROM);

const first = (name: string) => name.trim().split(/\s+/)[0];
/** WhatsApp refuses template values with line breaks, tabs or long gaps. */
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();
// Meta error codes that mean "busy, try later": https://developers.facebook.com/docs/whatsapp/cloud-api/support/error-codes
const BUSY = new Set([1, 2, 4, 80007, 130429, 131000, 131016, 131048, 131056, 133004]);

async function sendWhatsApp(m: Message): Promise<Outcome> {
  if (!whatsappReady()) return { error: 'WhatsApp is not connected' };
  const welcome = m.kind === 'welcome';
  const values = [first(m.name), welcome ? m.offer : oneLine(m.body), m.code, m.expiry];
  let res: Response;
  try {
    res = await fetch(`${e.WHATSAPP_API_URL || 'https://graph.facebook.com/v23.0'}/${e.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: 'POST', signal: AbortSignal.timeout(15_000),
      headers: { Authorization: `Bearer ${e.WHATSAPP_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp', to: m.phone, type: 'template',
        template: {
          name: welcome ? e.WHATSAPP_WELCOME_TEMPLATE || 'leo_welcome' : e.WHATSAPP_OFFER_TEMPLATE || 'leo_offer',
          language: { code: e.WHATSAPP_TEMPLATE_LANG || 'en' },
          components: [{ type: 'body', parameters: values.map(text => ({ type: 'text', text })) }],
        },
      }),
    });
  } catch (err) {
    // Never connected: safe to retry. Anything else may have been sent, so do not risk a second copy.
    const code = (err as { cause?: { code?: string } }).cause?.code ?? '';
    return /ECONNREFUSED|ENOTFOUND|EAI_AGAIN|UND_ERR_CONNECT_TIMEOUT/.test(code)
      ? { error: 'Could not reach WhatsApp', retry: true } : { error: 'WhatsApp did not answer, so it may or may not have arrived', unsure: true };
  }
  const data = await res.json().catch(() => null);
  if (res.ok) return { id: data?.messages?.[0]?.id ?? null };
  const problem = data?.error;
  return { error: `WhatsApp: ${problem?.error_data?.details || problem?.message || res.status}`.slice(0, 300), retry: res.status === 429 || res.status >= 500 || BUSY.has(problem?.code) };
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
async function sendEmail(m: Message, address: string): Promise<Outcome> {
  if (!emailReady()) return { error: 'Email is not connected' };
  if (!m.email) return { error: 'No email address' };
  const page = `${env.siteUrl}/unsubscribe/${m.unsubscribe_token}`, oneClick = `${env.siteUrl}/api/unsubscribe/${m.unsubscribe_token}`;
  const { data, error } = await new Resend(e.RESEND_API_KEY, e.RESEND_API_URL ? { baseUrl: e.RESEND_API_URL } : undefined).emails.send({
    from: e.EMAIL_FROM!, to: m.email, subject: m.subject,
    headers: { 'List-Unsubscribe': `<${oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
    text: `Hi ${first(m.name)},\n\n${m.body}\n\nYour code: ${m.code}\nShow it at the counter before ${m.expiry}.\n\nLeo Cafe${address ? `\n${address}` : ''}\n\nStop these emails: ${page}`,
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#faf5ec;color:#2e1f18;font-family:Arial,sans-serif"><div style="max-width:520px;margin:auto;padding:36px 20px">
<p style="font:600 28px Georgia,serif;color:#b4532a;margin:0 0 26px">Leo Cafe</p>
<p style="font-size:17px;line-height:1.6">Hi ${esc(first(m.name))},</p><p style="font-size:17px;line-height:1.6">${esc(m.body).replace(/\n/g, '<br>')}</p>
<div style="background:#fffdf8;border:2px dashed #b4532a;border-radius:16px;padding:24px;margin:26px 0;text-align:center"><p style="margin:0;font:600 38px Georgia,serif">${esc(m.code)}</p><p style="margin:10px 0 0">${esc(m.offer)}. Show this at the counter before ${esc(m.expiry)}.</p></div>
<p style="font-size:13px;line-height:1.6;color:#6b564a">Leo Cafe${address ? `, ${esc(address)}` : ''}<br>You agreed to receive our offers. <a href="${page}" style="color:#6b564a">Unsubscribe</a></p></div></body></html>`,
  }, { idempotencyKey: `leo-${m.id}` }); // Resend ignores a repeat of the same key
  if (!error) return { id: data.id };
  return { error: `Email: ${error.message}`.slice(0, 300), retry: !error.statusCode || error.statusCode === 429 || error.statusCode >= 500 };
}

const WAIT_MINUTES = [2, 10, 30]; // three retries
/** Queue what is due, then send until the queue is empty or time runs out. Called every minute. */
export async function dispatch(budgetMs = 40_000) {
  const db = serviceDb(), stopAt = Date.now() + budgetMs;
  const must = <T>({ data, error }: { data: T; error: { message: string } | null }) => { if (error) throw new Error(error.message); return data; };
  const queued = must(await db.rpc('enqueue_due_campaigns'));
  const settings = must(await db.from('settings').select('test_mode, address').single())!;
  let handled = 0;

  const settle = async (m: Message) => {
    const now = new Date().toISOString();
    const save = (row: Database['public']['Tables']['message_logs']['Update']) =>
      db.from('message_logs').update({ ...row, updated_at: now }).eq('id', m.id).eq('status', 'sending').then(must);
    if (m.is_test || settings.test_mode) return save({ status: 'test', is_test: true, error: null });
    const r = m.channel === 'email' ? await sendEmail(m, settings.address) : await sendWhatsApp(m);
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
      (async () => { for (const m of emails) { await settle(m); if (!m.is_test && !settings.test_mode && emailReady()) await new Promise(r => setTimeout(r, 500)); } })(), // stay under Resend's rate limit
    ]);
  }
  return { queued, handled };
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

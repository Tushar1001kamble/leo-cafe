import 'server-only';
import { createTransport } from 'nodemailer';
import { serviceDb } from './supabase';

export const CONNECTIONS = ['WHATSAPP_TOKEN', 'WHATSAPP_PHONE_NUMBER_ID', 'WHATSAPP_BUSINESS_ID', 'WHATSAPP_APP_ID', 'WHATSAPP_APP_SECRET',
  'WHATSAPP_VERIFY_TOKEN', 'WHATSAPP_TEMPLATE_LANG', 'GMAIL_USER', 'GMAIL_APP_PASSWORD', 'RESEND_API_KEY', 'EMAIL_FROM', 'RESEND_WEBHOOK_SECRET'] as const;
export type ConnectionName = (typeof CONNECTIONS)[number];
export type Connections = Partial<Record<ConnectionName, string>>;

/** Keys saved in the admin panel, or else the server's environment variables. Never send these to the browser. */
export async function getConnections(): Promise<Connections> {
  const { data, error } = await serviceDb().rpc('get_connections');
  if (error) throw new Error(`Could not load connections: ${error.message}`);
  const saved = data as Connections;
  return Object.fromEntries(CONNECTIONS.map(k => [k, saved[k] || process.env[k] || undefined]));
}
export async function setConnection(name: ConnectionName, value: string) {
  const { error } = await serviceDb().rpc('set_connection', { p_name: name, p_value: value });
  if (error) throw new Error(`Could not save a connection: ${error.message}`);
}
export const whatsappReady = (c: Connections) => !!(c.WHATSAPP_TOKEN && c.WHATSAPP_PHONE_NUMBER_ID);
export const resendReady = (c: Connections) => !!(c.RESEND_API_KEY && c.EMAIL_FROM);
export const gmailReady = (c: Connections) => !!(c.GMAIL_USER && c.GMAIL_APP_PASSWORD);
export const emailReady = (c: Connections) => resendReady(c) || gmailReady(c);

/** Gmail's mail server. SMTP_HOST and SMTP_PORT exist for the tests. */
export const gmail = (user: string, pass: string) => {
  const port = Number(process.env.SMTP_PORT) || 465;
  return createTransport({ host: process.env.SMTP_HOST || 'smtp.gmail.com', port, secure: port === 465, auth: { user, pass },
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000 });
};

// Meta ------------------------------------------------------------------------
const graph = () => process.env.WHATSAPP_API_URL || 'https://graph.facebook.com/v25.0';
type MetaError = { code?: number; message?: string; error_user_msg?: string; error_data?: { details?: string } };
/** Calls Meta. Network failures throw; refusals come back as `error`. */
export async function meta<T = Record<string, unknown>>(path: string, token: string, body?: unknown): Promise<{ status: number; data?: T; error?: MetaError }> {
  const res = await fetch(`${graph()}/${path}`, {
    method: body ? 'POST' : 'GET', signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  return res.ok ? { status: res.status, data } : { status: res.status, error: data?.error ?? {} };
}
export const metaSays = (e: MetaError, status: number) => (e.error_user_msg || e.error_data?.details || e.message || `error ${status}`).slice(0, 300);

export const TEMPLATES = {
  leo_welcome: { text: 'Hi {{1}}, welcome to Leo Cafe! Here is {{2}} for your visit. Show code {{3}} at the counter before {{4}}. Reply STOP to stop our offers.', example: ['Asha', '25% off', 'LEO-7K4P', '30 Jan 2027'] },
  leo_offer: { text: 'Hi {{1}}, here is an offer from Leo Cafe. {{2}} Show code {{3}} at the counter before {{4}}. Reply STOP to stop these messages.', example: ['Asha', 'Enjoy 20% off on cold drinks.', 'LEO-7K4P', '30 Jan 2027'] },
};
export const templateName = (kind: 'welcome' | 'offer') =>
  kind === 'welcome' ? process.env.WHATSAPP_WELCOME_TEMPLATE || 'leo_welcome' : process.env.WHATSAPP_OFFER_TEMPLATE || 'leo_offer';

type Template = { name: string; status: string; language: string };
async function templates(c: Connections) {
  const r = await meta<{ data: Template[] }>(`${c.WHATSAPP_BUSINESS_ID}/message_templates?fields=name,status,language&name=leo_&limit=100`, c.WHATSAPP_TOKEN!);
  if (r.error) throw new Error(metaSays(r.error, r.status));
  const lang = c.WHATSAPP_TEMPLATE_LANG || 'en';
  return (r.data?.data ?? []).filter(t => t.language === lang);
}

export type Step = { name: string; ok: boolean; note: string };
const step = async (name: string, run: () => Promise<string>): Promise<Step> => {
  try { return { name, ok: true, note: await run() }; }
  catch (e) { return { name, ok: false, note: (e as Error).name === 'TimeoutError' ? 'Meta did not answer. Try again.' : (e as Error).message.slice(0, 300) }; }
};
const need = (c: Connections, ...keys: [ConnectionName, string][]) => {
  const missing = keys.filter(([k]) => !c[k]).map(([, label]) => label);
  if (missing.length) throw new Error(`Add the ${missing.join(' and ')} first.`);
};

/** Does the Meta side of the setup. Safe to run again: it only adds what is missing. */
export async function setUpWhatsApp(c: Connections, siteUrl: string): Promise<Step[]> {
  const token = c.WHATSAPP_TOKEN ?? '';
  const id = [['WHATSAPP_TOKEN', 'access token'], ['WHATSAPP_BUSINESS_ID', 'WhatsApp Business Account ID']] as [ConnectionName, string][];
  const number = await step('Phone number', async () => {
    need(c, id[0], ['WHATSAPP_PHONE_NUMBER_ID', 'phone number ID']);
    const r = await meta<{ display_phone_number?: string; verified_name?: string }>(`${c.WHATSAPP_PHONE_NUMBER_ID}?fields=display_phone_number,verified_name`, token);
    if (r.error) throw new Error(metaSays(r.error, r.status));
    return `Connected: ${[r.data?.verified_name, r.data?.display_phone_number].filter(Boolean).join(', ')}`;
  });
  const approval = await step('Message templates', async () => {
    need(c, ...id);
    const have = await templates(c), notes: string[] = [];
    for (const [name, t] of Object.entries(TEMPLATES)) {
      const old = have.find(h => h.name === name);
      if (old) { notes.push(`${name}: ${old.status.toLowerCase()}`); continue; }
      const r = await meta<{ status?: string }>(`${c.WHATSAPP_BUSINESS_ID}/message_templates`, token, {
        name, language: c.WHATSAPP_TEMPLATE_LANG || 'en', category: 'MARKETING',
        components: [{ type: 'BODY', text: t.text, example: { body_text: [t.example] } }],
      });
      if (r.error) throw new Error(`${name}: ${metaSays(r.error, r.status)}`);
      notes.push(`${name}: ${(r.data?.status ?? 'sent to Meta').toLowerCase()}`);
    }
    return notes.join(', ');
  });
  const replies = await step('STOP replies and delivery reports', async () => {
    need(c, ...id, ['WHATSAPP_APP_ID', 'App ID'], ['WHATSAPP_APP_SECRET', 'App Secret']);
    const hook = await meta(`${c.WHATSAPP_APP_ID}/subscriptions`, `${c.WHATSAPP_APP_ID}|${c.WHATSAPP_APP_SECRET}`, {
      object: 'whatsapp_business_account', callback_url: `${siteUrl}/api/webhooks/whatsapp`, verify_token: c.WHATSAPP_VERIFY_TOKEN, fields: ['messages'],
    });
    if (hook.error) throw new Error(metaSays(hook.error, hook.status));
    const sub = await meta(`${c.WHATSAPP_BUSINESS_ID}/subscribed_apps`, token, {});
    if (sub.error) throw new Error(metaSays(sub.error, sub.status));
    return 'Connected';
  });
  return [number, approval, replies];
}

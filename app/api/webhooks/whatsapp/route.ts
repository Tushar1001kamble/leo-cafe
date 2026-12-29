import { getConnections } from '@/lib/connections';
import { report, unsubscribe } from '@/lib/messages';
import { hmac, safeEqual } from '@/lib/request';

/** Meta calls this once to check that the address is ours. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, token = (await getConnections()).WHATSAPP_VERIFY_TOKEN;
  return token && q.get('hub.mode') === 'subscribe' && safeEqual(q.get('hub.verify_token') ?? '', token)
    ? new Response(q.get('hub.challenge')) : new Response('Not allowed', { status: 403 });
}

type Body = { entry?: { changes?: { value?: {
  statuses?: { id: string; status: string; errors?: { title?: string; message?: string }[] }[];
  messages?: { from: string; text?: { body?: string }; button?: { text?: string }; interactive?: { button_reply?: { title?: string } } }[];
} }[] }[] };
const STOP = /^\W*(stop|unsubscribe|stop promotions|stop messages|stop offers)\W*$/i;

export async function POST(req: Request) {
  const raw = await req.text(), secret = (await getConnections()).WHATSAPP_APP_SECRET;
  if (!secret || !safeEqual(req.headers.get('x-hub-signature-256') ?? '', `sha256=${hmac(secret, raw).digest('hex')}`)) return new Response('Bad signature', { status: 401 });
  const values = ((JSON.parse(raw) as Body).entry ?? []).flatMap(e => e.changes ?? []).map(c => c.value ?? {});
  for (const v of values) {
    for (const m of v.messages ?? []) {
      const text = m.text?.body ?? m.button?.text ?? m.interactive?.button_reply?.title ?? '';
      if (STOP.test(text)) await unsubscribe({ phone: m.from }, text, 'WhatsApp reply');
    }
    for (const s of v.statuses ?? []) {
      if (s.status === 'delivered' || s.status === 'read') await report(s.id, 'delivered');
      if (s.status === 'failed') await report(s.id, 'failed', `WhatsApp: ${s.errors?.[0]?.title ?? s.errors?.[0]?.message ?? 'not delivered'}`);
    }
  }
  return new Response('ok');
}

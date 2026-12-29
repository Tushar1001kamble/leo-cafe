import { getConnections } from '@/lib/connections';
import { report, unsubscribe } from '@/lib/messages';
import { hmac, safeEqual } from '@/lib/request';

export async function POST(req: Request) {
  const raw = await req.text(), secret = (await getConnections()).RESEND_WEBHOOK_SECRET;
  const id = req.headers.get('svix-id') ?? '', time = req.headers.get('svix-timestamp') ?? '';
  if (!secret || Math.abs(Date.now() / 1000 - Number(time)) > 300) return new Response('Not allowed', { status: 401 });
  const want = hmac(Buffer.from(secret.replace(/^whsec_/, ''), 'base64'), `${id}.${time}.${raw}`).digest('base64');
  if (!(req.headers.get('svix-signature') ?? '').split(' ').some(s => safeEqual(s, `v1,${want}`))) return new Response('Bad signature', { status: 401 });
  const { type, data } = JSON.parse(raw) as { type: string; data: { email_id?: string; to?: string[] } };
  if (data.email_id && type === 'email.delivered') await report(data.email_id, 'delivered');
  if (data.email_id && (type === 'email.bounced' || type === 'email.failed')) await report(data.email_id, 'failed', 'Email bounced');
  if (type === 'email.complained') for (const email of data.to ?? []) await unsubscribe({ email: email.toLowerCase() }, 'Marked as spam', 'email');
  return new Response('ok');
}

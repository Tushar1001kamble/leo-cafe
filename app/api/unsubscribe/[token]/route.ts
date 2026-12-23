import { unsubscribe } from '@/lib/messages';

// Used by the button on our page and by the one-click unsubscribe in Gmail and others.
export async function POST(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[0-9a-f-]{36}$/.test(token)) return new Response('Not found', { status: 404 });
  await unsubscribe({ token }, 'Unsubscribe', 'email link');
  return new Response(null, { status: 303, headers: { Location: `/unsubscribe/${token}?done=1` } });
}

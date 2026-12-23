import { env } from '@/lib/env';
import { dispatch } from '@/lib/messages';
import { safeEqual } from '@/lib/request';

export const maxDuration = 60;
// Supabase Cron calls this every minute.
export async function POST(req: Request) {
  if (!safeEqual(req.headers.get('authorization') ?? '', `Bearer ${env.cronSecret}`)) return new Response('Not allowed', { status: 401 });
  return Response.json(await dispatch());
}

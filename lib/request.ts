import 'server-only';
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { headers } from 'next/headers';
import { env } from './env';
import { serviceDb } from './supabase';

export const safeEqual = (a: string, b: string) => {
  const [x, y] = [a, b].map(v => createHash('sha256').update(v).digest());
  return timingSafeEqual(x, y);
};
export const hmac = (key: string | Buffer, text: string) => createHmac('sha256', key).update(text);

/** True when this visitor has tried too often. Addresses are stored only as a keyed hash. */
export async function tooMany(what: string, max: number, seconds: number) {
  const h = await headers();
  const ip = h.get('x-real-ip') ?? h.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';
  const key = `${what}:${hmac(env.formSecret, ip).digest('hex').slice(0, 32)}`;
  const { data, error } = await serviceDb().rpc('hit_rate_limit', { p_key: key, p_max: max, p_seconds: seconds });
  if (error) throw new Error(error.message);
  return data;
}

/** A signed time stamp in the form. Bots that post without opening the page, or instantly, fail. */
export const formToken = () => { const t = String(Date.now()); return `${t}.${hmac(env.formSecret, t).digest('hex')}`; };
export function formTokenOk(token: string) {
  const [t, sig] = token.split('.');
  const age = Date.now() - Number(t);
  return !!sig && safeEqual(sig, hmac(env.formSecret, t).digest('hex')) && age > 1500 && age < 12 * 3600_000;
}

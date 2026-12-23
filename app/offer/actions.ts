'use server';
import { formTokenOk, tooMany } from '@/lib/request';
import { serviceDb } from '@/lib/supabase';
import { CONSENT, claimSchema, firstError } from '@/lib/validate';

export type Coupon = { name: string; code: string; percent: number; min_order: number; expires_at: string };
export type Claim = { coupon: Coupon } | { exists: true } | { error: string; field?: string };

export async function claimOffer(form: FormData): Promise<Claim> {
  // Two traps for bots: a field people cannot see, and a signed time stamp.
  if (form.get('website') || !formTokenOk(String(form.get('token')))) return { error: 'Please refresh the page and try again.' };
  // Generous, because everyone on the cafe's Wi-Fi shares one address.
  if (await tooMany('offer', 40, 600)) return { error: 'Too many tries from here. Please wait a few minutes.' };
  const p = claimSchema.safeParse(Object.fromEntries([...form].filter(([, v]) => typeof v === 'string')));
  if (!p.success) return { error: firstError(p.error), field: String(p.error.issues[0]?.path[0] ?? '') };
  const v = p.data;
  const { data, error } = await serviceDb().rpc('claim_offer', {
    p_name: v.name, p_phone: v.phone, p_email: v.email, p_consent: v.consent, p_wording: CONSENT,
    p_birth_day: v.birth_day ?? undefined, p_birth_month: v.birth_month ?? undefined,
  });
  if (error) { console.error('Offer sign-up failed:', error.message); return { error: 'Something went wrong. Please try again.' }; }
  const r = data as unknown as { status: string } & Omit<Coupon, 'name'>;
  return r.status === 'ok' ? { coupon: { name: v.name, code: r.code, percent: r.percent, min_order: r.min_order, expires_at: r.expires_at } } : { exists: true };
}

'use server';
import { randomUUID } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import type { z } from 'zod';
import type { Result } from '@/components/admin';
import { requireMember } from '@/lib/auth';
import { today } from '@/lib/format';
import { tooMany } from '@/lib/request';
import type { Photos } from '@/lib/site';
import { serviceDb, userDb } from '@/lib/supabase';
import { campaignSchema, firstError, hoursSchema, normaliseCode, productSchema, settingsSchema, staffSchema } from '@/lib/validate';

type Db = Awaited<ReturnType<typeof userDb>>;
const oops = (e: { message: string }): Result => { console.error('Admin action failed:', e.message); return { error: 'That could not be saved. Please try again.' }; };
const refreshSite = () => revalidatePath('/', 'layout');
const uuid = (v: unknown) => (/^[0-9a-f-]{36}$/.test(String(v)) ? String(v) : null);
const read = <S extends z.ZodType>(schema: S, form: FormData) => schema.safeParse(Object.fromEntries([...form].filter(([, v]) => typeof v === 'string')));

// Sign in ---------------------------------------------------------------------
export async function signIn(_: Result, form: FormData): Promise<Result> {
  if (await tooMany('login', 10, 900)) return { error: 'Too many tries. Wait 15 minutes and try again.' };
  const db = await userDb();
  const { data, error } = await db.auth.signInWithPassword({ email: String(form.get('email')).trim(), password: String(form.get('password')) });
  if (error) return { error: 'That email and password do not match.' };
  const { data: m } = await db.from('admin_users').select('role').eq('user_id', data.user.id).maybeSingle();
  if (!m) { await db.auth.signOut(); return { error: 'That email and password do not match.' }; }
  redirect(m.role === 'owner' ? '/admin' : '/admin/coupons');
}
export async function signOut() {
  await (await userDb()).auth.signOut();
  redirect('/admin/login');
}

// Photos ----------------------------------------------------------------------
const kinds: [string, (b: Buffer) => boolean][] = [
  ['jpeg', b => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['png', b => b.subarray(0, 4).toString('latin1') === '\x89PNG'],
  ['webp', b => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'],
];
async function upload(db: Db, file: FormDataEntryValue | null): Promise<{ path?: string; error?: string }> {
  if (!(file instanceof File) || !file.size) return {};
  if (file.size > 4_000_000) return { error: 'That photo is too large. Use one under 4 MB.' };
  const bytes = Buffer.from(await file.arrayBuffer());
  const kind = kinds.find(([, test]) => test(bytes))?.[0]; // look at the content, not the name
  if (!kind) return { error: 'Use a JPG, PNG or WebP photo.' };
  const path = `${randomUUID()}.${kind}`;
  const { error } = await db.storage.from('photos').upload(path, bytes, { contentType: `image/${kind}`, cacheControl: '31536000' });
  return error ? { error: 'The photo could not be uploaded. Please try again.' } : { path };
}
const discard = async (db: Db, path?: string | null) => { if (path) await db.storage.from('photos').remove([path]); };

// Products --------------------------------------------------------------------
export async function saveProduct(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireMember();
  const p = read(productSchema, form);
  if (!p.success) return { error: firstError(p.error) };
  const id = uuid(form.get('id'));
  const photo = await upload(db, form.get('photo'));
  if (photo.error) return { error: photo.error };
  const old = id ? (await db.from('products').select('image_path').eq('id', id).maybeSingle()).data : null;
  const row = { ...p.data, ...(photo.path ? { image_path: photo.path } : form.get('remove_photo') ? { image_path: null } : {}) };
  const { error } = id ? await db.from('products').update(row).eq('id', id) : await db.from('products').insert(row);
  if (error) { await discard(db, photo.path); return oops(error); }
  if ('image_path' in row) await discard(db, old?.image_path);
  refreshSite();
  redirect('/admin/products');
}
export async function toggleProduct(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireMember();
  const id = uuid(form.get('id')), value = form.get('value') === 'true';
  if (!id) return { error: 'Product not found.' };
  const { error } = await db.from('products').update(form.get('field') === 'sold_out' ? { sold_out: value } : { best_seller: value }).eq('id', id);
  if (error) return oops(error);
  refreshSite(); return { ok: 'Saved' };
}
export async function deleteProduct(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireMember();
  const id = uuid(form.get('id'));
  if (!id) return { error: 'Product not found.' };
  const { data, error } = await db.from('products').delete().eq('id', id).select('image_path').maybeSingle();
  if (error) return oops(error);
  await discard(db, data?.image_path);
  refreshSite(); redirect('/admin/products');
}

// Customers -------------------------------------------------------------------
export async function deleteCustomer(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireMember();
  const id = uuid(form.get('id'));
  if (!id) return { error: 'Customer not found.' };
  const { error } = await db.from('customers').delete().eq('id', id);
  if (error) return oops(error);
  revalidatePath('/admin', 'layout'); return { ok: 'Deleted' };
}

// Coupons (owner and staff) ---------------------------------------------------
export type Coupon = { status: 'valid' | 'used' | 'expired' | 'not_found' | 'redeemed'; code: string; name: string; offer: string; percent: number; min_order: number; expires_at: string; redeemed_at: string | null };
export async function lookUpCoupon(input: string, redeem: boolean): Promise<Coupon | { error: string }> {
  const { db } = await requireMember('staff');
  const code = normaliseCode(input);
  if (!code) return { error: 'Codes look like LEO-7K4P. Check it and try again.' };
  const { data, error } = await db.rpc(redeem ? 'redeem_coupon' : 'check_coupon', { p_code: code });
  if (error) { console.error('Coupon:', error.message); return { error: 'The code could not be checked. Please try again.' }; }
  return data as unknown as Coupon;
}

// Campaigns -------------------------------------------------------------------
export async function saveCampaign(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireMember();
  const c = read(campaignSchema, form);
  if (!c.success) return { error: firstError(c.error) };
  if (c.data.enabled && c.data.end_date && c.data.end_date < today()) return { error: 'These dates have passed. Choose new ones before switching it on.' };
  const id = uuid(form.get('id'));
  const { data, error } = id ? await db.from('campaigns').update(c.data).eq('id', id).select('id, enabled, next_run_at').single()
    : await db.from('campaigns').insert(c.data).select('id, enabled, next_run_at').single();
  if (error) return oops(error);
  if (data.enabled && !data.next_run_at) {
    await db.from('campaigns').update({ enabled: false }).eq('id', data.id);
    revalidatePath('/admin/campaigns');
    return { error: 'Saved, but left off: this has already been sent, or its dates have passed.' };
  }
  revalidatePath('/admin', 'layout'); redirect('/admin/campaigns');
}
export async function toggleCampaign(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireMember();
  const id = uuid(form.get('id')), enabled = form.get('value') === 'true';
  if (!id) return { error: 'Campaign not found.' };
  const { data, error } = await db.from('campaigns').update({ enabled }).eq('id', id).select('next_run_at').single();
  if (error?.code === '23514') return { error: 'Open it and confirm the dates first.' };
  if (error) return oops(error);
  if (enabled && !data.next_run_at) {
    await db.from('campaigns').update({ enabled: false }).eq('id', id);
    return { error: 'Already sent, or the dates have passed. Open it to choose new dates.' };
  }
  revalidatePath('/admin', 'layout'); return { ok: 'Saved' };
}
export async function deleteCampaign(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireMember();
  const id = uuid(form.get('id'));
  if (!id) return { error: 'Campaign not found.' };
  const { error } = await db.from('campaigns').delete().eq('id', id);
  if (error) return oops(error);
  revalidatePath('/admin', 'layout'); redirect('/admin/campaigns');
}

// Settings --------------------------------------------------------------------
export async function saveSettings(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireMember();
  const s = read(settingsSchema, form);
  if (!s.success) return { error: firstError(s.error) };
  const { error } = await db.from('settings').update(s.data).eq('id', 1);
  if (error) return oops(error);
  refreshSite(); return { ok: 'Saved' };
}
export async function saveHours(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireMember();
  const h = hoursSchema.safeParse(Array.from({ length: 7 }, (_, i) => ({ open: form.get(`open${i}`), close: form.get(`close${i}`), closed: form.has(`closed${i}`) })));
  if (!h.success) return { error: firstError(h.error) };
  const { error } = await db.from('settings').update({ hours: h.data }).eq('id', 1);
  if (error) return oops(error);
  refreshSite(); return { ok: 'Saved' };
}
export async function savePhoto(_: Result, form: FormData): Promise<Result> {
  const { db } = await requireMember();
  const slot = String(form.get('slot'));
  const { data, error } = await db.from('settings').select('photos').single();
  if (error) return oops(error);
  const photos = data.photos as Photos, gallery = photos.gallery ?? [];
  let old: string | undefined, next: Photos;
  if (form.get('remove')) {
    old = String(form.get('remove'));
    if (![photos.hero, photos.story, ...gallery].includes(old)) return { error: 'Photo not found.' };
    next = { hero: photos.hero === old ? undefined : photos.hero, story: photos.story === old ? undefined : photos.story, gallery: gallery.filter(g => g !== old) };
  } else {
    if (slot === 'gallery' && gallery.length >= 12) return { error: 'The gallery is full. Remove a photo first.' };
    const up = await upload(db, form.get('photo'));
    if (!up.path) return { error: up.error ?? 'Choose a photo first.' };
    if (slot === 'gallery') next = { ...photos, gallery: [...gallery, up.path] };
    else if (slot === 'hero' || slot === 'story') { old = photos[slot]; next = { ...photos, [slot]: up.path }; }
    else return { error: 'Unknown photo.' };
  }
  const { error: e } = await db.from('settings').update({ photos: JSON.parse(JSON.stringify(next)) }).eq('id', 1);
  if (e) return oops(e);
  await discard(db, old);
  refreshSite(); return { ok: 'Saved' };
}

// Team: creating logins needs the secret key, so the role check comes first. ---
export async function addMember(_: Result, form: FormData): Promise<Result> {
  await requireMember();
  const m = read(staffSchema, form);
  if (!m.success) return { error: firstError(m.error) };
  const db = serviceDb();
  const { data, error } = await db.auth.admin.createUser({ email: m.data.email, password: m.data.password, email_confirm: true });
  if (error) return error.code === 'email_exists' ? { error: 'That email already has a login.' } : oops(error);
  const { error: e } = await db.from('admin_users').insert({ user_id: data.user.id, email: m.data.email, role: m.data.role });
  if (e) { await db.auth.admin.deleteUser(data.user.id); return oops(e); }
  revalidatePath('/admin/settings'); return { ok: 'Added' };
}
export async function removeMember(_: Result, form: FormData): Promise<Result> {
  const { member } = await requireMember();
  const id = uuid(form.get('id'));
  if (!id || id === member.id) return { error: 'You cannot remove yourself.' };
  const db = serviceDb();
  // Only people on the team list, never any other Supabase user.
  const { data } = await db.from('admin_users').delete().eq('user_id', id).select('user_id').maybeSingle();
  if (!data) return { error: 'Not found.' };
  const { error } = await db.auth.admin.deleteUser(id);
  if (error) return oops(error);
  revalidatePath('/admin/settings'); return { ok: 'Removed' };
}

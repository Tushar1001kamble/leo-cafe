import pg from 'pg';
import { createClient } from '@supabase/supabase-js';
import { execSync } from 'node:child_process';

// These tests wipe customer data, so they only ever talk to the local Supabase.
const env = Object.fromEntries(
  execSync('npx supabase status -o env', { stdio: ['ignore', 'pipe', 'ignore'] }).toString()
    .split('\n').flatMap(l => { const m = /^(\w+)="?(.*?)"?$/.exec(l); return m ? [[m[1], m[2]]] : []; }));
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(env.API_URL ?? '')) throw new Error('Start the local database first: npx supabase start');

export const local = env as { API_URL: string; PUBLISHABLE_KEY: string; SECRET_KEY: string; DB_URL: string };
export const db = new pg.Client(local.DB_URL);
const opts = { auth: { persistSession: false } };
export const anon = () => createClient(local.API_URL, local.PUBLISHABLE_KEY, opts);
export const service = createClient(local.API_URL, local.SECRET_KEY, opts);

export const q = async (sql: string, ...p: unknown[]) => (await db.query(sql, p)).rows;
export const setClock = (t: string | null) => db.query(
  `create or replace function public.clock() returns timestamptz language sql stable set search_path = '' as $$ select ${t ? `'${t}+05:30'::timestamptz` : 'now()'} $$`);
export async function reset() {
  await setClock(null);
  await q('update public.settings set demo_since = null');
  await q('delete from public.customers');
  await q("delete from public.campaigns where name like 'T:%'");
  await q('update public.campaigns set enabled = false');
  await q('delete from public.rate_limits');
  await q("delete from vault.secrets where name like 'conn\\_%'");
  await q("update public.settings set site_url = ''");
  await q('update public.settings set test_mode = false, weekly_cap = 1, discount_percent = 25, coupon_days = 30');
}
export async function login(role: 'owner' | 'staff' | 'viewer') {
  const email = `test-${role}@example.com`, password = 'local-test-password';
  const { data } = await service.auth.admin.createUser({ email, password, email_confirm: true });
  if (data.user) await q('insert into public.admin_users (user_id, email, role) values ($1, $2, $3)', data.user.id, email, role);
  const c = anon();
  const { error } = await c.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return c;
}
let n = 0;
export async function customer(o: { consent?: boolean; email?: string; name?: string; birthday?: [number, number] } = {}) {
  const phone = `9198${String(++n).padStart(8, '0')}`;
  const [{ r }] = await q('select public.claim_offer($1, $2, $3, $4, $5, $6, $7) as r', o.name ?? 'Asha Rao', phone, o.email ?? '', o.consent ?? true, 'I agree', ...(o.birthday ?? [null, null]));
  const [{ id }] = await q('select id from public.customers where phone = $1', phone);
  return { id: id as string, phone, code: r.code as string };
}

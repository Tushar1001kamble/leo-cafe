import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { userDb } from './supabase';

export type Role = 'owner' | 'staff' | 'viewer';
/** The signed-in team member, checked with Supabase on every request. */
export const getMember = cache(async () => {
  const db = await userDb();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;
  const { data } = await db.from('admin_users').select('email, role').eq('user_id', user.id).maybeSingle();
  if (data?.role === 'viewer' && !(await db.rpc('is_viewer')).data) return null; // the demo is switched off
  return data && { id: user.id, email: data.email, role: data.role as Role };
});
/** Call first in every admin page, action and route. 'look' also lets demo visitors read; 'coupons' lets everyone on the team in. */
export async function requireMember(need: 'owner' | 'look' | 'coupons' = 'owner') {
  const member = await getMember();
  if (!member) redirect('/admin/login');
  if (need !== 'coupons' && member.role === 'staff') redirect('/admin/coupons');
  if (need === 'owner' && member.role === 'viewer') redirect('/admin');
  return { member, db: await userDb() };
}

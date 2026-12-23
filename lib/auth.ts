import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { userDb } from './supabase';

export type Role = 'owner' | 'staff';
/** The signed-in team member, checked with Supabase on every request. */
export const getMember = cache(async () => {
  const db = await userDb();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return null;
  const { data } = await db.from('admin_users').select('email, role').eq('user_id', user.id).maybeSingle();
  return data && { id: user.id, email: data.email, role: data.role as Role };
});
/** Call first in every admin page, action and route. */
export async function requireMember(role: Role = 'owner') {
  const member = await getMember();
  if (!member) redirect('/admin/login');
  if (role === 'owner' && member.role !== 'owner') redirect('/admin/coupons');
  return { member, db: await userDb() };
}

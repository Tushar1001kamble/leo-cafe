import type { Metadata } from 'next';
import { AdminNav } from '@/components/admin';
import { Lion } from '@/components/logo';
import { requireMember } from '@/lib/auth';
import { signOut } from '../actions';

export const metadata: Metadata = { title: { default: 'Admin', template: '%s · Leo Cafe admin' }, robots: { index: false } };
const owner: [string, string][] = [['/admin', 'Dashboard'], ['/admin/coupons', 'Coupons'], ['/admin/products', 'Products'], ['/admin/customers', 'Customers'],
  ['/admin/campaigns', 'Campaigns'], ['/admin/messages', 'Messages'], ['/admin/qr', 'QR code'], ['/admin/connections', 'Connections'], ['/admin/settings', 'Settings']];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { member } = await requireMember('staff');
  return (
    <div className="min-h-dvh text-base lg:grid lg:grid-cols-[15rem_1fr]">
      <aside className="bg-espresso text-cream lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:p-4">
        <div className="flex items-center justify-between px-4 py-3 lg:mb-4"><span className="flex items-center gap-2.5 font-display text-xl"><Lion className="size-8 text-[#e2a585]" />Leo Cafe</span>
          <form action={signOut} className="lg:hidden"><button className="min-h-11">Sign out</button></form></div>
        <AdminNav links={member.role === 'owner' ? owner : [['/admin/coupons', 'Coupons']]} />
        <form action={signOut} className="mt-auto hidden px-4 lg:block"><p className="truncate text-sm opacity-75">{member.email}</p><button className="min-h-11 underline underline-offset-4">Sign out</button></form>
      </aside>
      <main className="mx-auto w-full min-w-0 max-w-5xl px-5 py-8 sm:px-8 lg:py-10">{children}</main>
    </div>
  );
}

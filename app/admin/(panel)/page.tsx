import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { dateTime } from '@/lib/format';
import type { Photos } from '@/lib/site';
import { emailReady, getConnections, whatsappReady, type Connections } from '@/lib/connections';

export default async function Dashboard() {
  const { db, member } = await requireMember('look');
  const week = new Date(Date.now() - 7 * 864e5).toISOString();
  const viewer = member.role === 'viewer'; // real sign-ups and made-up ones are never counted together
  const rows = { count: 'exact', head: true } as const;
  const [total, fresh, consent, issued, used, sent, tested, next, settings, connections] = await Promise.all([
    db.from('customers').select('*', rows).eq('is_demo', viewer), db.from('customers').select('*', rows).eq('is_demo', viewer).gte('created_at', week), db.from('customers').select('*', rows).eq('is_demo', viewer).eq('marketing_opt_in', true),
    db.from('coupons').select('*, customers!inner (is_demo)', rows).eq('customers.is_demo', viewer), db.from('coupons').select('*, customers!inner (is_demo)', rows).eq('customers.is_demo', viewer).not('redeemed_at', 'is', null),
    db.from('message_logs').select('*, customers!inner (is_demo)', rows).eq('customers.is_demo', viewer).in('status', ['sent', 'delivered']), db.from('message_logs').select('*, customers!inner (is_demo)', rows).eq('customers.is_demo', viewer).eq('status', 'test'),
    db.from('campaigns').select('id, name, next_run_at').eq('enabled', true).order('next_run_at').limit(5),
    db.from('settings').select('address, phone, hours, photos, test_mode').single(), viewer ? {} as Connections : getConnections()]);
  const s = settings.data;
  const todo = [
    !s?.address && ['Add the cafe address', '/admin/settings'], !s?.phone && ['Add a phone number', '/admin/settings'],
    !(s?.hours as unknown[])?.length && ['Set opening hours', '/admin/settings'],
    !(s?.photos as Photos)?.hero && ['Add a home page photo', '/admin/settings'],
    !whatsappReady(connections) && ['Connect WhatsApp', '/admin/connections'], !emailReady(connections) && ['Connect email (optional)', '/admin/connections'],
    s?.test_mode && ['Test mode is on: messages are logged, not sent', '/admin/settings'],
  ].filter(Boolean) as [string, string][];
  const Stat = ({ n, label, note }: { n: number | null; label: string; note: string }) => (
    <div className="border-t-2 border-espresso pt-3"><p className="font-display text-5xl tabular-nums">{n ?? 0}</p><p className="mt-2 font-medium">{label}</p><p className="text-mocha">{note}</p></div>);
  return (
    <>
      <h1 className="text-4xl">Dashboard</h1>
      <div className="mt-8 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">
        <Stat n={total.count} label="Customers" note={`${consent.count ?? 0} get offers`} /><Stat n={fresh.count} label="New this week" note="Last 7 days" />
        <Stat n={issued.count} label="Coupons issued" note={`${used.count ?? 0} used`} /><Stat n={sent.count} label="Messages sent" note={`${tested.count ?? 0} logged in test mode`} />
      </div>
      <div className="mt-12 grid gap-10 lg:grid-cols-2">
        <section><h2 className="mb-3 text-2xl">Going out next</h2>
          {next.data?.length ? <ul>{next.data.map(c => <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-4 border-b border-line py-1"><Link className="link-tap" href={`/admin/campaigns/${c.id}`}>{c.name}</Link><span>{c.next_run_at && dateTime(c.next_run_at)}</span></li>)}</ul>
            : <p>No campaigns are switched on. <Link className="link" href="/admin/campaigns">Choose some</Link></p>}</section>
        {!viewer && todo.length > 0 && <section><h2 className="mb-3 text-2xl">Before you open</h2><ul>{todo.map(([t, href]) => <li key={t} className="border-b border-line py-3"><Link className="link" href={href}>{t}</Link></li>)}</ul></section>}
      </div>
    </>
  );
}

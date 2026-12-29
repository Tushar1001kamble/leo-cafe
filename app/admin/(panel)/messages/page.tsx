import type { Metadata } from 'next';
import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { dateTime } from '@/lib/format';

export const metadata: Metadata = { title: 'Messages' };
const statuses = ['queued', 'sent', 'delivered', 'failed', 'test', 'skipped'];
const names: Record<string, string> = { sending: 'Sending', test: 'Test only', skipped: 'Cancelled' };
const label = (s: string) => names[s] ?? s[0].toUpperCase() + s.slice(1);
export default async function Messages({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const { db, member } = await requireMember('look');
  const { status, page: p } = await searchParams;
  const page = Math.max(1, Math.min(9999, Math.trunc(Number(p)) || 1));
  let query = db.from('message_logs').select('id, kind, channel, status, body, code, error, attempts, created_at, customers!inner (name, phone, is_demo), campaigns (name)').eq('customers.is_demo', member.role === 'viewer').order('created_at', { ascending: false }).order('id').range((page - 1) * 50, page * 50);
  if (status && statuses.includes(status)) query = query.eq('status', status);
  const { data } = await query;
  const to = (o: Record<string, string>) => `/admin/messages?${new URLSearchParams({ ...(status && { status }), ...o })}`;
  return (
    <>
      <h1 className="text-4xl">Messages</h1>
      <nav aria-label="Status" className="mt-6 flex flex-wrap gap-2">{['', ...statuses].map(s => <Link key={s} href={s ? `/admin/messages?status=${s}` : '/admin/messages'} aria-current={(status ?? '') === s ? 'page' : undefined} className="flex min-h-11 items-center rounded-full border border-espresso/25 px-4 aria-[current=page]:bg-espresso aria-[current=page]:text-cream">{s ? label(s) : 'All'}</Link>)}</nav>
      <ul className="mt-6">{data?.slice(0, 50).map(m => (
        <li key={m.id} className="grid gap-x-6 border-t border-line py-4 sm:grid-cols-[1fr_auto]">
          <div className="min-w-0"><p><strong className="font-medium">{m.customers?.name}</strong> <span className="text-mocha">+{m.customers?.phone}</span></p><p className="break-words">{m.body} <span className="whitespace-nowrap text-mocha">Code {m.code}</span></p>{m.error && <p className="text-[#9b2c1d]">{m.error}</p>}</div>
          <div className="text-mocha sm:text-right"><p className="font-medium text-espresso">{label(m.status)}</p><p>{m.kind === 'welcome' ? 'Welcome' : m.campaigns?.name ?? 'Deleted campaign'}, {m.channel === 'email' ? 'email' : 'WhatsApp'}</p><p>{dateTime(m.created_at)}</p></div>
        </li>))}</ul>
      {!data?.length && <p className="mt-6">No messages here yet.</p>}
      <div className="mt-6 flex gap-4">{page > 1 && <Link className="btn-quiet btn-sm" href={to({ page: String(page - 1) })}>Newer</Link>}{data && data.length > 50 && <Link className="btn-quiet btn-sm" href={to({ page: String(page + 1) })}>Older</Link>}</div>
    </>
  );
}

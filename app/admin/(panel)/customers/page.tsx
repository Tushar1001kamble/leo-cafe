import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm } from '@/components/admin';
import { requireMember } from '@/lib/auth';
import { MONTHS, date } from '@/lib/format';
import { deleteCustomer } from '../../actions';

export const metadata: Metadata = { title: 'Customers' };
const SIZE = 50;
export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string; show?: string; page?: string }> }) {
  const { db, member } = await requireMember('look');
  const { q = '', show = '', page: pageText } = await searchParams;
  const page = Math.max(1, Math.min(9999, Math.trunc(Number(pageText)) || 1));
  let query = db.from('customers').select('*, consents (granted, wording, source, created_at), coupons (code, redeemed_at)', { count: 'exact' })
    .order('created_at', { ascending: false }).order('id').order('created_at', { referencedTable: 'consents', ascending: false }).range((page - 1) * SIZE, page * SIZE - 1);
  // The owner's list and sheet hold real sign-ups; made-up demo customers are a separate view.
  query = query.eq('is_demo', member.role === 'viewer' || show === 'sample');
  const text = String(q).replace(/[^\p{L}\p{M}\p{N}@.+\s-]/gu, '').trim(); // nothing that means something in a filter
  if (text) {
    const digits = text.replace(/\D/g, '');
    query = query.or([`name.ilike."%${text}%"`, `email.ilike."%${text}%"`, ...(digits.length > 2 ? [`phone.like."%${digits}%"`] : [])].join(','));
  }
  if (show === 'yes' || show === 'no') query = query.eq('marketing_opt_in', show === 'yes');
  if (show === 'birthday') query = query.eq('birth_month', Number(new Date().toLocaleString('en', { timeZone: 'Asia/Kolkata', month: 'numeric' })));
  if (show === 'new') query = query.gte('created_at', new Date(Date.now() - 7 * 864e5).toISOString());
  const { data, count, error } = await query;
  const pages = Math.ceil((count ?? 0) / SIZE);
  const to = (n: number) => `/admin/customers?${new URLSearchParams({ q, show, page: String(n) })}`;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-4xl">Customers</h1><a href="/admin/customers/export" className="btn-quiet" download>Download sheet</a></div>
      <form className="mt-6 flex flex-wrap gap-3">
        <input className="input max-w-xs" type="search" name="q" defaultValue={q} placeholder="Name, phone or email" aria-label="Search customers" />
        <select className="input w-auto" name="show" defaultValue={show} aria-label="Filter"><option value="">Everyone</option><option value="yes">Gets offers</option><option value="no">No offers</option><option value="new">New this week</option><option value="birthday">Birthday this month</option>{member.role === 'owner' && <option value="sample">Made-up demo customers</option>}</select>
        <button className="btn-quiet">Search</button>
      </form>
      <p className="mt-5 text-mocha">{error ? 'The list could not be loaded. Try again.' : `${count} ${count === 1 ? 'customer' : 'customers'}`}</p>
      <ul className="mt-2">{data?.map(c => (
        <li key={c.id} className="border-t border-line"><details className="group py-1">
          <summary className="flex min-h-14 flex-wrap items-center gap-x-5 gap-y-0.5 py-2">
            <span className="min-w-40 flex-1 font-medium">{c.name}</span><span className="tabular-nums">+{c.phone}</span>
            <span className={`rounded-full px-3 py-0.5 text-sm ${c.marketing_opt_in ? 'bg-sage-light text-sage-dark' : 'bg-sand text-mocha'}`}>{c.marketing_opt_in ? 'Gets offers' : 'No offers'}</span><span className="text-mocha">{date(c.created_at)}</span>
          </summary>
          <div className="grid gap-5 pb-5 pt-2 sm:grid-cols-2">
            <div className="space-y-1"><p>Email: {c.email || 'not given'}</p><p>Birthday: {c.birth_day && c.birth_month ? `${c.birth_day} ${MONTHS[c.birth_month - 1]}` : 'not given'}</p>
              <p>Coupons: {c.coupons.map(k => `${k.code}${k.redeemed_at ? ' (used)' : ''}`).join(', ')}</p></div>
            <div><p className="font-medium">Consent</p>{c.consents.length ? c.consents.map((k, i) => <p key={i} className="text-mocha">{k.granted ? 'Agreed' : 'Stopped'} {date(k.created_at)}, {k.source}: “{k.wording}”</p>) : <p className="text-mocha">Never given</p>}</div>
            <ActionForm action={deleteCustomer} submit="Delete this customer's data" quiet confirm={`Delete everything about ${c.name}? This cannot be undone.`}><input type="hidden" name="id" value={c.id} /></ActionForm>
          </div>
        </details></li>))}</ul>
      {pages > 1 && <nav aria-label="Pages of customers" className="mt-6 flex items-center gap-4">{page > 1 && <Link className="btn-quiet btn-sm" href={to(page - 1)}>Previous</Link>}<span>Page {page} of {pages}</span>{page < pages && <Link className="btn-quiet btn-sm" href={to(page + 1)}>Next</Link>}</nav>}
    </>
  );
}

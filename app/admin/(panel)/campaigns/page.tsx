import type { Metadata } from 'next';
import Link from 'next/link';
import { Toggle } from '@/components/admin';
import { requireMember } from '@/lib/auth';
import { DAYS, clock, date, dateTime } from '@/lib/format';
import { toggleCampaign } from '../../actions';

export const metadata: Metadata = { title: 'Campaigns' };
export default async function Campaigns() {
  const { db } = await requireMember('look');
  const [{ data: list }, { data: results }, { data: s }] = await Promise.all([
    db.from('campaigns').select('*').order('start_date').order('name'), db.from('campaign_results').select('*'), db.from('settings').select('test_mode, weekly_cap').single()]);
  const groups: [string, string, string[]][] = [
    ['Automatic offers', 'These repeat on their own while they are switched on.', ['birthday', 'weekly', 'monthly']],
    ['Festivals and seasons', 'Many festival dates change each year. Open each one, check its dates, then switch it on.', ['festival', 'season']],
    ['One-time offers', 'Sent once, on the date you choose.', ['one_time']]];
  type C = NonNullable<typeof list>[number];
  const when = (c: C) => c.kind === 'birthday' ? `On each customer's birthday, ${clock(c.send_time)}` : c.kind === 'weekly' ? `Every ${DAYS[c.weekday!]}, ${clock(c.send_time)}`
    : c.kind === 'monthly' ? `Day ${c.month_day} of each month, ${clock(c.send_time)}` : `${date(c.start_date)} to ${date(c.end_date!)}, sent ${clock(c.send_time)}`;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-4xl">Campaigns</h1><Link href="/admin/campaigns/new" className="btn">New campaign</Link></div>
      <p className="mt-3 max-w-prose">Offers go only to customers who agreed, between 10 AM and 8 PM, and no more than {s?.weekly_cap} a week each. Birthday messages are always sent.</p>
      {s?.test_mode && <p className="mt-4 rounded-xl bg-sand px-4 py-3">Test mode is on, so nothing is really sent. <Link className="link" href="/admin/settings">Change in Settings</Link></p>}
      {groups.map(([title, note, kinds]) => {
        const items = list?.filter(c => kinds.includes(c.kind)) ?? [];
        return <section key={title} className="mt-10"><h2 className="text-2xl">{title}</h2><p className="mb-3 text-mocha">{note}</p>
          {items.length ? <ul>{items.map(c => {
            const r = results?.find(x => x.campaign_id === c.id);
            const unconfirmed = kinds.includes('festival') && !c.date_confirmed;
            return <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line py-4">
              <div className="min-w-0 flex-1 basis-72"><Link href={`/admin/campaigns/${c.id}`} className="link text-lg">{c.name}</Link>
                <p>{c.discount_percent}% off. {when(c)}</p>
                <p className="text-mocha">{c.enabled && c.next_run_at ? `Next: ${dateTime(c.next_run_at)}. ` : ''}{r && (r.sent || r.failed || r.waiting || r.tested || r.redeemed) ? `Sent ${r.sent}, delivered ${r.delivered}, failed ${r.failed}, waiting ${r.waiting}, coupons used ${r.redeemed}${r.tested ? `, test ${r.tested}` : ''}` : 'Nothing sent yet'}</p></div>
              {unconfirmed ? <Link href={`/admin/campaigns/${c.id}`} className="btn-quiet btn-sm">Confirm dates</Link> : <Toggle action={toggleCampaign} id={c.id} on={c.enabled} label={c.enabled ? 'On' : 'Off'} />}
            </li>; })}</ul> : <p>None yet.</p>}
        </section>; })}
    </>
  );
}

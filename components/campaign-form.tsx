'use client';
import { useState } from 'react';
import { saveCampaign } from '@/app/admin/actions';
import type { Database } from '@/lib/database.types';
import { DAYS } from '@/lib/format';
import { ActionForm } from './admin';

type Row = Database['public']['Tables']['campaigns']['Row'];
const kinds = [['weekly', 'Weekly'], ['monthly', 'Monthly'], ['birthday', 'Birthday'], ['festival', 'Festival'], ['season', 'Season'], ['one_time', 'One time']];

export function CampaignForm({ c, today }: { c: Row | null; today: string }) {
  const [kind, setKind] = useState(c?.kind ?? 'one_time');
  const [message, setMessage] = useState(c?.message ?? 'Enjoy {{offer}} on your next visit.');
  const [percent, setPercent] = useState(String(c?.discount_percent ?? 15));
  const repeats = ['weekly', 'monthly', 'birthday'].includes(kind), fest = kind === 'festival' || kind === 'season';
  const sample: Record<string, string> = { name: 'Asha', offer: `${percent || 0}% off`, code: 'LEO-7K4P', expiry: '30 Jan 2027' };
  const text = message.replace(/\{\{(\w+)\}\}/g, (all, k) => sample[k] ?? all).replace(/\s+/g, ' ');
  return (
    <ActionForm action={saveCampaign} submit="Save campaign">
      {c && <input type="hidden" name="id" value={c.id} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="name">Name</label><input className="input" id="name" name="name" required maxLength={80} defaultValue={c?.name} /><p className="hint">Also used as the email subject.</p></div>
        <div><label className="label" htmlFor="kind">Type</label><select className="input" id="kind" name="kind" value={kind} onChange={e => setKind(e.target.value)}>{kinds.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      </div>
      <div><label className="label" htmlFor="message">Message</label>
        <textarea className="input" id="message" name="message" rows={3} required maxLength={600} value={message} onChange={e => setMessage(e.target.value)} />
        <p className="hint">You can use {'{{name}}, {{offer}}, {{code}} and {{expiry}}'}. The greeting, code and expiry are added for you.</p>
        <div className="mt-3 max-w-md rounded-2xl rounded-tl-sm bg-sage-light px-4 py-3"><span className="sr-only">Preview: </span>Hi Asha, here is an offer from Leo Cafe. {text} Show code LEO-7K4P at the counter before 30 Jan 2027. Reply STOP to stop these messages.</div></div>
      <div className="grid gap-5 sm:grid-cols-3">
        <div><label className="label" htmlFor="discount">Discount (%)</label><input className="input" id="discount" name="discount_percent" type="number" min={1} max={100} required value={percent} onChange={e => setPercent(e.target.value)} /></div>
        <div><label className="label" htmlFor="coupon_days">Code works for (days)</label><input className="input" id="coupon_days" name="coupon_days" type="number" min={1} max={90} required defaultValue={c?.coupon_days ?? 7} /></div>
        <div><label className="label" htmlFor="send_time">Send at</label><input className="input" id="send_time" name="send_time" type="time" min="10:00" max="19:30" required defaultValue={c?.send_time.slice(0, 5) ?? '11:00'} /></div>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        {kind === 'weekly' && <div><label className="label" htmlFor="weekday">Day</label><select className="input" id="weekday" name="weekday" defaultValue={c?.weekday ?? 5}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></div>}
        {kind === 'monthly' && <div><label className="label" htmlFor="month_day">Day of the month</label><input className="input" id="month_day" name="month_day" type="number" min={1} max={31} required defaultValue={c?.month_day ?? 1} /></div>}
        <div><label className="label" htmlFor="start_date">Start date</label><input className="input" id="start_date" name="start_date" type="date" required defaultValue={c?.start_date ?? today} /></div>
        <div><label className="label" htmlFor="end_date">End date{repeats && ' (optional)'}</label><input className="input" id="end_date" name="end_date" type="date" required={!repeats} defaultValue={c?.end_date ?? ''} /></div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label className="label" htmlFor="audience">Send to</label><select className="input" id="audience" name="audience" defaultValue={c?.audience ?? 'all'}><option value="all">Everyone who agreed</option><option value="new">Joined in the last 30 days</option><option value="visited">Have used a coupon</option><option value="not_visited">Have not used a coupon yet</option></select></div>
        <div><label className="label" htmlFor="channel">Channel</label><select className="input" id="channel" name="channel" defaultValue={c?.channel ?? 'auto'}><option value="auto">WhatsApp, then email if it fails</option><option value="whatsapp">WhatsApp only</option><option value="email">Email only</option></select></div>
      </div>
      {fest && <label className="flex items-start gap-3"><input type="checkbox" className="check" name="date_confirmed" defaultChecked={c?.date_confirmed} /><span>I have checked that these dates are right for this year</span></label>}
      <label className="flex items-start gap-3"><input type="checkbox" className="check" name="enabled" defaultChecked={c?.enabled} /><span>Switched on<span className="hint block">If the send time has already passed on a running offer, it goes out within a minute or two.</span></span></label>
    </ActionForm>
  );
}

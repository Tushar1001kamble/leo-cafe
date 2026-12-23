'use client';
import { useRef, useState, useTransition } from 'react';
import { lookUpCoupon, type Coupon } from '@/app/admin/actions';
import { date, dateTime, rupees } from '@/lib/format';

export function CouponDesk() {
  const [found, setFound] = useState<Coupon | { error: string } | null>(null);
  const [busy, start] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const go = (code: string, redeem: boolean) => start(async () => {
    try { setFound(await lookUpCoupon(code, redeem)); } catch { setFound({ error: 'No connection. Check the internet and look the code up again.' }); }
  });
  const again = () => { setFound(null); if (input.current) { input.current.value = ''; input.current.focus(); } };
  const c = found && 'status' in found ? found : null;
  const good = c?.status === 'valid' || c?.status === 'redeemed';
  return (
    <>
      <form className="flex gap-3" onSubmit={e => { e.preventDefault(); go(input.current!.value, false); }}>
        <input ref={input} className="input min-h-14 flex-1 text-2xl uppercase tracking-wider" aria-label="Coupon code" placeholder="LEO-7K4P" autoComplete="off" autoCapitalize="characters" spellCheck={false} required maxLength={12} onChange={() => setFound(null)} />
        <button className="btn min-h-14" disabled={busy}>Check</button>
      </form>
      <div role="status" className="mt-6">
        {found && 'error' in found && <p className="font-medium text-[#9b2c1d]">{found.error}</p>}
        {c?.status === 'not_found' && <p className="card font-medium text-[#9b2c1d]">No coupon has that code. Check the letters and try again.</p>}
        {c && c.status !== 'not_found' && (
          <div className={`rounded-card p-6 ${good ? 'bg-sage-light' : 'bg-[#f6ddd3]'}`}>
            <h2 className="text-3xl">{{ valid: 'Valid', redeemed: `Done. Take ${c.percent}% off`, used: 'Already used', expired: 'Expired' }[c.status]}</h2>
            <p className="mt-3 text-lg"><strong>{c.percent}% off</strong> for {c.name}</p>
            <p>{c.offer}{Number(c.min_order) > 0 && `, on orders of ${rupees(c.min_order)} or more`}</p>
            <p>{c.redeemed_at ? `Used ${dateTime(c.redeemed_at)}` : `Valid until ${date(c.expires_at)}`}</p>
            {c.status === 'valid' ? <button className="btn mt-5 w-full text-lg" disabled={busy} onClick={() => go(c.code, true)}>Mark as used</button> : <button className="btn-quiet mt-5" onClick={again}>Check another</button>}
          </div>)}
      </div>
    </>
  );
}

'use client';
import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import { claimOffer, type Claim, type Coupon } from '@/app/offer/actions';
import { MONTHS, date, rupees } from '@/lib/format';
import { CONSENT } from '@/lib/validate';
import { Lion } from './logo';

const KEY = 'leo-coupon'; // lets the customer reopen their code on the same phone
export function OfferForm({ token, percent }: { token: string; percent: number }) {
  const [saved, setSaved] = useState<Coupon | null>(null);
  const [result, setResult] = useState<Claim | null>(null);
  const [offers, setOffers] = useState(false);
  const [busy, start] = useTransition();
  useEffect(() => { try { const c = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (c && new Date(c.expires_at) > new Date()) setSaved(c); } catch { /* storage is blocked */ } }, []);
  const coupon = result && 'coupon' in result ? result.coupon : saved;
  if (coupon) return <Ticket c={coupon} />;
  if (result && 'exists' in result) return (
    <div role="status" className="mt-8"><h1 className="text-4xl">Good to see you again!</h1><p className="mt-4 text-lg">This number has already had its welcome offer. If you have not used your code yet, ask at the counter and we will help.</p><Link href="/menu" className="btn mt-7">View Menu</Link></div>);
  const bad = result && 'error' in result ? result : null;
  const err = (f: string) => bad?.field === f && <p id={`${f}-error`} role="alert" className="mt-1.5 font-medium text-[#9b2c1d]">{bad.error}</p>;
  const props = (f: string) => ({ id: f, name: f, 'aria-invalid': bad?.field === f || undefined, 'aria-describedby': bad?.field === f ? `${f}-error` : undefined });
  return (
    <>
      <h1 className="mt-6 text-[2.500rem] sm:text-5xl">Welcome to Leo Cafe! Get {percent}% off today.</h1>
      <form noValidate className="mt-7 space-y-5" onChange={() => bad && setResult(null)} onSubmit={e => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        start(async () => {
          try {
            const r = await claimOffer(fd);
            if ('coupon' in r) { try { localStorage.setItem(KEY, JSON.stringify(r.coupon)); } catch { /* still shown on screen */ } window.scrollTo(0, 0); }
            setResult(r);
            if ('error' in r && r.field) document.getElementById(r.field)?.focus();
          } catch { setResult({ error: 'No connection. Please check your internet and try again.' }); }
        });
      }}>
        <input type="hidden" name="token" value={token} />
        <div aria-hidden="true" className="absolute -left-[9999px]"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <div><label className="label" htmlFor="name">Name</label><input className="input" {...props('name')} autoComplete="name" maxLength={80} />{err('name')}</div>
        <div><label className="label" htmlFor="phone">WhatsApp number</label><input className="input" {...props('phone')} type="tel" autoComplete="tel" defaultValue="+91 " maxLength={24} />{err('phone')}</div>
        <div><label className="label" htmlFor="email">Email (optional)</label><input className="input" {...props('email')} type="email" autoComplete="email" maxLength={200} />{err('email')}</div>
        <label className="flex items-start gap-3 py-1"><input type="checkbox" className="check" name="consent" checked={offers} onChange={e => setOffers(e.target.checked)} /><span>{CONSENT}</span></label>
        {offers && <fieldset className="rounded-card bg-sage-light p-4"><legend className="sr-only">Your birthday</legend><p className="label">Your birthday, for a birthday treat</p>
          <div className="grid grid-cols-[1fr_1.6fr] gap-3">
            <select className="input" {...props('birth_day')} aria-label="Day" defaultValue=""><option value="" disabled>Day</option>{Array.from({ length: 31 }, (_, i) => <option key={i}>{i + 1}</option>)}</select>
            <select className="input" name="birth_month" aria-label="Month" defaultValue=""><option value="" disabled>Month</option>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>
          </div>{err('birth_day')}</fieldset>}
        <button className="btn w-full text-lg" disabled={busy}>{busy ? 'Getting your coupon' : `Get my ${percent}% off`}</button>
        {bad && !bad.field && <p role="alert" className="font-medium text-[#9b2c1d]">{bad.error}</p>}
      </form>
    </>
  );
}

function Ticket({ c }: { c: Coupon }) {
  return (
    <section className="rise mt-6" aria-live="polite">
      <h1 className="text-4xl">Here is your coupon, {c.name.split(' ')[0]}</h1>
      <div className="mt-6 overflow-hidden rounded-[1.75rem] bg-terracotta text-center text-cream">
        <div className="px-6 pb-8 pt-7"><Lion className="mx-auto size-14" /><p className="mt-2 text-lg">{c.name}</p><p className="font-display text-7xl font-medium tracking-tight">{c.percent}% off</p></div>
        <div className="relative border-t-2 border-dashed border-cream/60 px-6 pb-8 pt-8 before:absolute before:-left-4 before:-top-4 before:size-8 before:rounded-full before:bg-cream after:absolute after:-right-4 after:-top-4 after:size-8 after:rounded-full after:bg-cream">
          <p className="font-display text-[2.75rem] font-semibold leading-none tracking-wide">{c.code}</p>
          <p className="mt-4">Valid until {date(c.expires_at)}{Number(c.min_order) > 0 && <><br />On orders of {rupees(c.min_order)} or more</>}</p></div>
      </div>
      <p className="mt-6 text-lg">Show this screen at the counter before you pay. It works once, so take a screenshot to keep it safe.</p>
      <Link href="/menu" className="btn-quiet mt-6 w-full">View Menu</Link>
    </section>
  );
}

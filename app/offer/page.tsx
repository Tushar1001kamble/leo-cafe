import type { Metadata } from 'next';
import Link from 'next/link';
import { DemoBar } from '@/components/demo';
import { OfferForm } from '@/components/offer-form';
import { Logo } from '@/components/logo';
import { formToken } from '@/lib/request';
import { getSite } from '@/lib/site';

export const dynamic = 'force-dynamic'; // each visit gets its own form token
export const metadata: Metadata = { title: 'Welcome offer' };
export default async function Offer() {
  const s = await getSite();
  return (
    <div className="min-h-dvh bg-blush">
    {s.demo && <DemoBar />}
    <main className="mx-auto w-full max-w-lg px-5 pb-12 pt-5">
      <Link href="/" aria-label="Leo Cafe, home" className="inline-flex min-h-12 items-center"><Logo /></Link>
      <OfferForm token={formToken()} percent={s.discount_percent} demo={s.demo} live={s.live} />
      <p className="mt-8 text-sm text-mocha">We use your details for this coupon and, if you tick the box, for offers. <Link className="underline underline-offset-2" href="/privacy">Privacy policy</Link></p>
    </main></div>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { REPO, TryAdmin } from '@/components/demo';
import { TreatArt } from '@/components/hero-art';
import { getSite } from '@/lib/site';

export const metadata: Metadata = { title: 'How it works' };
const steps = [
  ['Scan', 'A card on each table carries a QR code. It opens the offer page. Customers never need an account.'],
  ['Sign up', 'They enter a name and WhatsApp number, and choose whether they want offers. That choice is saved with its date and exact wording.'],
  ['Get a coupon', 'A unique code appears at once. Each phone number gets one welcome offer.'],
  ['Use it', 'Staff type the code in the admin panel. The database marks it as used in a single step, so it cannot be used twice.'],
  ['Come back', 'Every minute a timer looks for offers that are due: weekly, monthly, festivals and birthdays. Only customers who agreed get them.'],
];
const built = [
  ['Website and admin', 'Next.js and TypeScript with Tailwind CSS, hosted on Vercel.'],
  ['Data and rules', 'Supabase Postgres. Coupon and campaign rules live in the database, so nothing can skip them.'],
  ['Messages', 'WhatsApp Business Cloud API, with email as the fallback. Failed messages are retried up to three times.'],
  ['Privacy', 'Row-level security keeps customer details from the public. Replying STOP or pressing unsubscribe works on its own.'],
  ['Tests', 'Automated tests cover coupons, consent, scheduling, retries and webhooks against a real Postgres database.'],
];
export default async function HowItWorks() {
  const { demo, live } = await getSite();
  if (!demo) notFound();
  return (
    <>
      <section className="bg-blush"><div className="wrap grid items-center gap-8 py-12 sm:py-16 lg:grid-cols-[1.3fr_1fr]">
        <div><h1 className="text-5xl sm:text-6xl">From a QR code to a regular customer</h1>
          <p className="mt-5 max-w-prose text-lg">Leo Cafe is a concept project: a working website, coupon system and automatic messaging for a small cafe. Try it from both sides of the counter.</p>
          <div className="mt-8 flex flex-wrap gap-3"><Link className="btn" href="/offer">Claim a coupon</Link><TryAdmin /></div></div>
        <TreatArt className="w-full max-w-md justify-self-center" /></div></section>
      <section className="wrap py-16"><h2 className="mb-8 text-4xl">What happens</h2>
        <ol>{steps.map(([t, d], i) => <li key={t} className="grid gap-x-8 border-t border-line py-5 sm:grid-cols-[3rem_12rem_1fr]"><span className="font-display text-2xl text-berry">{i + 1}</span><h3 className="text-2xl">{t}</h3><p className="mt-1 max-w-prose sm:mt-0">{d}</p></li>)}</ol></section>
      <section className="bg-sage-light"><div className="wrap py-16"><h2 className="mb-8 text-4xl">How it is built</h2>
        <dl className="grid gap-x-12 gap-y-7 md:grid-cols-2">{built.map(([t, d]) => <div key={t}><dt className="font-display text-xl font-medium">{t}</dt><dd className="mt-1">{d}</dd></div>)}</dl>
        <a className="btn-quiet mt-10 bg-paper" href={REPO} rel="noopener">See the code on GitHub</a></div></section>
      <section className="wrap max-w-3xl! py-16"><h2 className="mb-4 text-3xl">What is different in this demo</h2>
        <ul className="list-disc space-y-2 pl-6"><li>{live ? 'Messages are real. If you tick the box when you sign up, offers go to the number and email you entered. Reply STOP or press unsubscribe to end them.' : 'Messages are written and logged on schedule, but not sent. After you sign up you see the message you would have received.'}</li>
          <li>The customers in the demo admin are made up. What you type in the offer form is saved privately and never shown there.</li><li>Demo visitors can look at every admin page but cannot change anything, except use the code they claimed.</li></ul></section>
    </>
  );
}

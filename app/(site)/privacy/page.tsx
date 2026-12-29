import type { Metadata } from 'next';
import { Todo } from '@/components/bits';
import { REPO } from '@/components/demo';
import { getSite } from '@/lib/site';

export const metadata: Metadata = { title: 'Privacy policy' };
export default async function Privacy() {
  const s = await getSite();
  const contact = s.email || s.phone;
  return (
    <div className="wrap max-w-3xl! py-12 sm:py-16 [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-2xl [&_li]:mt-2 [&_ul]:list-disc [&_ul]:pl-6">
      <h1 className="text-5xl sm:text-6xl">Privacy policy</h1>
      <p className="mt-6 text-lg">This page explains what Leo Cafe keeps about you when you use our welcome offer.</p>
      {s.demo && <p className="mt-5 rounded-card bg-blush p-5"><strong className="font-medium">This is a portfolio demo, not a real cafe.</strong> The form does save what you type. Only the person who built this site can see it{s.live ? '. If you tick the box, you get real messages until you stop them.' : ', and no messages are sent. You can use a made-up name and number.'} To have your entry deleted, get in touch through the <a className="link" href={REPO} rel="noopener">project on GitHub</a>.</p>}
      <h2>What we collect</h2>
      <ul>
        <li>Your name and WhatsApp number, and your email if you give it.</li>
        <li>Your birthday (day and month, not the year), only if you tick the box to receive our offers.</li>
        <li>Your coupon codes and whether they were used.</li>
        <li>Your choice about receiving offers, with the date, time and wording you agreed to.</li>
        <li>A record of the messages we sent you.</li>
      </ul>
      <h2>Why we collect it</h2>
      <ul>
        <li>To give each customer one welcome offer.</li>
        <li>To send weekly, monthly, festival and birthday offers, only if you ticked the box to receive them.</li>
      </ul>
      <h2>Who handles it</h2>
      <p>We never sell your details. These companies process them for us: Supabase (database), Vercel (website), Meta (WhatsApp messages) and Google or Resend (email).</p>
      <h2>Stopping messages</h2>
      <p>Reply STOP to any WhatsApp offer, or use the unsubscribe link in any email. It takes effect straight away.</p>
      <h2>Seeing, correcting or deleting your data</h2>
      <p>Ask at the counter or contact us{contact ? <> at <strong>{contact}</strong></> : ''}. We will delete your details, coupons and message history. We keep them until you ask.</p>
      {!contact && !s.demo && <p className="mt-4"><Todo>Placeholder: a contact appears here once it is added in Admin</Todo></p>}
    </div>
  );
}

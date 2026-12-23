import type { Metadata } from 'next';
import Link from 'next/link';
import { Logo } from '@/components/logo';

export const metadata: Metadata = { title: 'Unsubscribe', robots: { index: false }, referrer: 'no-referrer' };
export default async function Unsubscribe({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ done?: string }> }) {
  const { token } = await params, { done } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center px-5 py-10"><Logo />
      {done ? <><h1 className="mt-8 text-4xl">You are unsubscribed</h1><p className="mt-4">We will not send you any more offers. Coupons you already have still work.</p><Link href="/" className="link mt-6">Visit Leo Cafe</Link></>
        : <><h1 className="mt-8 text-4xl">Stop offers from Leo Cafe?</h1><p className="mt-4">This stops both WhatsApp and email offers.</p>
          <form method="post" action={`/api/unsubscribe/${encodeURIComponent(token)}`} className="mt-6"><button className="btn">Unsubscribe</button></form></>}
    </main>
  );
}

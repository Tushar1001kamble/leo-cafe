import Link from 'next/link';
import { DemoBar } from '@/components/demo';
import { Header } from '@/components/header';
import { Lion } from '@/components/logo';
import { Todo } from '@/components/bits';
import { getSite } from '@/lib/site';

export const revalidate = 300; // and at once whenever the owner saves a change

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const s = await getSite();
  return (
    <div className="flex min-h-dvh flex-col" data-demo={s.demo || undefined}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-paper focus:p-4">Skip to content</a>
      {s.demo && <DemoBar />}
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <footer className="bg-espresso text-cream">
        <div className="wrap grid gap-10 py-14 sm:grid-cols-3">
          <div><Lion className="size-14 text-[#e2a585]" /><p className="mt-3 font-display text-3xl">Leo Cafe</p></div>
          <address className="space-y-2 not-italic [&_.todo]:border-cream/50 [&_.todo]:text-cream/85">
            <p>{s.address || <Todo>Placeholder: address</Todo>}</p>
            <p>{s.phone ? <a className="hover:underline" href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a> : !s.demo && <Todo>Placeholder: phone</Todo>}</p>
            {s.email && <p><a className="hover:underline" href={`mailto:${s.email}`}>{s.email}</a></p>}
          </address>
          <nav aria-label="Footer" className="flex flex-col items-start [&>a]:py-2 [&>a:hover]:underline">
            <Link href="/menu">Menu</Link><Link href="/offer">Welcome offer</Link><Link href="/privacy">Privacy policy</Link>{s.demo && <Link href="/how-it-works">How it works</Link>}
            {s.instagram && <a href={s.instagram} rel="noopener">Instagram</a>}{s.facebook && <a href={s.facebook} rel="noopener">Facebook</a>}
          </nav>
        </div>
      </footer>
    </div>
  );
}

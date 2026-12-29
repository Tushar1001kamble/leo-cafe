import type { Metadata } from 'next';
import { HoursTable, Todo } from '@/components/bits';
import { Photo } from '@/components/photo';
import { getSite } from '@/lib/site';

export const metadata: Metadata = { title: 'Contact' };
export default async function Contact() {
  const s = await getSite();
  const q = encodeURIComponent(`Leo Cafe, ${s.address}`);
  return (
    <div className="wrap py-12 sm:py-16">
      <h1 className="text-5xl sm:text-6xl">Contact</h1>
      <div className="mt-10 grid gap-12 lg:grid-cols-2">
        <div className="space-y-10">
          <section><h2 className="mb-3 text-2xl">Address</h2><p className="whitespace-pre-line text-lg">{s.address || <Todo>Placeholder: add the address in Admin</Todo>}</p></section>
          <section><h2 className="mb-3 text-2xl">Phone</h2>
            <p className="text-lg">{s.phone ? <a className="link" href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a> : s.demo ? 'This is a demo, so there is no number to call.' : <Todo>Placeholder: add the phone number in Admin</Todo>}</p>
            <div className="mt-5">{s.whatsapp ? <a className="btn" href={`https://wa.me/${s.whatsapp}`} rel="noopener">Chat on WhatsApp</a> : !s.demo && <Todo>Placeholder: WhatsApp button appears once a number is added</Todo>}</div>
          </section>
          <section><h2 className="mb-3 text-2xl">Opening hours</h2><HoursTable hours={s.hours} /></section>
        </div>
        {s.demo ? <Photo art="cafe" alt="Inside Leo Cafe" sizes="50vw" className="aspect-square rounded-card" /> : s.address ? <div>
          <iframe title="Map to Leo Cafe" src={`https://www.google.com/maps?q=${q}&output=embed`} loading="lazy" referrerPolicy="no-referrer" className="aspect-square w-full rounded-card border border-line bg-sand" />
          <a className="link mt-4 inline-block" rel="noopener" href={`https://www.google.com/maps/search/?api=1&query=${q}`}>Get directions</a>
        </div> : <div className="grid aspect-square place-items-center rounded-card border border-dashed border-mocha/50 bg-sand p-8 text-center text-mocha">Placeholder: the map appears here once an address is added</div>}
      </div>
    </div>
  );
}

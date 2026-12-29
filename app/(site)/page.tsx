import Link from 'next/link';
import { HoursTable, ProductCard, Todo } from '@/components/bits';
import { HeroArt } from '@/components/hero-art';
import { Photo, artFor } from '@/components/photo';
import { getMenu, getSite, photoUrl } from '@/lib/site';
import { rupees } from '@/lib/format';

export default async function Home() {
  const [s, menu] = await Promise.all([getSite(), getMenu()]);
  const best = menu.flatMap(c => c.products.filter(p => p.best_seller).map(p => ({ p, art: artFor(c.name, p.name) }))).slice(0, 4);
  return (
    <>
      <section className="lg:grid lg:min-h-[min(44rem,calc(100dvh-4.500rem))] lg:grid-cols-[1fr_1.15fr]">
        <div className="wrap flex flex-col justify-center py-12 sm:py-16 lg:mx-0 lg:max-w-none lg:pl-[max(2rem,calc((100vw-72rem)/2+2rem))] lg:pr-10">
          <h1 className="rise text-[clamp(3rem,7vw,5rem)]">Good coffee, hot pizza</h1>
          <p className="rise mt-5 max-w-md text-lg text-mocha [animation-delay:.08s]">Coffee, chai, pizza and something sweet, made fresh at Leo Cafe.</p>
          <div className="rise mt-8 [animation-delay:.16s]"><Link href="/menu" className="btn text-lg">View Menu</Link></div>
        </div>
        {s.photos.hero ? <Photo src={photoUrl(s.photos.hero)} alt="Coffee at Leo Cafe" art="cup" priority sizes="(min-width: 1024px) 55vw, 100vw" className="h-[78vw] max-h-[30rem] w-full lg:h-auto lg:max-h-none lg:rounded-bl-[6rem]" />
          : <HeroArt className="h-[78vw] max-h-[30rem] w-full lg:h-auto lg:max-h-none lg:rounded-bl-[6rem]" />}
      </section>

      {best.length > 0 && <section className="wrap py-20">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><h2 className="text-4xl sm:text-5xl">Best sellers</h2><Link href="/menu" className="link-tap">See everything we make</Link></div>
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{best.map(b => <ProductCard key={b.p.id} {...b} />)}</div>
      </section>}

      <section className="bg-blush">
        <div className="wrap grid items-center gap-8 py-16 sm:grid-cols-[auto_1fr] sm:gap-14">
          <p className="font-display text-[clamp(6rem,17vw,11rem)] font-medium leading-[0.8] tracking-[-0.05em] text-berry">{s.discount_percent}%</p>
          <div>
            <h2 className="text-3xl sm:text-4xl">Off your first visit</h2>
            <p className="mt-3 max-w-md">Scan the QR code on your table, tell us your name, and show the code at the counter.{Number(s.min_order) > 0 && ` For orders of ${rupees(s.min_order)} or more.`}</p>
            <Link href="/offer" className="btn-quiet mt-6 bg-paper">Get your code</Link>
          </div>
        </div>
      </section>

      <section className="wrap grid items-center gap-10 py-20 lg:grid-cols-2 lg:gap-16">
        <Photo src={s.photos.story && photoUrl(s.photos.story)} alt="Inside Leo Cafe" art="cafe" sizes="(min-width: 1024px) 50vw, 100vw" className="aspect-[5/4] rounded-card" />
        <div>
          <h2 className="text-4xl sm:text-5xl">Our story</h2>
          <div className="mt-5 line-clamp-6 max-w-prose whitespace-pre-line text-lg">{s.story || <Todo>Placeholder: write a few lines about the cafe in Admin</Todo>}</div>
          <Link href="/about" className="link-tap mt-4">More about us</Link>
        </div>
      </section>

      <section className="border-t border-line">
        <div className="wrap grid gap-12 py-20 sm:grid-cols-2">
          <div><h2 className="mb-5 text-3xl">Opening hours</h2><HoursTable hours={s.hours} /></div>
          <div><h2 className="mb-5 text-3xl">Find us</h2><p className="text-lg">{s.address || <Todo>Placeholder: add the address in Admin</Todo>}</p><Link href="/contact" className="link-tap mt-3">Map and contact</Link></div>
        </div>
      </section>
    </>
  );
}

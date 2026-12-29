import type { Metadata } from 'next';
import Link from 'next/link';
import { Toggle } from '@/components/admin';
import { VegMark } from '@/components/bits';
import { Photo, artFor } from '@/components/photo';
import { requireMember } from '@/lib/auth';
import { rupees } from '@/lib/format';
import { getMenu } from '@/lib/site';
import { toggleProduct } from '../../actions';

export const metadata: Metadata = { title: 'Products' };
export default async function Products() {
  await requireMember('look');
  const menu = await getMenu();
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-4xl">Products</h1><Link href="/admin/products/new" className="btn">Add product</Link></div>
      {menu.map(c => (
        <section key={c.id} className="mt-9"><h2 className="mb-2 text-2xl">{c.name}</h2>
          {c.products.length ? <ul>{c.products.map(p => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-line py-3">
              <Link href={`/admin/products/${p.id}`} className="group flex min-w-0 flex-1 basis-60 items-center gap-4">
                <Photo src={p.image} alt={p.name} art={artFor(c.name)} sizes="64px" small className="size-16 shrink-0 rounded-xl" />
                <span className="min-w-0"><span className="flex items-center gap-2 font-medium group-hover:underline">{p.name}<VegMark veg={p.is_veg} /></span><span className="text-mocha">{rupees(p.price)} · Edit</span></span>
              </Link>
              <Toggle action={toggleProduct} id={p.id} field="best_seller" on={p.best_seller} label="Best seller" />
              <Toggle action={toggleProduct} id={p.id} field="sold_out" on={p.sold_out} label="Sold out" />
            </li>))}</ul> : <p className="text-mocha">Nothing here yet.</p>}
        </section>))}
    </>
  );
}

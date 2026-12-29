'use client';
import { useState } from 'react';
import type { MenuCategory } from '@/lib/site';
import { ProductCard } from './bits';
import { artFor } from './photo';

export function Menu({ menu }: { menu: MenuCategory[] }) {
  const [cat, setCat] = useState(0);
  const [veg, setVeg] = useState(false);
  const [text, setText] = useState('');
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = menu.filter(c => !cat || c.id === cat).map(c => ({
    ...c, products: c.products.filter(p => (!veg || p.is_veg) && words.every(w => `${p.name} ${p.description} ${c.name}`.toLowerCase().includes(w))),
  })).filter(c => c.products.length);
  const pill = 'min-h-12 shrink-0 rounded-full border border-espresso/25 px-5 transition-colors hover:border-espresso aria-pressed:border-espresso aria-pressed:bg-espresso aria-pressed:text-cream';
  return (
    <>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="group" aria-label="Category" className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
          {[{ id: 0, name: 'All' }, ...menu].map(c => <button key={c.id} className={pill} aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.name}</button>)}
        </div>
        <div className="flex items-center gap-4">
          <input type="search" className="input rounded-full px-5 lg:w-56" placeholder="Search the menu" aria-label="Search the menu" value={text} onChange={e => setText(e.target.value)} />
          <label className="flex min-h-12 shrink-0 items-center gap-2.5"><input type="checkbox" className="check mt-0" checked={veg} onChange={e => setVeg(e.target.checked)} />Veg only</label>
        </div>
      </div>
      <div aria-live="polite">
        {shown.map(c => (
          <section key={c.id} className="mt-12">
            <h2 className="mb-6 text-3xl sm:text-4xl">{c.name}</h2>
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">{c.products.map(p => <ProductCard key={p.id} p={p} art={artFor(c.name, p.name)} />)}</div>
          </section>))}
        {!shown.length && <p className="mt-16 text-lg">Nothing on the menu matches that. <button className="link" onClick={() => { setText(''); setCat(0); setVeg(false); }}>Show everything</button></p>}
      </div>
    </>
  );
}

import { DAYS, clock, rupees } from '@/lib/format';
import type { Hours, MenuProduct } from '@/lib/site';
import { Photo, type Art } from './photo';

/** The standard Indian food marks: green dot for veg, brown triangle for non-veg. */
export function VegMark({ veg }: { veg: boolean }) {
  const c = veg ? '#1f7a37' : '#8a3a1c';
  return (
    <svg viewBox="0 0 20 20" className="size-5 shrink-0" role="img" aria-label={veg ? 'Veg' : 'Non-veg'}>
      <rect x="1.500" y="1.500" width="17" height="17" rx="2" fill="#fff" stroke={c} strokeWidth="2" />
      {veg ? <circle cx="10" cy="10" r="4.500" fill={c} /> : <path d="M10 5l5 9H5z" fill={c} />}
    </svg>
  );
}
export const Todo = ({ children }: { children: React.ReactNode }) => <span className="todo">{children}</span>;

export function HoursTable({ hours }: { hours: Hours }) {
  if (hours.length !== 7) return <Todo>Placeholder: add opening hours in Admin</Todo>;
  return (
    <table className="w-full max-w-sm"><tbody>
      {[1, 2, 3, 4, 5, 6, 0].map(i => (
        <tr key={i} className="border-b border-line last:border-0">
          <th scope="row" className="py-1.5 pr-4 text-left font-normal">{DAYS[i]}</th>
          <td className="py-1.5 text-right tabular-nums">{hours[i].closed ? 'Closed' : `${clock(hours[i].open)} to ${clock(hours[i].close)}`}</td>
        </tr>))}
    </tbody></table>
  );
}

export function ProductCard({ p, art }: { p: MenuProduct; art: Art }) {
  return (
    <article className="flex h-full flex-col">
      <div className="relative">
        <Photo src={p.image} alt={p.name} art={art} sizes="(min-width: 1024px) 270px, (min-width: 640px) 45vw, 92vw" className={`aspect-[4/3] rounded-card ${p.sold_out ? 'opacity-55 grayscale' : ''}`} />
        {p.sold_out && <span className="absolute bottom-3 left-3 rounded-full bg-espresso px-3 py-0.5 text-sm font-medium text-cream">Sold out</span>}
      </div>
      <div className="mt-3.5 flex items-start justify-between gap-3">
        <h3 className="text-xl">{p.name}</h3>
        <span className="font-medium tabular-nums">{rupees(p.price)}</span>
      </div>
      <p className="mt-1 text-base text-mocha">{p.description}</p>
      <div className="mt-2 flex items-center gap-2 text-sm text-mocha"><VegMark veg={p.is_veg} />{p.is_veg ? 'Veg' : 'Non-veg'}{p.best_seller && <span className="rounded-full bg-sage-light px-2.5 py-0.5 text-sage-dark">Best seller</span>}</div>
    </article>
  );
}

'use client';
import { createContext, startTransition, useActionState, useContext, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export type Result = { ok?: string; error?: string } | null;
export type Action = (prev: Result, form: FormData) => Promise<Result>;

/** True for demo visitors. The server and the database refuse their changes anyway; this explains why. */
export const ReadOnly = createContext(false);
export const LookOnly = ({ on, children }: { on: boolean; children: React.ReactNode }) => <ReadOnly.Provider value={on}>{children}</ReadOnly.Provider>;
export const LOOK_ONLY = 'This is a demo, so changes are switched off.';

/** A form that keeps what was typed when something is wrong, and says what happened. */
export function ActionForm({ action, children, submit = 'Save', className = 'space-y-5', confirm: ask, quiet, reset }: {
  action: Action; children?: React.ReactNode; submit?: string; className?: string; confirm?: string; quiet?: boolean; reset?: boolean;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const readOnly = useContext(ReadOnly);
  const [state, run, pending] = useActionState<Result, FormData>(async (prev, fd) => {
    if (readOnly) return { error: LOOK_ONLY };
    const r = await action(prev, fd);
    if (reset && r?.ok) ref.current?.reset();
    return r;
  }, null);
  return (
    <form ref={ref} className={className} onSubmit={e => {
      e.preventDefault();
      if (ask && !readOnly && !window.confirm(ask)) return;
      const fd = new FormData(e.currentTarget);
      startTransition(() => run(fd));
    }}>
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <button className={quiet ? 'btn-quiet btn-sm' : 'btn'} disabled={pending}>{pending ? 'Please wait' : submit}</button>
        <span role="status">{state?.error ? <span className="font-medium text-[#9b2c1d]">{state.error}</span> : state?.ok && <span className="text-sage-dark">{state.ok}</span>}</span>
      </div>
    </form>
  );
}

/** On/off switch that saves at once. */
export function Toggle({ action, id, on, label, field }: { action: Action; id: string; on: boolean; label: string; field?: string }) {
  const readOnly = useContext(ReadOnly);
  const [state, run, pending] = useActionState<Result, FormData>(async (prev, fd) => (readOnly ? { error: LOOK_ONLY } : action(prev, fd)), null);
  return (
    <form action={run} className="inline-flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} /><input type="hidden" name="value" value={String(!on)} />{field && <input type="hidden" name="field" value={field} />}
      <button role="switch" aria-checked={on} disabled={pending} className="flex min-h-11 items-center gap-2.5 disabled:opacity-60">
        <span className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${on ? 'bg-sage-dark' : 'bg-mocha/45'}`}><span className={`size-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} /></span>{label}
      </button>
      {state?.error && <span role="status" className="basis-full text-sm font-medium text-[#9b2c1d]">{state.error}</span>}
    </form>
  );
}

export function AdminNav({ links }: { links: [string, string][] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const isHere = (href: string) => (href === '/admin' ? path === href : path.startsWith(href));
  const many = links.length > 1; // staff have a single page, so they need no menu
  return (
    <nav aria-label="Admin" className="px-4 pb-3 lg:px-0 lg:pb-0">
      {many && <button type="button" aria-expanded={open} aria-controls="admin-links" onClick={() => setOpen(!open)} className="flex min-h-12 w-full items-center justify-between rounded-xl bg-cream/10 px-4 lg:hidden">
        <span className="font-medium">{links.find(([href]) => isHere(href))?.[1] ?? 'Pages'}</span><span>{open ? 'Close' : 'All pages'}</span></button>}
      <div id="admin-links" className={`${many && !open ? 'hidden' : 'grid'} mt-2 grid-cols-2 gap-1 lg:mt-0 lg:flex lg:flex-col`}>
        {links.map(([href, label]) => (
          <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={isHere(href) ? 'page' : undefined} className="flex min-h-12 items-center rounded-xl px-4 hover:bg-cream/10 aria-[current=page]:bg-cream aria-[current=page]:text-espresso lg:min-h-11">{label}</Link>))}
      </div>
    </nav>
  );
}

/** Photo picker. Shrinks large phone photos before upload. */
export function PhotoInput({ name, current }: { name: string; current?: string | null }) {
  const [preview, setPreview] = useState(current ?? null);
  const [error, setError] = useState('');
  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview && <img src={preview.startsWith('http') ? `/_next/image?url=${encodeURIComponent(preview)}&w=256&q=75` : preview} alt="Chosen photo" className="size-24 rounded-xl object-cover" />}
      <div className="min-w-0 max-w-full">
        <input type="file" name={name} aria-label="Photo" accept="image/jpeg,image/png,image/webp" className="w-full text-base file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border file:border-solid file:border-espresso/25 file:bg-transparent file:px-5"
          onChange={async e => {
            const input = e.currentTarget, file = input.files?.[0];
            setError(''); if (!file) return;
            try {
              const bmp = await createImageBitmap(file);
              const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
              const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
              const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
              const blob = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.85));
              if (!blob) throw new Error();
              const dt = new DataTransfer(); dt.items.add(new File([blob], 'photo.jpg', { type: 'image/jpeg' })); input.files = dt.files;
              setPreview(URL.createObjectURL(blob));
            } catch { input.value = ''; setError('That file could not be read. Use a JPG, PNG or WebP photo.'); }
          }} />
        {error && <p role="alert" className="mt-1 text-[#9b2c1d]">{error}</p>}
      </div>
    </div>
  );
}

import Link from 'next/link';
import { tryDemo } from '@/app/admin/actions';

export const REPO = 'https://github.com/Tushar1001kamble/leo-cafe';
export const TryAdmin = ({ className = 'btn-quiet', children = 'Try the admin' }: { className?: string; children?: React.ReactNode }) =>
  <form action={tryDemo}><button className={className}>{children}</button></form>;

/** Says plainly that this is not a real cafe. */
export function DemoBar() {
  return (
    <div className="bg-berry text-white"><div className="wrap flex flex-wrap items-center justify-between gap-x-6 py-1 text-base">
      <p>Portfolio demo, not a real cafe</p>
      <div className="flex gap-5"><Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/how-it-works">How it works</Link><TryAdmin className="min-h-11 underline underline-offset-4" /></div>
    </div></div>
  );
}

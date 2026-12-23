import type { Metadata } from 'next';
import { requireMember } from '@/lib/auth';
import { env } from '@/lib/env';

export const metadata: Metadata = { title: 'QR code' };
export default async function Qr() {
  await requireMember();
  const local = /localhost|127\.0\.0\.1/.test(env.siteUrl);
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
      <div><h1 className="text-4xl">QR table card</h1>
        <p className="mt-4 max-w-prose">Print this at A6 size (105 × 148 mm) and place one on each table. It opens <strong className="[overflow-wrap:anywhere]">{env.siteUrl}/offer</strong>.</p>
        {local && <p className="mt-4 rounded-xl bg-[#f6ddd3] px-4 py-3">Do not print yet: SITE_URL still points to this computer. Set it to your public address first.</p>}
        <div className="mt-6 flex flex-wrap gap-3"><a className="btn" href="/admin/qr/card?format=pdf" download>Download PDF</a><a className="btn-quiet" href="/admin/qr/card?format=png" download>Download PNG</a></div>
        <p className="mt-6 text-mocha">The card shows the discount from Settings. If you change it, print new cards.</p></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/admin/qr/card?format=png&view=1" alt="Table card with a QR code" width={1240} height={1748} className="w-full max-w-xs rounded-lg shadow-lg" />
    </div>
  );
}

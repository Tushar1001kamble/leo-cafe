import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Link from 'next/link';
import { requireMember } from '@/lib/auth';
import { siteUrl } from '@/lib/site';

export const metadata: Metadata = { title: 'QR code' };
export default async function Qr() {
  await requireMember('look');
  const address = await siteUrl(), here = (await headers()).get('host');
  const differs = new URL(address).host !== here;
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
      <div><h1 className="text-4xl">QR table card</h1>
        <p className="mt-4 max-w-prose">Print this at A6 size (105 × 148 mm) and place one on each table. It opens <strong className="[overflow-wrap:anywhere]">{address}/offer</strong>.</p>
        {differs && <p className="mt-4 rounded-xl bg-[#f6ddd3] px-4 py-3">Check before printing: you are using this site at <strong className="[overflow-wrap:anywhere]">{here}</strong>, but the card opens a different address. Open that address on your phone. If it is wrong, change <Link className="link" href="/admin/settings">Website address in Settings</Link>.</p>}
        <div className="mt-6 flex flex-wrap gap-3"><a className="btn" href="/admin/qr/card?format=pdf" download>Download PDF</a><a className="btn-quiet" href="/admin/qr/card?format=png" download>Download PNG</a></div>
        <p className="mt-6 text-mocha">The card shows the discount from Settings. If you change it, print new cards.</p></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/admin/qr/card?format=png&view=1" alt="Table card with a QR code" width={1240} height={1748} className="w-full max-w-xs rounded-lg shadow-lg" />
    </div>
  );
}

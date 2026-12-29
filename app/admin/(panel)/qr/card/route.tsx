import { ImageResponse } from 'next/og';
import { PDFDocument } from 'pdf-lib';
import QRCode from 'qrcode';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { requireMember } from '@/lib/auth';
import { getSite, siteUrl } from '@/lib/site';

const W = 1240, H = 1748; // A6 at 300 dots per inch
export async function GET(req: Request) {
  await requireMember('look');
  const url = new URL(req.url), pdf = url.searchParams.get('format') === 'pdf';
  const address = await siteUrl();
  const [site, qr, display, sans] = await Promise.all([
    getSite(), QRCode.toDataURL(`${address}/offer`, { errorCorrectionLevel: 'M', margin: 0, width: 1000, color: { dark: '#2e1f18', light: '#ffffff' } }),
    readFile(join(process.cwd(), 'assets/fraunces-600.woff')), readFile(join(process.cwd(), 'assets/dm-sans-500.woff'))]);
  const lion = 'M32 7c4 0 5 4 8.500 4.500S47 10 50 13s.500 6 1.500 9.500S57 27 57 32s-4 6-5.500 9.500S53 48 50 51s-6 .500-9.500 1.500S36 57 32 57s-5-3-8.500-4.500S17 54 14 51s-.500-6-1.500-9.500S7 37 7 32s4-6 5.500-9.500S11 16 14 13s6-1 9.500-1.500S28 7 32 7z M20 27c0-7 5-11 12-11s12 4 12 11c0 9-5 19-12 19S20 36 20 27z M28.500 35h7L32 38.500z M32 38.500V41';
  const image = new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between', background: '#faf5ec', color: '#2e1f18', padding: '110px 90px 100px', fontFamily: 'DM Sans' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 28, fontFamily: 'Fraunces', fontSize: 74 }}>
        <svg width="128" height="128" viewBox="0 0 64 64" fill="none" stroke="#b4532a" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d={lion} /><circle cx="26" cy="28" r="1.2" fill="#b4532a" /><circle cx="38" cy="28" r="1.2" fill="#b4532a" /></svg>Leo Cafe</div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', fontFamily: 'Fraunces', lineHeight: 1.05, letterSpacing: '-0.02em' }}><span style={{ fontSize: 100 }}>Scan and get</span><span style={{ fontSize: 190, color: '#b4532a' }}>{`${site.discount_percent}% off`}</span></div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div style={{ display: 'flex', background: '#fff', padding: 60, borderRadius: 56, border: '6px solid #b4532a' }}><img src={qr} width={640} height={640} alt="" /></div>
      <div style={{ display: 'flex', fontSize: 42, textAlign: 'center' }}>Point your phone camera at the code</div>
    </div>,
    { width: W, height: H, fonts: [{ name: 'Fraunces', data: display, weight: 600 }, { name: 'DM Sans', data: sans, weight: 500 }] });
  const png = await image.arrayBuffer();
  let body: ArrayBuffer | Uint8Array = png;
  if (pdf) {
    const doc = await PDFDocument.create();
    const page = doc.addPage([297.64, 419.53]); // A6 in points
    page.drawImage(await doc.embedPng(png), { x: 0, y: 0, width: 297.64, height: 419.53 });
    doc.setTitle('Leo Cafe table card'); body = await doc.save();
  }
  return new Response(body as BodyInit, { headers: { 'Content-Type': pdf ? 'application/pdf' : 'image/png', 'Cache-Control': 'private, no-store',
    'Content-Disposition': `${url.searchParams.has('view') ? 'inline' : 'attachment'}; filename="leo-cafe-table-card.${pdf ? 'pdf' : 'png'}"` } });
}

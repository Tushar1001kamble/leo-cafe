import Image from 'next/image';
import { PizzaDrawing } from './hero-art';

export type Art = 'cup' | 'tea' | 'cold' | 'snack' | 'dessert' | 'cafe' | 'pizza' | 'fries' | 'croissant' | 'mango';
export const artFor = (category: string, name = ''): Art =>
  (/pizza|fries|croissant|mango/i.exec(name)?.[0].toLowerCase() as Art | undefined) ?? (({ Coffee: 'cup', Tea: 'tea', 'Cold Drinks': 'cold', Snacks: 'snack', Desserts: 'dessert' }) as Record<string, Art>)[category] ?? 'cup';

const tones: Record<Art, [bg: string, table: string]> = {
  cup: ['#f3ddd3', '#dcb6a4'], tea: ['#dfe4d6', '#bcc6af'], cold: ['#d8e0d3', '#aebba3'],
  snack: ['#f7dcd9', '#e6b3b0'], dessert: ['#f6d3d8', '#e0a3ad'], pizza: ['#f2c4cb', '#dc9ba6'], fries: ['#f7dcd9', '#e6b3b0'], croissant: ['#f6d3d8', '#e0a3ad'], mango: ['#fbe7e8', '#eeb9c0'], cafe: ['#e4d6c0', '#c8b08e'],
};
const Steam = () => <g className="steam" fill="none" stroke="#fffdf8" strokeWidth="5" strokeLinecap="round">
  <path d="M172 118c-10-14 10-22 0-38" /><path d="M200 112c-10-14 10-24 0-42" /><path d="M228 118c-10-14 10-22 0-38" />
</g>;
export const CupDrawing = () => <><Steam /><ellipse cx="200" cy="268" rx="108" ry="17" fill="#fffdf8" /><ellipse cx="200" cy="264" rx="70" ry="9" fill="#e6dac7" />
    <path d="M266 164c34-8 46 14 34 34-8 14-26 22-44 22" fill="none" stroke="#fffdf8" strokeWidth="13" strokeLinecap="round" />
    <path d="M130 146h140c2 60-18 116-52 116h-36c-34 0-54-56-52-116z" fill="#fffdf8" /><path d="M236 146h34c2 60-18 116-52 116h-14c26-20 34-66 32-116z" fill="#efe5d4" />
    <ellipse cx="200" cy="146" rx="70" ry="17" fill="#e6dac7" /><ellipse cx="200" cy="148" rx="60" ry="12.500" fill="#8a5636" />
    <path d="M200 157c-20-6-24-15-13-16 7-1 11 2 13 5 2-3 6-6 13-5 11 1 7 10-13 16z" fill="#f3e2c8" /></>;
const shapes: Record<Exclude<Art, 'pizza'>, React.ReactNode> = {
  cup: <CupDrawing />,
  tea: <><Steam /><path d="M152 138h96l-12 126c-1 7-6 10-12 10h-48c-6 0-11-3-12-10z" fill="#fffdf8" opacity=".65" /><path d="M156 162h88l-9 98c-1 5-4 7-9 7h-52c-5 0-8-2-9-7z" fill="#b87445" />
    <path d="M222 162h22l-9 98c-1 5-4 7-9 7h-12c6-30 8-70 8-105z" fill="#9c5d33" /><ellipse cx="200" cy="162" rx="44" ry="8" fill="#d09a69" /><path d="M168 176l5 70" stroke="#e3b88e" strokeWidth="6" strokeLinecap="round" />
    <path d="M286 270l10-13 10 13-10 11z M312 262l8-9 9 9-8 10z" fill="#7c8b6f" /></>,
  cold: <><path d="M226 60l-18 90" stroke="#b4532a" strokeWidth="9" strokeLinecap="round" /><path d="M146 112h108l-14 152c-1 7-6 11-13 11h-54c-7 0-12-4-13-11z" fill="#fffdf8" opacity=".6" />
    <path d="M150 140h100l-11 120c-1 6-5 9-10 9h-58c-5 0-9-3-10-9z" fill="#6d4028" /><path d="M150 140h100l-4 42c-30 18-62-14-92 6z" fill="#c9966b" />
    <g fill="#fffdf8" opacity=".55"><rect x="164" y="132" width="30" height="30" rx="7" transform="rotate(-12 179 147)" /><rect x="204" y="136" width="30" height="30" rx="7" transform="rotate(14 219 151)" /><rect x="180" y="176" width="28" height="28" rx="7" transform="rotate(8 194 190)" /></g></>,
  snack: <><ellipse cx="200" cy="268" rx="122" ry="17" fill="#fffdf8" /><ellipse cx="200" cy="264" rx="92" ry="10" fill="#e6dac7" />
    <path d="M112 252l70-112c5-8 15-8 20 0l70 112z" fill="#dca765" /><path d="M126 252l62-100c3-5 5-5 8 0l62 100z" fill="#f6e3bf" />
    <path d="M118 236c14-12 26 8 40-3s26 9 42-1 26 10 40 0 20 6 26 4l8 16H110z" fill="#7c8b6f" /><path d="M112 246h162l6 12c2 5-1 8-6 8H112c-6 0-8-4-6-8z" fill="#c98f4e" /><path d="M130 236h122v10H130z" fill="#b4532a" />
    <path d="M192 146l100 88-20 18z" fill="#c98f4e" /></>,
  dessert: <><ellipse cx="200" cy="268" rx="118" ry="17" fill="#fffdf8" /><ellipse cx="200" cy="264" rx="86" ry="9" fill="#e6dac7" />
    <path d="M120 176l150-34 14 26v90H120z" fill="#6b3b25" /><path d="M120 176h164v16H120z" fill="#3f2216" /><path d="M120 214h164v12H120z" fill="#f0d9bd" /><path d="M120 176l150-34c10 6 14 18 14 34z" fill="#4d2b1c" />
    <path d="M136 192v14c0 8 12 8 12 0v-14m44 0v20c0 8 12 8 12 0v-20m46 0v12c0 8 12 8 12 0v-12" fill="#3f2216" />
    <circle cx="226" cy="138" r="16" fill="#b4532a" /><path d="M226 124c2-10 8-14 16-16" fill="none" stroke="#4f5c44" strokeWidth="4" strokeLinecap="round" /></>,
  fries: <><ellipse cx="200" cy="270" rx="96" ry="14" fill="#fffdf8" /><g fill="#f0bf62" stroke="#d99b3f" strokeWidth="2">
    {[[146, 112, -13], [164, 88, -7], [182, 104, -3], [199, 78, 2], [216, 98, 5], [233, 84, 10], [250, 110, 15]].map(([x, y, r]) => <rect key={x} x={x} y={y} width="15" height="120" rx="3" transform={`rotate(${r} ${x + 7} 230)`} />)}</g>
    <path d="M140 164c38 22 82 22 120 0l-14 100c-1 5-4 8-9 8h-74c-5 0-8-3-9-8z" fill="#b4532a" /><path d="M230 176c10-3 20-7 30-12l-14 100c-1 5-4 8-9 8h-17c6-30 10-62 10-96z" fill="#96421f" /></>,
  croissant: <><ellipse cx="200" cy="262" rx="124" ry="17" fill="#fffdf8" /><ellipse cx="200" cy="257" rx="94" ry="9" fill="#e6dac7" />
    <path d="M94 240c-8-62 44-112 106-112s114 50 106 112c-2 14-20 16-28 4-14-24-40-38-78-38s-64 14-78 38c-8 12-26 10-28-4z" fill="#d99b4e" />
    <path d="M166 134c-8 24-8 48 2 76 20-6 44-6 64 0 10-28 10-52 2-76-22-8-46-8-68 0z" fill="#e6b066" /><g fill="none" stroke="#b5742f" strokeWidth="5" strokeLinecap="round"><path d="M166 134c-8 24-8 48 2 76M234 134c8 24 8 48-2 76M126 160c2 24 8 44 20 62M274 160c-2 24-8 44-20 62" /></g></>,
  mango: <><path d="M226 60l-18 90" stroke="#9c3650" strokeWidth="9" strokeLinecap="round" /><path d="M146 112h108l-14 152c-1 7-6 11-13 11h-54c-7 0-12-4-13-11z" fill="#fffdf8" opacity=".7" />
    <path d="M150 140h100l-11 120c-1 6-5 9-10 9h-58c-5 0-9-3-10-9z" fill="#f0a030" /><path d="M150 140h100l-3 34c-32 14-62-12-94 4z" fill="#f8c766" />
    <g fill="#fffdf8" opacity=".55"><rect x="164" y="132" width="30" height="30" rx="7" transform="rotate(-12 179 147)" /><rect x="180" y="176" width="28" height="28" rx="7" transform="rotate(8 194 190)" /></g>
    <circle cx="256" cy="114" r="24" fill="#8fb356" /><circle cx="256" cy="114" r="18" fill="#e4eeb8" /><path d="M256 98v32M240 114h32M245 103l22 22M267 103l-22 22" stroke="#8fb356" strokeWidth="2.500" /></>,
  cafe: <><path d="M0 0h400v96H0z" fill="#d5c3a7" /><g fill="#fffdf8" opacity=".75"><rect x="34" y="40" width="98" height="132" rx="49" /><rect x="268" y="40" width="98" height="132" rx="49" /></g>
    <path d="M200 0v72" stroke="#2e1f18" strokeWidth="4" /><path d="M168 100c0-20 14-30 32-30s32 10 32 30z" fill="#b4532a" /><ellipse cx="200" cy="101" rx="32" ry="5" fill="#f7e5b8" />
    <ellipse cx="200" cy="212" rx="78" ry="13" fill="#7a4b30" /><path d="M194 220h12v66h-12z" fill="#5d3823" /><path d="M160 288h80" stroke="#5d3823" strokeWidth="9" strokeLinecap="round" />
    <path d="M178 186h36c0 14-6 22-18 22s-18-8-18-22z" fill="#fffdf8" /><g stroke="#4f5c44" strokeWidth="7" strokeLinecap="round"><path d="M86 236v52M58 236v52" /><path d="M314 236v52M342 236v52" /></g><rect x="48" y="224" width="48" height="13" rx="6" fill="#7c8b6f" /><rect x="304" y="224" width="48" height="13" rx="6" fill="#7c8b6f" /></>,
};

/** The owner's photo, or an illustration clearly marked as a placeholder until one is uploaded. */
export function Photo({ src, alt, art, sizes, priority, className = '', small }: {
  src?: string | null; alt: string; art: Art; sizes: string; priority?: boolean; className?: string; small?: boolean;
}) {
  const [bg, table] = tones[art];
  return (
    <div className={`zoom relative overflow-hidden ${className}`} style={{ background: bg }}>
      {src ? <Image src={src} alt={alt} fill sizes={sizes} preload={priority} className="object-cover" /> : <>
        <svg viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" role="img" aria-label={`Illustration: ${alt}`}>
          {art !== 'cafe' && <circle cx="200" cy="170" r="132" fill="#fffdf8" opacity=".28" />}
          <path d="M0 252c90-14 310-14 400 0v68H0z" fill={table} />{art === 'pizza' ? <g transform="translate(200 166) scale(.980)"><circle r="132" fill="#fffdf8" /><g className="spin-hover"><g transform="rotate(-50)"><PizzaDrawing /></g></g></g> : shapes[art]}
        </svg>
        {!small && <span className="ph-label absolute left-3 top-3 rounded-full bg-paper/90 px-3 py-0.5 text-sm text-mocha">Placeholder photo</span>}
      </>}
    </div>
  );
}

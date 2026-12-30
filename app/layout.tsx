import type { Metadata, Viewport } from 'next';
import { DM_Sans, Fraunces } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', axes: ['SOFT', 'opsz'] });
const dm = DM_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-dm' });

// Vercel knows the real address, so shared links find their picture even if SITE_URL is out of date.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;
export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : process.env.SITE_URL || 'http://localhost:3000'),
  title: { default: 'Leo Cafe', template: '%s · Leo Cafe' },
  description: 'Coffee, chai, pizza and desserts at Leo Cafe. See the menu and get a welcome offer on your first visit.',
  openGraph: { siteName: 'Leo Cafe', type: 'website', locale: 'en_IN' }, twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#faf5ec' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN" className={`${fraunces.variable} ${dm.variable}`}><body>{children}</body></html>;
}

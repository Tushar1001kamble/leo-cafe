import type { Metadata, Viewport } from 'next';
import { DM_Sans, Fraunces } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', axes: ['SOFT', 'opsz'] });
const dm = DM_Sans({ subsets: ['latin', 'latin-ext'], variable: '--font-dm' });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  title: { default: 'Leo Cafe', template: '%s · Leo Cafe' },
  description: 'Coffee, chai, snacks and desserts at Leo Cafe. See the menu and get a welcome offer on your first visit.',
};
export const viewport: Viewport = { themeColor: '#faf5ec' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-IN" className={`${fraunces.variable} ${dm.variable}`}><body>{children}</body></html>;
}

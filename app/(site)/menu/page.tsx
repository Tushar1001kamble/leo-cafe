import type { Metadata } from 'next';
import { Menu } from '@/components/menu';
import { getMenu } from '@/lib/site';

export const metadata: Metadata = { title: 'Menu' };
export default async function MenuPage() {
  return <div className="wrap py-12 sm:py-16"><h1 className="mb-8 text-5xl sm:text-6xl">Menu</h1><Menu menu={await getMenu()} /></div>;
}

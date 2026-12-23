'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Logo } from './logo';

const links = [['/menu', 'Menu'], ['/about', 'About'], ['/contact', 'Contact']];
export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const items = links.map(([href, label]) => (
    <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}
      className="flex min-h-12 items-center rounded-full px-4 decoration-terracotta decoration-2 underline-offset-8 hover:underline aria-[current=page]:underline">{label}</Link>));
  return (
    <header className="sticky top-0 z-20 border-b border-line/70 bg-cream/95 backdrop-blur-sm">
      <div className="wrap flex min-h-18 items-center justify-between">
        <Link href="/" aria-label="Leo Cafe, home"><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">{items}</nav>
        <button className="flex min-h-12 items-center rounded-full px-3 font-medium sm:hidden" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Pages'}</button>
      </div>
      {open && <nav id="mobile-nav" aria-label="Main" className="wrap pb-4 text-xl sm:hidden">{items}</nav>}
    </header>
  );
}

import Link from 'next/link';
import { Lion } from '@/components/logo';
export default function NotFound() {
  return <main className="wrap flex min-h-dvh flex-col items-start justify-center"><Lion className="size-20 text-terracotta" /><h1 className="mt-6 text-5xl">This page is not on the menu</h1><Link href="/" className="btn mt-8">Back to Leo Cafe</Link></main>;
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm } from '@/components/admin';
import { Logo } from '@/components/logo';
import { signIn } from '../actions';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };
export default async function Login({ searchParams }: { searchParams: Promise<{ changed?: string }> }) {
  const { changed } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Logo /><h1 className="mb-8 mt-8 text-4xl">Sign in</h1>
      {changed && <p className="mb-6" role="status">Password changed. Sign in with the new one.</p>}
      <ActionForm action={signIn} submit="Sign in">
        <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" autoComplete="username" required /></div>
        <div><label className="label" htmlFor="password">Password</label><input className="input" id="password" name="password" type="password" autoComplete="current-password" required /></div>
      </ActionForm>
      <Link className="link-tap mt-6 self-start" href="/admin/forgot">Forgot your password?</Link>
    </main>
  );
}

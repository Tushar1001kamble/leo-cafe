import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm } from '@/components/admin';
import { Logo } from '@/components/logo';
import { serviceDb } from '@/lib/supabase';
import { createFirstOwner } from '../actions';

export const metadata: Metadata = { title: 'Set up', robots: { index: false }, referrer: 'no-referrer' };
export default async function Setup({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) {
  const code = String((await searchParams).code ?? '');
  const { data: open, error } = await serviceDb().rpc('setup_open', { p_code: code });
  if (error) throw new Error(error.message);
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Logo />
      {open ? <><h1 className="mb-3 mt-8 text-4xl">Create your owner login</h1><p className="mb-8 text-mocha">You will use this to manage the cafe. This page works once.</p>
        <ActionForm action={createFirstOwner} submit="Create login">
          <input type="hidden" name="code" value={code} />
          <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" autoComplete="username" required /></div>
          <div><label className="label" htmlFor="password">Password</label><input className="input" id="password" name="password" type="password" minLength={10} autoComplete="new-password" required /><p className="hint">At least 10 characters</p></div>
          <div><label className="label" htmlFor="repeat">Password again</label><input className="input" id="repeat" name="repeat" type="password" minLength={10} autoComplete="new-password" required /></div>
        </ActionForm></>
        : <><h1 className="mb-3 mt-8 text-4xl">This link does not work</h1><p>It has been used already or has expired. <Link className="link" href="/admin/login">Sign in</Link></p></>}
    </main>
  );
}

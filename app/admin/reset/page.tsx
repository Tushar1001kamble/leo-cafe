import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm } from '@/components/admin';
import { Logo } from '@/components/logo';
import { resetPassword } from '../actions';

export const metadata: Metadata = { title: 'New password', robots: { index: false }, referrer: 'no-referrer' };
// Opening this page does not use the link up, so an email scanner that visits it first does no harm.
export default async function Reset({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const token = String((await searchParams).token ?? '');
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Logo /><h1 className="mb-8 mt-8 text-4xl">Choose a new password</h1>
      <ActionForm action={resetPassword} submit="Save password">
        <input type="hidden" name="token" value={token} />
        <div><label className="label" htmlFor="password">New password</label><input className="input" id="password" name="password" type="password" minLength={10} autoComplete="new-password" required /><p className="hint">At least 10 characters</p></div>
        <div><label className="label" htmlFor="repeat">Password again</label><input className="input" id="repeat" name="repeat" type="password" minLength={10} autoComplete="new-password" required /></div>
      </ActionForm>
      <Link className="link-tap mt-6 self-start" href="/admin/forgot">Ask for a new link</Link>
    </main>
  );
}

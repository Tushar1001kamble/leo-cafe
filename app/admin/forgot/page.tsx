import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm } from '@/components/admin';
import { Logo } from '@/components/logo';
import { forgotPassword } from '../actions';

export const metadata: Metadata = { title: 'Forgot password', robots: { index: false } };
export default function Forgot() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Logo /><h1 className="mb-3 mt-8 text-4xl">Forgot your password?</h1><p className="mb-8 text-mocha">Enter the email you sign in with. We will send you a link to choose a new password.</p>
      <ActionForm action={forgotPassword} submit="Send link">
        <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" autoComplete="username" required /></div>
      </ActionForm>
      <Link className="link-tap mt-6 self-start" href="/admin/login">Back to sign in</Link>
    </main>
  );
}

import type { Metadata } from 'next';
import { ActionForm } from '@/components/admin';
import { Logo } from '@/components/logo';
import { signIn } from '../actions';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };
export default function Login() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Logo /><h1 className="mb-8 mt-8 text-4xl">Sign in</h1>
      <ActionForm action={signIn} submit="Sign in">
        <div><label className="label" htmlFor="email">Email</label><input className="input" id="email" name="email" type="email" autoComplete="username" required /></div>
        <div><label className="label" htmlFor="password">Password</label><input className="input" id="password" name="password" type="password" autoComplete="current-password" required /></div>
      </ActionForm>
    </main>
  );
}

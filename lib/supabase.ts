import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from './database.types';
import { env } from './env';

const noSession = { auth: { persistSession: false, autoRefreshToken: false } };

/** What any visitor may read: the menu. */
export const publicDb = () => createClient<Database>(env.supabaseUrl, env.publishableKey, noSession);

/** Skips every access rule. Only for server code that has already decided the request is allowed. */
export const serviceDb = () => createClient<Database>(env.supabaseUrl, env.secretKey, noSession);

/** Acts as the signed-in owner or staff member, so the database rules still apply. */
export async function userDb() {
  const store = await cookies();
  return createServerClient<Database>(env.supabaseUrl, env.publishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { for (const c of list) store.set(c.name, c.value, c.options); }
        catch { /* pages cannot set cookies; proxy.ts refreshes them */ }
      },
    },
  });
}

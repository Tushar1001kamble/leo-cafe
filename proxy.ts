import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

// Keeps admin sign-ins fresh. Permission checks happen in each page and in the database.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const db = createServerClient(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const c of list) request.cookies.set(c.name, c.value);
        response = NextResponse.next({ request });
        for (const c of list) response.cookies.set(c.name, c.value, c.options);
      },
    },
  });
  const { data: { user } } = await db.auth.getUser();
  if (!user && !['/admin/login', '/admin/setup', '/admin/forgot', '/admin/reset'].includes(request.nextUrl.pathname)) return NextResponse.redirect(new URL('/admin/login', request.url));
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('X-Robots-Tag', 'noindex');
  return response;
}
export const config = { matcher: ['/admin', '/admin/:path*'] };

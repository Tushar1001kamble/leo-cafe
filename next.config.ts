import type { NextConfig } from 'next';

const supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL) : null;
const isLocal = supabase?.hostname === '127.0.0.1' || supabase?.hostname === 'localhost';
const dev = process.env.NODE_ENV === 'development';

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${dev ? ' ws:' : ''}`,
  'frame-src https://www.google.com https://maps.google.com',
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ');

export default {
  poweredByHeader: false,
  agentRules: false,
  images: {
    remotePatterns: supabase ? [new URL('/storage/v1/object/public/photos/**', supabase)] : [],
    dangerouslyAllowLocalIP: isLocal, // only for the Supabase running on your own computer
  },
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: '4mb' } }, // photos are shrunk in the browser first
  headers: async () => [{
    source: '/:path*',
    headers: [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
    ],
  }],
} satisfies NextConfig;

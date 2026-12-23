import 'server-only';

const need = (name: string) => {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name}. Copy .env.example to .env.local and fill it in.`);
  return v;
};
export const env = {
  get supabaseUrl() { return need('SUPABASE_URL'); },
  get publishableKey() { return need('SUPABASE_PUBLISHABLE_KEY'); },
  get secretKey() { return need('SUPABASE_SECRET_KEY'); },
  get siteUrl() { return need('SITE_URL').replace(/\/+$/, ''); },
  get cronSecret() { return need('CRON_SECRET'); },
  get formSecret() { return need('FORM_SECRET'); },
};

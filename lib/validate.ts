import { z } from 'zod';

/** Exactly what the customer ticks. It is saved with their consent, so change it only here. */
export const CONSENT = 'Send me Leo Cafe offers on WhatsApp or email. I can stop anytime.';

const text = (max: number, what: string) => z.string().trim().min(1, `${what} is needed.`).max(max, `${what} is too long.`);
const optional = (max: number) => z.string().trim().max(max, 'That is too long.').default('');
const day = z.string().regex(/^\d{4}-\d\d-\d\d$/, 'Choose a date.').refine(d => new Date(`${d}T00:00Z`).toISOString().startsWith(d), 'Choose a real date.');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:\d\d)?$/, 'Choose a time.');
const blankToNull = (v: unknown) => (v === '' || v === undefined ? null : v);

/** Turns what people type into digits with a country code. +91 is assumed. */
export function normalisePhone(input: string): string | null {
  const raw = input.trim();
  if (!/^\+?[\d\s().-]+$/.test(raw)) return null;
  let d = raw.replace(/\D/g, '');
  if (raw.startsWith('+')) { /* already has a country code */ }
  else if (d.startsWith('00')) d = d.slice(2);
  else { d = d.replace(/^0/, ''); if (d.length === 10) d = `91${d}`; else if (!/^91\d{10}$/.test(d)) return null; }
  if (d.startsWith('91') && !/^91[6-9]\d{9}$/.test(d)) return null;
  return /^[1-9]\d{7,14}$/.test(d) ? d : null;
}
const phone = (msg: string) => z.string().max(30, msg).transform((v, ctx) => {
  const d = normalisePhone(v);
  if (!d) { ctx.addIssue({ code: 'custom', message: msg }); return z.NEVER; }
  return d;
});
const email = z.string().trim().toLowerCase().max(200).pipe(z.union([z.literal(''), z.email('Check the email address.')], 'Check the email address.')).default('');

export const claimSchema = z.object({
  name: text(80, 'Your name').refine(n => /\p{L}/u.test(n) && !/[<>{}]|https?:|www\./i.test(n), 'Please enter your name.'),
  phone: phone('Enter a valid WhatsApp number, like 98765 43210.'),
  email,
  consent: z.literal('on').optional().transform(Boolean),
  birth_day: z.preprocess(blankToNull, z.coerce.number().int().min(1).max(31).nullable()),
  birth_month: z.preprocess(blankToNull, z.coerce.number().int().min(1).max(12).nullable()),
}).transform((v, ctx) => {
  // A birthday is only used for offers, so it is only kept when offers were asked for.
  if (!v.consent) return { ...v, birth_day: null, birth_month: null };
  const { birth_day: d, birth_month: m } = v;
  if (!d || !m || d > new Date(Date.UTC(2024, m, 0)).getUTCDate()) { ctx.addIssue({ code: 'custom', message: 'Choose the day and month of your birthday.', path: ['birth_day'] }); return z.NEVER; }
  return v;
});

export const normaliseCode = (v: unknown) => {
  const c = String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^LEO/, '');
  return /^[A-Z0-9]{4,6}$/.test(c) ? `LEO-${c}` : null;
};

const on = z.literal('on').optional().transform(Boolean);
export const productSchema = z.object({
  name: text(80, 'Name'), description: optional(300),
  category_id: z.coerce.number('Choose a category.').int().positive('Choose a category.'),
  price: z.coerce.number('Enter a price.').min(0, 'Enter a price.').max(99999, 'That price is too high.'),
  is_veg: z.enum(['veg', 'nonveg']).transform(v => v === 'veg'), sold_out: on, best_seller: on,
});

export const campaignSchema = z.object({
  name: text(80, 'Name'),
  kind: z.enum(['weekly', 'monthly', 'festival', 'season', 'one_time', 'birthday']),
  audience: z.enum(['all', 'new', 'visited', 'not_visited']),
  channel: z.enum(['auto', 'whatsapp', 'email']),
  message: text(600, 'Message').refine(m => [...m.matchAll(/\{\{(.*?)\}\}/g)].every(x => ['name', 'offer', 'code', 'expiry'].includes(x[1])),
    'Only {{name}}, {{offer}}, {{code}} and {{expiry}} can be used in curly brackets.'),
  discount_percent: z.coerce.number().int().min(1, 'Discount must be 1 to 100.').max(100, 'Discount must be 1 to 100.'),
  coupon_days: z.coerce.number().int().min(1, 'Code validity must be 1 to 90 days.').max(90, 'Code validity must be 1 to 90 days.'),
  start_date: day, end_date: z.preprocess(blankToNull, day.nullable()),
  weekday: z.preprocess(blankToNull, z.coerce.number().int().min(0).max(6).nullable()),
  month_day: z.preprocess(blankToNull, z.coerce.number().int().min(1).max(31).nullable()),
  send_time: time.refine(t => t.slice(0, 5) >= '10:00' && t.slice(0, 5) <= '19:30', 'Choose a time between 10:00 AM and 7:30 PM.'),
  date_confirmed: on, enabled: on,
}).superRefine((c, ctx) => {
  const bad = (message: string) => ctx.addIssue({ code: 'custom', message });
  const repeats = ['weekly', 'monthly', 'birthday'].includes(c.kind);
  if (!repeats && !c.end_date) bad('Choose an end date.');
  if (c.end_date && c.end_date < c.start_date) bad('The end date is before the start date.');
  if (c.kind === 'weekly' && c.weekday === null) bad('Choose a day of the week.');
  if (c.kind === 'monthly' && c.month_day === null) bad('Choose a day of the month.');
  if (['festival', 'season'].includes(c.kind) && c.enabled && !c.date_confirmed) bad('Tick the box to confirm the dates before switching this on.');
}).transform(c => ({ ...c, weekday: c.kind === 'weekly' ? c.weekday : null, month_day: c.kind === 'monthly' ? c.month_day : null }));

const link = z.string().trim().max(200).refine(v => !v || /^https:\/\/[^\s]+$/.test(v), 'Links must start with https://').default('');
export const settingsSchema = z.object({
  discount_percent: z.coerce.number().int().min(1, 'Discount must be 1 to 100.').max(100, 'Discount must be 1 to 100.'),
  coupon_days: z.coerce.number().int().min(1, 'Validity must be 1 to 365 days.').max(365, 'Validity must be 1 to 365 days.'),
  min_order: z.coerce.number().min(0, 'Minimum order cannot be negative.').max(99999),
  weekly_cap: z.coerce.number().int().min(1, 'The weekly limit must be 1 to 7.').max(7, 'The weekly limit must be 1 to 7.'),
  site_url: z.string().trim().toLowerCase().transform(v => v.replace(/\/+$/, '')).refine(v => !v || /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(v), 'The website address should look like https://leo-cafe-nu.vercel.app').default(''),
  demo: on, test_mode: on, address: optional(300), phone: optional(30), email, instagram: link, facebook: link, story: optional(3000),
  whatsapp: z.string().trim().transform((v, ctx) => {
    if (!v) return '';
    const d = normalisePhone(v);
    if (!d) { ctx.addIssue({ code: 'custom', message: 'Check the WhatsApp number.' }); return z.NEVER; }
    return d;
  }),
});
export const hoursSchema = z.array(z.object({ open: time, close: time, closed: z.boolean() })
  .refine(h => h.closed || h.open !== h.close, 'Opening and closing times cannot be the same.')).length(7);

export const staffSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email('Check the email address.')),
  password: z.string().min(10, 'Use at least 10 characters.').max(72), role: z.enum(['owner', 'staff']),
});
export const passwordSchema = z.object({ current: z.string().min(1, 'Enter your current password.').max(200), password: staffSchema.shape.password });

const key = (label: string, ok: RegExp) => z.string().trim().max(1000).refine(v => !v || ok.test(v), `${label} does not look right. Copy it again.`).default('');
/** Blank means "keep what is saved". */
export const whatsappSchema = z.object({
  WHATSAPP_PHONE_NUMBER_ID: key('The phone number ID', /^\d{6,25}$/), WHATSAPP_BUSINESS_ID: key('The Business Account ID', /^\d{6,25}$/),
  WHATSAPP_APP_ID: key('The App ID', /^\d{6,25}$/), WHATSAPP_APP_SECRET: key('The App Secret', /^[0-9a-f]{32}$/i),
  WHATSAPP_TOKEN: key('The access token', /^[\w|-]{20,}$/), WHATSAPP_TEMPLATE_LANG: key('The language code', /^[a-z]{2,3}(_[A-Z]{2})?$/),
});
export const emailSchema = z.object({
  EMAIL_FROM: key('The sender', /^([^<>\r\n]+<[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+>|[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+)$/),
  RESEND_API_KEY: key('The API key', /^re_\w+$/), RESEND_WEBHOOK_SECRET: key('The signing secret', /^whsec_[\w+/=]+$/),
});
export const gmailSchema = z.object({
  GMAIL_USER: z.string().trim().toLowerCase().pipe(z.email('Enter the full Gmail address.')),
  GMAIL_APP_PASSWORD: z.string().transform(s => s.replace(/\s/g, '')).pipe(z.string().regex(/^[a-z]{16}$/i, 'The app password has 16 letters. It is not your normal Gmail password.')),
});
export const firstError = (e: z.ZodError) => e.issues[0]?.message ?? 'Please check the form.';

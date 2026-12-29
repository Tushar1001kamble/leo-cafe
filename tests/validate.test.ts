import { expect, test } from 'vitest';
import { campaignSchema, claimSchema, normaliseCode, normalisePhone } from '@/lib/validate';

test('phone numbers', () => {
  for (const ok of ['98765 43210', '+91 98765 43210', '098765-43210', '919876543210', '0091 9876543210']) expect(normalisePhone(ok), ok).toBe('919876543210');
  expect(normalisePhone('+44 7700 900123')).toBe('447700900123');
  for (const bad of ['', '+91 ', '12345', '1234567890', '+91 12345 67890', '98765432101', 'abc', '9876543210 x']) expect(normalisePhone(bad), bad).toBeNull();
});
test('coupon codes as people type them', () => {
  for (const c of ['leo-7k4p', 'LEO 7K4P', '7k4p', ' leo7k4p ']) expect(normaliseCode(c)).toBe('LEO-7K4P');
  expect(normaliseCode('LEO-')).toBeNull(); expect(normaliseCode("x; drop table")).toBeNull();
});
test('sign-up form', () => {
  const base = { name: 'Asha', phone: '9876543210', email: '' };
  expect(claimSchema.parse(base)).toMatchObject({ consent: false, birth_day: null });
  expect(claimSchema.parse({ ...base, birth_day: '3', birth_month: '4' }).birth_day).toBeNull(); // not kept without consent
  expect(claimSchema.parse({ ...base, consent: 'on', birth_day: '29', birth_month: '2' })).toMatchObject({ birth_day: 29, birth_month: 2 });
  for (const bad of [{ consent: 'on' }, { consent: 'on', birth_day: '31', birth_month: '4' }, { name: ' ' }, { name: 'Win http://x.co' }, { email: 'nope' }, { phone: '123' }])
    expect(claimSchema.safeParse({ ...base, ...bad }).success, JSON.stringify(bad)).toBe(false);
});
test('campaign form', () => {
  const base = { name: 'x', kind: 'weekly', audience: 'all', channel: 'auto', message: 'hi {{name}}', discount_percent: '10', coupon_days: '7', start_date: '2027-01-01', end_date: '', weekday: '5', send_time: '11:00' };
  expect(campaignSchema.safeParse(base).success).toBe(true);
  for (const bad of [{ send_time: '09:59' }, { send_time: '19:31' }, { message: '{{phone}}' }, { weekday: '' }, { kind: 'festival', end_date: '2027-01-02', enabled: 'on' }, { end_date: '2026-01-01' }, { start_date: '2027-02-30' }])
    expect(campaignSchema.safeParse({ ...base, ...bad }).success, JSON.stringify(bad)).toBe(false);
});

test('connection keys and the website address are checked, and blanks are allowed', async () => {
  const { settingsSchema, whatsappSchema, emailSchema } = await import('@/lib/validate');
  expect(whatsappSchema.safeParse({}).success).toBe(true);
  expect(whatsappSchema.safeParse({ WHATSAPP_PHONE_NUMBER_ID: '+91 98765 43210' }).success).toBe(false);
  expect(whatsappSchema.safeParse({ WHATSAPP_PHONE_NUMBER_ID: '123/../9' }).success).toBe(false);
  expect(emailSchema.safeParse({ EMAIL_FROM: 'Leo Cafe <a@leo.in>' }).success).toBe(true);
  expect(emailSchema.safeParse({ EMAIL_FROM: 'Leo\r\nBcc: x <a@leo.in>' }).success).toBe(false);
  const url = (v: string) => settingsSchema.shape.site_url.safeParse(v);
  expect(url('https://Leo-Cafe-nu.vercel.app/').data).toBe('https://leo-cafe-nu.vercel.app');
  for (const bad of ['http://a.in', 'https://a.in/offer', 'leo', 'https://localhost']) expect(url(bad).success, bad).toBe(false);
});

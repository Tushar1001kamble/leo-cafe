import { requireMember } from '@/lib/auth';
import { dateTime, today } from '@/lib/format';

// Text starting with = + - @ would run as a formula in Excel, so it gets a leading quote.
const cell = (v: unknown) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
// With spaces, Excel and Google Sheets keep the number whole instead of showing 9.19E+11.
const spaced = (p: string) => p.replace(/^91(\d{5})(\d{5})$/, '91 $1 $2').replace(/^(\d{8,})$/, '$1 ');
export async function GET() {
  const { db, member } = await requireMember('look');
  const lines = [['Name', 'Phone', 'Email', 'Birthday (day/month)', 'Gets offers', 'Consent date', 'Consent wording', 'Coupons', 'Joined'].map(cell).join(',')];
  let after = '';
  for (;;) {
    let query = db.from('customers').select('*, consents (granted, wording, created_at), coupons (code, redeemed_at)').eq('is_demo', member.role === 'viewer').order('id').order('created_at', { referencedTable: 'consents', ascending: false }).limit(1000);
    if (after) query = query.gt('id', after);
    const { data, error } = await query;
    if (error) return new Response('The export failed. Please try again.', { status: 500 });
    for (const c of data) {
      const k = c.consents.find(x => x.granted);
      lines.push([c.name, spaced(c.phone), c.email, c.birth_day ? `${c.birth_day}/${c.birth_month}` : '', c.marketing_opt_in ? 'Yes' : 'No', k && dateTime(k.created_at), k?.wording, c.coupons.map(x => `${x.code}${x.redeemed_at ? ' (used)' : ''}`).join(' '), dateTime(c.created_at)].map(cell).join(','));
    }
    if (data.length < 1000) break;
    after = data[data.length - 1].id;
  }
  return new Response(`\uFEFF${lines.join('\r\n')}`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="leo-cafe-customers-${today()}.csv"` } });
}

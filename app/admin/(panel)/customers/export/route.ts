import { requireMember } from '@/lib/auth';
import { dateTime, today } from '@/lib/format';

// Text starting with = + - @ would run as a formula in Excel, so it gets a leading quote.
const cell = (v: unknown) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export async function GET() {
  const { db } = await requireMember();
  const lines = [['Name', 'Phone', 'Email', 'Birthday (day/month)', 'Gets offers', 'Consent date', 'Consent wording', 'Joined'].map(cell).join(',')];
  let after = '';
  for (;;) {
    let query = db.from('customers').select('*, consents (granted, wording, created_at)').order('id').order('created_at', { referencedTable: 'consents', ascending: false }).limit(1000);
    if (after) query = query.gt('id', after);
    const { data, error } = await query;
    if (error) return new Response('The export failed. Please try again.', { status: 500 });
    for (const c of data) {
      const k = c.consents.find(x => x.granted);
      lines.push([c.name, c.phone, c.email, c.birth_day ? `${c.birth_day}/${c.birth_month}` : '', c.marketing_opt_in ? 'Yes' : 'No', k && dateTime(k.created_at), k?.wording, dateTime(c.created_at)].map(cell).join(','));
    }
    if (data.length < 1000) break;
    after = data[data.length - 1].id;
  }
  return new Response(`\uFEFF${lines.join('\r\n')}`, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Disposition': `attachment; filename="leo-cafe-customers-${today()}.csv"` } });
}

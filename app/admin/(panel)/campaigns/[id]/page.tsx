import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm } from '@/components/admin';
import { CampaignForm } from '@/components/campaign-form';
import { requireMember } from '@/lib/auth';
import { today } from '@/lib/format';
import { deleteCampaign } from '../../../actions';

export const metadata: Metadata = { title: 'Edit campaign' };
export default async function EditCampaign({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireMember('look');
  const { id } = await params;
  const c = id === 'new' ? null : (await db.from('campaigns').select('*').eq('id', id).maybeSingle()).data;
  if (id !== 'new' && !c) notFound();
  return (
    <div className="max-w-2xl"><Link className="link-tap" href="/admin/campaigns">All campaigns</Link><h1 className="mb-7 mt-3 text-4xl">{c?.name ?? 'New campaign'}</h1>
      <CampaignForm c={c} today={today()} />
      {c && <div className="mt-10 border-t border-line pt-6"><ActionForm action={deleteCampaign} submit="Delete campaign" quiet confirm={`Delete ${c.name}? Codes already sent keep working.`}><input type="hidden" name="id" value={c.id} /></ActionForm></div>}
    </div>
  );
}

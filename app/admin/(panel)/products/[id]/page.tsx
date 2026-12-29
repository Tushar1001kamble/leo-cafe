import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm, PhotoInput } from '@/components/admin';
import { requireMember } from '@/lib/auth';
import { photoUrl } from '@/lib/site';
import { deleteProduct, saveProduct } from '../../../actions';

export const metadata: Metadata = { title: 'Edit product' };
export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { db } = await requireMember('look');
  const { id } = await params;
  const [{ data: cats }, found] = await Promise.all([db.from('categories').select('id, name').order('sort'), id === 'new' ? null : db.from('products').select('*').eq('id', id).maybeSingle()]);
  const p = found?.data;
  if (id !== 'new' && !p) notFound();
  return (
    <div className="max-w-xl">
      <Link className="link-tap" href="/admin/products">All products</Link>
      <h1 className="mb-7 mt-3 text-4xl">{p ? p.name : 'Add product'}</h1>
      <ActionForm action={saveProduct} submit={p ? 'Save product' : 'Add to menu'}>
        {p && <input type="hidden" name="id" value={p.id} />}
        <div><label className="label" htmlFor="name">Name</label><input className="input" id="name" name="name" required maxLength={80} defaultValue={p?.name} /></div>
        <div><label className="label" htmlFor="description">Description</label><textarea className="input" id="description" name="description" rows={2} maxLength={300} defaultValue={p?.description} /></div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div><label className="label" htmlFor="price">Price (₹)</label><input className="input" id="price" name="price" type="number" inputMode="decimal" min={0} step="0.01" required defaultValue={p?.price} /></div>
          <div><label className="label" htmlFor="category">Category</label><select className="input" id="category" name="category_id" required defaultValue={p?.category_id ?? ''}><option value="" disabled>Choose</option>{cats?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        </div>
        <fieldset className="flex gap-6"><legend className="label">Food type</legend>
          {[['veg', 'Veg'], ['nonveg', 'Non-veg']].map(([v, l]) => <label key={v} className="flex min-h-11 items-center gap-2.5"><input type="radio" name="is_veg" value={v} className="check mt-0" defaultChecked={(p?.is_veg ?? true) === (v === 'veg')} />{l}</label>)}</fieldset>
        <div><span className="label">Photo</span><PhotoInput name="photo" current={p?.image_path && photoUrl(p.image_path)} />
          {p?.image_path && <label className="mt-2 flex min-h-11 items-center gap-2.5"><input type="checkbox" className="check mt-0" name="remove_photo" />Remove the current photo</label>}</div>
        <div className="flex flex-wrap gap-x-8">
          <label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" className="check mt-0" name="best_seller" defaultChecked={p?.best_seller} />Best seller</label>
          <label className="flex min-h-11 items-center gap-2.5"><input type="checkbox" className="check mt-0" name="sold_out" defaultChecked={p?.sold_out} />Sold out</label>
        </div>
      </ActionForm>
      {p && <div className="mt-10 border-t border-line pt-6"><ActionForm action={deleteProduct} submit="Delete product" quiet confirm={`Delete ${p.name} from the menu?`}><input type="hidden" name="id" value={p.id} /></ActionForm></div>}
    </div>
  );
}

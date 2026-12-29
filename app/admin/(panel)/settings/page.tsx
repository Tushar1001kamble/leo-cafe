import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionForm, PhotoInput } from '@/components/admin';
import { requireMember } from '@/lib/auth';
import { DAYS } from '@/lib/format';
import { photoUrl, siteUrl, type Hours, type Photos } from '@/lib/site';
import { addMember, changePassword, removeMember, saveHours, savePhoto, saveSettings } from '../../actions';

export const metadata: Metadata = { title: 'Settings' };
const Field = ({ name, label, hint, ...rest }: { name: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) =>
  <div><label className="label" htmlFor={rest.id ?? name}>{label}</label><input className="input" id={name} name={name} {...rest} />{hint && <p className="hint">{hint}</p>}</div>;

export default async function Settings() {
  const { db, member } = await requireMember('look');
  const [{ data: s }, { data: team }] = await Promise.all([db.from('settings').select('*').single(), db.from('admin_users').select('user_id, email, role').order('created_at')]);
  const address = await siteUrl();
  if (!s) throw new Error('Settings could not be loaded');
  const hours = s.hours as Hours, photos = s.photos as Photos;
  const Slot = ({ slot, title, path }: { slot: string; title: string; path?: string }) => <div className="space-y-3"><h3 className="text-xl">{title}</h3>
    <ActionForm key={path} action={savePhoto} submit="Upload" quiet className="space-y-3"><input type="hidden" name="slot" value={slot} /><PhotoInput name="photo" current={path && photoUrl(path)} /></ActionForm>
    {path && <ActionForm action={savePhoto} submit="Remove photo" quiet confirm="Remove this photo?"><input type="hidden" name="remove" value={path} /></ActionForm>}</div>;
  return (
    <div className="max-w-2xl space-y-14 [&_h2]:mb-5 [&_h2]:text-2xl">
      <h1 className="text-4xl">Settings</h1>
      <ActionForm action={saveSettings} submit="Save settings" className="space-y-10">
        <section><h2>Welcome offer</h2><div className="grid gap-5 sm:grid-cols-3">
          <Field name="discount_percent" label="Discount (%)" type="number" min={1} max={100} required defaultValue={s.discount_percent} />
          <Field name="coupon_days" label="Valid for (days)" type="number" min={1} max={365} required defaultValue={s.coupon_days} />
          <Field name="min_order" label="Minimum order (₹)" type="number" min={0} step="0.01" required defaultValue={s.min_order} hint="0 for none" /></div></section>
        <section><h2>Messages</h2>
          <label className="flex items-start gap-3"><input type="checkbox" className="check" name="test_mode" defaultChecked={s.test_mode} /><span>Test mode<span className="hint block">Messages are logged but never sent. Untick to go live.</span></span></label>
          <p className="mt-4"><Link className="link" href="/admin/connections">Connect WhatsApp and email</Link></p>
          <div className="mt-5 max-w-xs"><Field name="weekly_cap" label="Most offers per customer each week" type="number" min={1} max={7} required defaultValue={s.weekly_cap} hint="Birthday messages are always sent." /></div></section>
        <section><h2>Portfolio demo</h2>
          <label className="flex items-start gap-3"><input type="checkbox" className="check" name="demo" defaultChecked={!!s.demo_since} /><span>Let visitors look around<span className="hint block">Shows a demo notice, a “How it works” page and a “Try the admin” button. Visitors see 40 made-up customers, never real sign-ups, and cannot change anything. Turning it off removes the made-up customers.</span></span></label></section>
        <section><h2>Cafe details</h2><div className="space-y-5">
          <Field name="site_url" label="Website address" type="url" defaultValue={s.site_url} placeholder={address} hint="The QR code and email links open this address. If you change it, print new cards." />
          <div><label className="label" htmlFor="address">Address</label><textarea className="input" id="address" name="address" rows={2} maxLength={300} defaultValue={s.address} /></div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field name="phone" label="Phone" type="tel" defaultValue={s.phone} /><Field name="whatsapp" label="WhatsApp number for customers" type="tel" defaultValue={s.whatsapp && `+${s.whatsapp}`} />
            <Field name="email" label="Email" type="email" defaultValue={s.email} /><Field name="instagram" label="Instagram link" type="url" placeholder="https://" defaultValue={s.instagram} /><Field name="facebook" label="Facebook link" type="url" placeholder="https://" defaultValue={s.facebook} /></div>
          <div><label className="label" htmlFor="story">Our story</label><textarea className="input" id="story" name="story" rows={6} maxLength={3000} defaultValue={s.story} /></div></div></section>
      </ActionForm>
      <section><h2>Opening hours</h2><ActionForm action={saveHours} submit="Save hours">
        <div>{[1, 2, 3, 4, 5, 6, 0].map(i => <div key={i} className="flex flex-wrap items-center gap-3 border-t border-line py-2"><span className="w-28">{DAYS[i]}</span>
          <input className="input w-auto" type="time" name={`open${i}`} aria-label={`${DAYS[i]} opens`} required defaultValue={hours[i]?.open ?? '09:00'} /><span>to</span><input className="input w-auto" type="time" name={`close${i}`} aria-label={`${DAYS[i]} closes`} required defaultValue={hours[i]?.close ?? '21:00'} />
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="check mt-0" name={`closed${i}`} defaultChecked={hours[i]?.closed} />Closed</label></div>)}</div>
        {!hours.length && <p className="text-mocha">These times are only examples and are not on the website until you save.</p>}</ActionForm></section>
      <section><h2>Photos</h2><div className="space-y-9"><Slot slot="hero" title="Home page" path={photos.hero} /><Slot slot="story" title="Our story" path={photos.story} />
        <div className="space-y-4"><h3 className="text-xl">Gallery</h3>
          {!!photos.gallery?.length && <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">{photos.gallery.map(g => <li key={g} className="space-y-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/_next/image?url=${encodeURIComponent(photoUrl(g))}&w=384&q=75`} alt="Gallery photo" className="aspect-[4/3] w-full rounded-xl object-cover" /><ActionForm action={savePhoto} submit="Remove" quiet confirm="Remove this photo?"><input type="hidden" name="remove" value={g} /></ActionForm></li>)}</ul>}
          <ActionForm key={photos.gallery?.length ?? 0} action={savePhoto} submit="Add to gallery" quiet className="space-y-3"><input type="hidden" name="slot" value="gallery" /><PhotoInput name="photo" /></ActionForm></div></div></section>
      <section><h2>Team</h2><ul className="mb-7">{team?.map(t => <li key={t.user_id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3"><span className="break-all">{t.email} <span className="text-mocha">({t.role})</span></span>
        {t.user_id !== member.id && <ActionForm action={removeMember} submit="Remove" quiet confirm={`Remove ${t.email}?`}><input type="hidden" name="id" value={t.user_id} /></ActionForm>}</li>)}</ul>
        <h3 className="mb-3 text-xl">Add someone</h3><ActionForm action={addMember} submit="Add to team" reset><div className="grid gap-5 sm:grid-cols-2">
          <Field name="email" id="staff-email" label="Email" type="email" required autoComplete="off" /><Field name="password" label="Password" type="password" minLength={10} required autoComplete="new-password" hint="At least 10 characters" />
          <div><label className="label" htmlFor="role">Role</label><select className="input" id="role" name="role" defaultValue="staff"><option value="staff">Staff: coupons only</option><option value="owner">Owner: everything</option></select></div></div></ActionForm></section>
      <section><h2>Your password</h2><ActionForm action={changePassword} submit="Change password" reset><div className="grid gap-5 sm:grid-cols-2">
        <Field name="current" label="Current password" type="password" required autoComplete="current-password" /><Field name="password" id="new-password" label="New password" type="password" minLength={10} required autoComplete="new-password" hint="At least 10 characters" /></div></ActionForm></section>
    </div>
  );
}

import type { Metadata } from 'next';
import { ActionForm } from '@/components/admin';
import { WhatsAppSetup } from '@/components/whatsapp-setup';
import { requireMember } from '@/lib/auth';
import { emailReady, getConnections, whatsappReady, type Connections } from '@/lib/connections';
import { siteUrl } from '@/lib/site';
import { disconnect, saveEmail, saveWhatsApp, sendTest } from '../../actions';

export const metadata: Metadata = { title: 'Connections' };
const Key = ({ name, label, hint, saved, value, ...rest }: { name: string; label: string; hint?: string; saved?: boolean; value?: string } & React.InputHTMLAttributes<HTMLInputElement>) =>
  <div><label className="label" htmlFor={name}>{label}</label>
    <input className="input" id={name} name={name} defaultValue={value} placeholder={saved ? 'Saved. Type to replace' : undefined} autoComplete="off" spellCheck={false} {...rest} />{hint && <p className="hint">{hint}</p>}</div>;

export default async function ConnectionsPage() {
  const { member } = await requireMember('look');
  const [c, site] = await Promise.all([member.role === 'owner' ? getConnections() : {}, siteUrl()]) as [Connections, string];
  // Secret values stay on the server: the page only learns whether they are saved.
  const secret = (name: 'WHATSAPP_TOKEN' | 'WHATSAPP_APP_SECRET' | 'RESEND_API_KEY' | 'RESEND_WEBHOOK_SECRET') => ({ name, type: 'password', autoComplete: 'new-password', saved: !!c[name] });
  const wa = whatsappReady(c), mail = emailReady(c);
  return (
    <div className="max-w-2xl space-y-14 [&_h2]:mb-3 [&_h2]:text-2xl">
      <div><h1 className="text-4xl">Connections</h1><p className="mt-4">Connect the accounts that send your messages. Keys are stored encrypted and are never shown again.</p></div>
      <section><h2>WhatsApp: {wa ? 'keys added' : 'not connected'}</h2>
        <p className="mb-6">At <a className="link" href="https://developers.facebook.com/apps" target="_blank" rel="noreferrer">developers.facebook.com</a>, create a Business app and add WhatsApp. The IDs are on its API Setup page.</p>
        <ActionForm action={saveWhatsApp} submit="Save WhatsApp keys">
          <div className="grid gap-5 sm:grid-cols-2">
            <Key name="WHATSAPP_PHONE_NUMBER_ID" label="Phone number ID" inputMode="numeric" value={c.WHATSAPP_PHONE_NUMBER_ID} hint="Not the phone number itself" />
            <Key name="WHATSAPP_BUSINESS_ID" label="WhatsApp Business Account ID" inputMode="numeric" value={c.WHATSAPP_BUSINESS_ID} />
            <Key name="WHATSAPP_APP_ID" label="App ID" inputMode="numeric" value={c.WHATSAPP_APP_ID} hint="App settings > Basic" />
            <Key {...secret('WHATSAPP_APP_SECRET')} label="App Secret" hint="App settings > Basic" /></div>
          <Key {...secret('WHATSAPP_TOKEN')} label="Permanent access token" hint="Business Settings > System users. Give it whatsapp_business_messaging and whatsapp_business_management." />
          <div className="max-w-xs"><Key name="WHATSAPP_TEMPLATE_LANG" label="Template language" value={c.WHATSAPP_TEMPLATE_LANG || 'en'} hint="Leave as en unless Meta shows another code" /></div>
        </ActionForm>
        <div className="mt-10"><h3 className="mb-2 text-xl">Finish with Meta</h3><p className="mb-4">This checks the number, sends the two message templates to Meta for approval, and connects STOP replies and delivery reports. Press it again later to see if Meta has approved them.</p><WhatsAppSetup /></div>
        {wa && <div className="mt-8"><ActionForm action={disconnect} submit="Disconnect WhatsApp" quiet confirm="Remove the saved WhatsApp keys?"><input type="hidden" name="what" value="whatsapp" /></ActionForm></div>}
      </section>
      <section><h2>Email: {mail ? 'keys added' : 'not connected'}</h2>
        <p className="mb-6">Optional. Used when WhatsApp cannot deliver. <a className="link" href="https://resend.com" target="_blank" rel="noreferrer">Resend</a> only sends to customers from a domain you own, so a free vercel.app address is not enough.</p>
        <ActionForm action={saveEmail} submit="Save email keys">
          <Key name="EMAIL_FROM" label="Sender" value={c.EMAIL_FROM} placeholder="Leo Cafe <offers@your-domain.com>" />
          <div className="grid gap-5 sm:grid-cols-2"><Key {...secret('RESEND_API_KEY')} label="API key" /><Key {...secret('RESEND_WEBHOOK_SECRET')} label="Webhook signing secret" /></div>
          <p className="text-mocha">In Resend, add this webhook with the events delivered, bounced, failed and complained: <strong className="[overflow-wrap:anywhere]">{site}/api/webhooks/resend</strong></p>
        </ActionForm>
        {mail && <div className="mt-8"><ActionForm action={disconnect} submit="Disconnect email" quiet confirm="Remove the saved email keys?"><input type="hidden" name="what" value="email" /></ActionForm></div>}
      </section>
      <section><h2>Send yourself a test</h2><p className="mb-4">This sends one real message, even in test mode. Meta may charge for it, and the WhatsApp template must be approved first.</p>
        <ActionForm action={sendTest} submit="Send test"><div className="max-w-sm"><label className="label" htmlFor="to">Your WhatsApp number or email</label><input className="input" id="to" name="to" required /></div></ActionForm></section>
    </div>
  );
}

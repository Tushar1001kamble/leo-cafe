import type { Metadata } from 'next';
import { ActionForm } from '@/components/admin';
import { WhatsAppSetup } from '@/components/whatsapp-setup';
import { requireMember } from '@/lib/auth';
import { emailReady, getConnections, gmailReady, resendReady, whatsappReady, type Connections } from '@/lib/connections';
import { siteUrl } from '@/lib/site';
import { disconnect, saveEmail, saveGmail, saveWhatsApp, sendTest } from '../../actions';

export const metadata: Metadata = { title: 'Connections' };
const Key = ({ name, label, hint, saved, value, ...rest }: { name: string; label: string; hint?: string; saved?: boolean; value?: string } & React.InputHTMLAttributes<HTMLInputElement>) =>
  <div><label className="label" htmlFor={name}>{label}</label>
    <input className="input" id={name} name={name} defaultValue={value} placeholder={saved ? 'Saved. Type to replace' : undefined} autoComplete="off" spellCheck={false} {...rest} />{hint && <p className="hint">{hint}</p>}</div>;

export default async function ConnectionsPage() {
  const { member } = await requireMember('look');
  const [c, site] = await Promise.all([member.role === 'owner' ? getConnections() : {}, siteUrl()]) as [Connections, string];
  // Secret values stay on the server: the page only learns whether they are saved.
  const secret = (name: 'WHATSAPP_TOKEN' | 'WHATSAPP_APP_SECRET' | 'GMAIL_APP_PASSWORD' | 'RESEND_API_KEY' | 'RESEND_WEBHOOK_SECRET') => ({ name, type: 'password', autoComplete: 'new-password', saved: !!c[name] });
  const wa = whatsappReady(c), mail = emailReady(c);
  return (
    <div className="max-w-2xl space-y-14 [&_h2]:mb-3 [&_h2]:text-2xl">
      <div><h1 className="text-4xl">Connections</h1><p className="mt-4">Connect the accounts that send your messages. Keys are stored encrypted and are never shown again.</p></div>
      <section><h2>WhatsApp: {wa ? 'keys added' : 'not connected'}</h2>
        <ol className="mb-6 list-decimal space-y-2 pl-5">
          <li>At <a className="link" href="https://developers.facebook.com/apps" target="_blank" rel="noreferrer">developers.facebook.com</a>, create an app for WhatsApp and choose or create a business portfolio.</li>
          <li>Open <strong>WhatsApp, API Setup</strong>. Copy the two IDs from there. Meta gives you a free test number that can message up to five phones you add under “To”.</li>
          <li>Under <strong>App settings, Basic</strong>, copy the App ID and App Secret. Use <strong className="[overflow-wrap:anywhere]">{site}/privacy</strong> as the privacy policy address, then publish the app. Meta needs that before STOP replies reach this site.</li>
          <li>For customers outside those five phones, add your own number in WhatsApp Manager, with a payment method. Then replace the phone number ID here.</li>
        </ol>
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
        <p className="mb-6">Used when WhatsApp cannot deliver and the customer gave an address.{gmailReady(c) && !resendReady(c) && <> Sending from <strong className="font-medium">{c.GMAIL_USER}</strong>.</>}</p>
        <h3 className="mb-2 text-xl">With Gmail</h3>
        <p className="mb-4">Free, and no domain needed. Customers see this address, so create a Gmail account for the cafe. Turn on 2-Step Verification, then make an app password at <a className="link" href="https://myaccount.google.com/apppasswords" target="_blank" rel="noreferrer">myaccount.google.com/apppasswords</a>.</p>
        <ActionForm action={saveGmail} submit="Check and save Gmail"><div className="grid gap-5 sm:grid-cols-2">
          <Key name="GMAIL_USER" label="Gmail address" type="email" value={c.GMAIL_USER} /><Key {...secret('GMAIL_APP_PASSWORD')} label="App password" hint="16 letters, not your normal password" /></div></ActionForm>
        <details className="mt-8"><summary className="min-h-11 cursor-pointer py-2 font-medium">Use your own domain with Resend instead</summary>
          <p className="mb-5 mt-2"><a className="link" href="https://resend.com" target="_blank" rel="noreferrer">Resend</a> handles more email and reports what was delivered, but it only sends to customers from a domain you own. It is used instead of Gmail once both are saved.</p>
        <ActionForm action={saveEmail} submit="Save email keys">
          <Key name="EMAIL_FROM" label="Sender" value={c.EMAIL_FROM} placeholder="Leo Cafe <offers@your-domain.com>" />
          <div className="grid gap-5 sm:grid-cols-2"><Key {...secret('RESEND_API_KEY')} label="API key" /><Key {...secret('RESEND_WEBHOOK_SECRET')} label="Webhook signing secret" /></div>
          <p className="text-mocha">In Resend, add this webhook with the events delivered, bounced, failed and complained: <strong className="[overflow-wrap:anywhere]">{site}/api/webhooks/resend</strong></p>
        </ActionForm>
        </details>
        {mail && <div className="mt-8"><ActionForm action={disconnect} submit="Disconnect email" quiet confirm="Remove the saved email keys?"><input type="hidden" name="what" value="email" /></ActionForm></div>}
      </section>
      <section><h2>Send yourself a test</h2><p className="mb-4">This sends one real message, even in test mode. Meta may charge for it, and the WhatsApp template must be approved first.</p>
        <ActionForm action={sendTest} submit="Send test"><div className="max-w-sm"><label className="label" htmlFor="to">Your WhatsApp number or email</label><input className="input" id="to" name="to" required /></div></ActionForm></section>
    </div>
  );
}

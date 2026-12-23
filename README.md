# Leo Cafe

A website for the cafe, a QR code offer, and automatic WhatsApp and email messages.

- Public pages: `/`, `/menu`, `/about`, `/contact`, `/privacy`
- The page behind the QR code: `/offer`
- Owner and staff: `/admin`

Built with Next.js, Supabase, WhatsApp Cloud API and Resend. How to run the cafe day to day is in [OWNER-GUIDE.md](OWNER-GUIDE.md).

## Put it online

You need accounts at GitHub, Supabase and Vercel. Do steps 1 to 4 first. The site then works fully, with messages in test mode. Add WhatsApp and email when you are ready.

### 1. Supabase (database)

1. Create a project at supabase.com. Choose the Mumbai region.
2. On your computer, install Node.js 20.9 or newer, open this folder in a terminal and run:

   ```bash
   npm install
   npx supabase login
   npx supabase link
   npx supabase db push --include-seed
   ```

   This creates the tables, the security rules, a sample menu and starter offers.
3. In Supabase, open **Authentication > Sign In / Providers** and turn off **Allow new users to sign up**.
4. Copy `.env.example` to `.env.local`. From **Project Settings > API keys**, fill in `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY`. Fill in `CRON_SECRET` and `FORM_SECRET` with two long random strings.
5. Create your own login:

   ```bash
   npm run create-owner -- you@example.com "a long password"
   ```

To try it on your computer, run `npm run dev` and open http://localhost:3000.

### 2. Vercel (website)

1. Put this folder in a private GitHub repository. `.env.local` is left out automatically.
2. In Vercel, choose **Add New > Project** and pick the repository.
3. Before deploying, add every key from `.env.local` under **Environment Variables**. Set `SITE_URL` to your real address, for example `https://leocafe.in`.
4. Deploy. After changing any key later, deploy again.

Vercel's free plan is for personal use only, so a cafe needs a paid plan.

### 3. Turn on the timer

Supabase calls the website every minute so that offers go out on time. In Supabase, open **SQL Editor** and run this once, with your own values:

```sql
select vault.create_secret('https://leocafe.in', 'site_url');
select vault.create_secret('the same value as CRON_SECRET', 'cron_secret');
```

To check it, wait two minutes and run `select status_code, content from net._http_response order by created desc limit 5;`. You should see `200`.

### 4. Finish in the admin panel

Sign in at `/admin`. Add the address, opening hours, photos and your story in **Settings**, and replace the sample menu in **Products**. Print the QR card only after `SITE_URL` is your real address.

### 5. WhatsApp

1. At developers.facebook.com, create a Business app and add **WhatsApp**. Add the cafe's number. A number used in the normal WhatsApp app cannot be used here at the same time unless Meta offers you coexistence.
2. In WhatsApp Manager, create these two templates. Category **Marketing**, language **English**, names and text exactly as shown:

   `leo_welcome`
   > Hi {{1}}, welcome to Leo Cafe! Here is {{2}} for your visit. Show code {{3}} at the counter before {{4}}. Reply STOP to stop our offers.

   `leo_offer`
   > Hi {{1}}, here is an offer from Leo Cafe. {{2}} Show code {{3}} at the counter before {{4}}. Reply STOP to stop these messages.

   Meta asks for sample values. Use, for example: `Asha`, `25% off` (or `Enjoy 20% off on cold drinks.`), `LEO-7K4P`, `30 Jan 2027`. Meta decides whether to approve them, usually within a day. If the language you picked has another code, such as `en_US`, put it in `WHATSAPP_TEMPLATE_LANG`.
3. Create a **System user** in Meta Business Settings with the `whatsapp_business_messaging` permission and make a permanent token. Put it in `WHATSAPP_TOKEN`. Put the phone number ID (not the phone number) in `WHATSAPP_PHONE_NUMBER_ID`, and the App Secret in `WHATSAPP_APP_SECRET`.
4. Make up a random text for `WHATSAPP_VERIFY_TOKEN` and deploy again.
5. In the Meta app, open **WhatsApp > Configuration**. Set the webhook to `https://your-address/api/webhooks/whatsapp` with the same verify token, then subscribe to **messages**. STOP replies and delivery reports need this.

Meta charges for each marketing message, so add a payment method and check their price for India.

### 6. Email

1. At resend.com, add your domain and the DNS records it shows you.
2. Put an API key in `RESEND_API_KEY` and your sender in `EMAIL_FROM`.
3. Under **Webhooks**, add `https://your-address/api/webhooks/resend` with the events delivered, bounced, failed and complained. Put its signing secret in `RESEND_WEBHOOK_SECRET`.

### 7. Go live

1. Sign up on `/offer` with your own phone and tick the box.
2. In **Settings**, untick **Test mode**.
3. Sign up with a second number of your own and check that the message arrives. Reply STOP and check that **Customers** shows "No offers".
4. Switch on the campaigns you want.

## Tests

The tests need Docker, and use only a database on your own computer.

```bash
npx supabase start
npm test
```

They empty the local customer list each time. `npx supabase db reset` puts the sample data back.

## How it is organised

| Where | What |
| --- | --- |
| `supabase/migrations` | Tables, access rules, coupons, the campaign engine and the timer |
| `supabase/seed.sql` | Sample menu and starter offers |
| `app/(site)`, `app/offer` | Public pages and the QR offer |
| `app/admin` | Admin panel. `actions.ts` holds every change it can make |
| `app/api` | Timer, WhatsApp and Resend webhooks, unsubscribe |
| `lib/messages.ts` | Sending, retries and moving from WhatsApp to email |
| `lib/validate.ts` | Checks on everything people type, and the consent wording |

After changing the database, run `npx supabase gen types typescript --local > lib/database.types.ts`. New SQL functions are open to everyone in Supabase by default: revoke them as at the end of `20261223000002_functions.sql`.

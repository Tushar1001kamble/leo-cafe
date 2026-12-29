# Leo Cafe

A cafe website with a QR code offer, a coupon system and automatic WhatsApp and email messages. This is a concept project for a portfolio. Leo Cafe is not a real cafe.

**[See it live](https://leo-cafe-nu.vercel.app)** · [How it works](https://leo-cafe-nu.vercel.app/how-it-works) · Press **Try the admin** at the top of the site to look around the owner's side without an account.

![Home page with a turning pizza and a steaming cup](docs/home.png)

| Claim the offer | Get a coupon |
|---|---|
| <img src="docs/offer.png" width="280" alt="Offer form on a phone"> | <img src="docs/coupon.png" width="280" alt="Coupon on a phone"> |

![Admin dashboard with made-up customers](docs/admin.png)

## How it fits together

```mermaid
flowchart LR
  A[Customer scans QR code] --> B[Offer form]
  B --> C[(Postgres: customer, consent, coupon)]
  C --> D[Coupon on screen]
  D --> E[Staff redeem it once]
  F[Timer, every minute] --> G{Offer due and customer agreed?}
  C --> G
  G -->|yes| H[WhatsApp]
  H -->|fails| I[Email]
  H -->|replies STOP| C
```

- **Public pages:** `/`, `/menu`, `/about`, `/contact`, `/privacy`, and `/offer` behind the QR code. Customers never need an account.
- **Admin:** `/admin` for the owner, coupon-only access for staff, and a look-only demo for visitors.
- **Rules live in the database:** one welcome offer per number, a coupon works once, and offers go only to people who agreed.
- **Demo privacy:** the database lets demo visitors read made-up customers only. Real sign-ups stay visible to the owner alone.

Food photos are free ones from Pexels, listed in [docs/PHOTOS.md](docs/PHOTOS.md). Built with Next.js, Supabase, WhatsApp Cloud API and Resend. How to run the cafe day to day is in [OWNER-GUIDE.md](OWNER-GUIDE.md).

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

   Without a terminal, make a one-time link instead. Run this in the SQL Editor and open `https://your-address/admin/setup?code=` followed by the result:

   ```sql
   with c as (select encode(extensions.gen_random_bytes(24), 'hex') as code),
   saved as (insert into private.setup_code (hash, expires_at)
     select encode(sha256(convert_to(code, 'UTF8')), 'hex'), now() + interval '7 days' from c
     on conflict (id) do update set hash = excluded.hash, expires_at = excluded.expires_at)
   select code from c;
   ```

   It works only while there is no owner.

To try it on your computer, run `npm run dev` and open http://localhost:3000.

### 2. Vercel (website)

1. Put this folder in a private GitHub repository. `.env.local` is left out automatically.
2. In Vercel, choose **Add New > Project** and pick the repository.
3. Before deploying, add every key from `.env.local` under **Environment Variables**. Set `SITE_URL` to your real address, for example `https://leocafe.in`. You can change it later in the admin panel under **Settings > Website address**.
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

1. At developers.facebook.com, create an app for WhatsApp. Its **API Setup** page gives you a free test number that can message up to five phones you add there. That is enough to show the system working. To message any customer, add your own number and a payment method: Meta charges for each marketing message.
2. In Meta Business Settings, create a **System user**, give it the app and the WhatsApp account, and make a permanent token with `whatsapp_business_messaging` and `whatsapp_business_management`.
3. In the admin panel, open **Connections**, paste the IDs, App Secret and token, and save.
4. Press **Set up and check**. It sends the two templates (`leo_welcome` and `leo_offer`) to Meta and connects STOP replies and delivery reports. Press it again later to see whether Meta has approved them.
5. In Meta, under **App settings > Basic**, set the privacy policy to `https://your-address/privacy` and publish the app. Until then, STOP replies do not reach the site.

If a step fails, it shows Meta's reason. You can also do it by hand in Meta: the template texts are in `lib/connections.ts`, and the webhook is `https://your-address/api/webhooks/whatsapp`, subscribed to **messages**.

### 6. Email (optional)

**With Gmail**, no domain needed. Create a Gmail account for the cafe, turn on 2-Step Verification and make an app password at myaccount.google.com/apppasswords. Enter both in **Connections**. Gmail limits how many emails go out per day and sends no delivery reports, so it suits a small list.

**With Resend**, for larger lists. It only sends to customers from a domain you own.

1. At resend.com, add your domain and the DNS records it shows you.
2. In **Connections**, add the sender, the API key and the signing secret of the webhook shown there. Resend is then used instead of Gmail.

Keys saved in the admin panel are encrypted in Supabase Vault and are never shown again. They are used before the environment variables in `.env.example`, which still work.

### 7. Go live

1. In **Connections**, use **Send yourself a test** for WhatsApp and for email.
2. In **Settings**, untick **Test mode**. With the portfolio demo on, anyone who signed up before this is never messaged, because the form told them nothing is sent. To test with your own number, delete your earlier sign-up first.
3. Sign up with your own number and check that the message arrives. Reply STOP and check that **Customers** shows "No offers".
4. Switch on the campaigns you want.

## Portfolio demo

**Settings > Portfolio demo** switches the demo notice, the "How it works" page, look-only admin access and 40 made-up customers on or off. The made-up customers are rebuilt every night so the dates stay recent. Turn it off for a real cafe.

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

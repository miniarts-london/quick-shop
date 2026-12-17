# TODO 6 setup: order confirmation emails

Everything here happens in the Supabase dashboard. No CLI or install needed.
Do steps 1 to 3 first, then write the code (TODOs 6a to 6f in
`supabase/functions/order-email/index.ts`), then do steps 4 and 5.

## 1. Get a Resend API key

Resend > API Keys > Create API key (permission: "Sending access" is enough).
Copy it (starts with `re_`). Treat it like a password: never put it in the app,
`.env.local`, or git. The app is shipped to phones, so anything in it can be read.

## 2. Add Edge Function secrets

Supabase > Edge Functions > Secrets > add:

| Name | Value |
| --- | --- |
| `RESEND_API_KEY` | the `re_...` key |
| `SHOP_EMAIL` | the email the shop's copy goes to. For now, your Resend sign-up email (see "Test-mode limit" below) |

## 3. Create the function

Supabase > Edge Functions > Deploy a new function > Via Editor.
Name it `order-email` (the webhook finds it by name).

## 4. Deploy your code

When your `index.ts` is written, paste it into the editor and press Deploy.
Then open the function's settings and turn **off** "Verify JWT" (the
"Enforce JWT verification" toggle). The webhook sends your secret key instead of
a user's sign-in token, and `withSupabase({ auth: 'secret' })` in the code does
the checking.

Every time you change `index.ts`, paste and Deploy again.

## 5. Create the Database Webhook

Supabase > Integrations > Database Webhooks (older dashboards: Database > Webhooks) > Create a new hook:

- Name: `order_email`
- Table: `orders`
- Events: **Insert** only
- Type of webhook: **Supabase Edge Functions**, function `order-email`, method POST
- HTTP Headers: press **Add secret key** (adds an `apikey` header with your
  project's secret key; if the button isn't there, add header `apikey` with your
  `sb_secret_...` key from Project Settings > API Keys)

Press **Create webhook**.

## 6. Test

Place an order from the app on your phone. Then check:

- Edge Functions > `order-email` > Logs (your console.logs and errors)
- Resend > Emails (every send attempt, with the reason if it failed)
- Your inbox

## Test-mode limit (important)

You send from `onboarding@resend.dev` and have no verified domain yet. In that
mode Resend only delivers to **your own Resend sign-up email**. Any other "to"
address gets a 403 error from Resend.

Today that's fine: your sign-in codes also go through Resend, so the only account
you can sign in with is that same email. Both the customer email and the shop
email end up in your inbox.

To email real customers later: buy or use a domain, add it in Resend > Domains,
add the DNS records it shows, then change `from` to something like
`orders@yourdomain.com`. No other code changes.

# Quick shop (React Native, Expo)

A small shop app built with Expo, Supabase, Resend and Stripe (test mode), with a web version on Vercel. This guide covers every setting done outside the code, and the coding exercises are listed at the end.

## Setup guide: everything outside the code

This is every setting done outside the code so far, in order, so you can rebuild
the app from scratch (new Supabase project, new laptop, or just to practise).
Dashboard menu names move around now and then. If a button isn't exactly where
this says, look for the same words nearby.

**Never paste real keys into this file, the app code, or git.** Only the
publishable key goes in `.env.local`, and that file is ignored by git.

Overview of the order:

1. Install the app and run it in Expo Go
2. Create the Supabase project and connect the app (`.env.local`)
3. Create the `orders` table (`supabase/orders.sql`)
4. Sign-in rules (`supabase/auth.sql`)
5. Email code sign-in: Resend SMTP + email templates
6. Order confirmation emails: Edge Function + Database Webhook
7. Card payments with Stripe (test mode)
8. Publish the web version on Vercel (free)
9. Products in a Supabase table (TODO 10)
10. Product photos in Supabase Storage (TODO 11)
11. Admin page to add, edit and delete products (TODO 12)

---

## 1. Install the app and run it on your iPhone

On the Mac, in Terminal:

    cd ~/Projects/quick_shop_starter
    npm install

The Supabase packages were added with `npx expo install`, which picks versions
that match your Expo version. On a fresh copy `npm install` already brings them
in (they're in `package.json`), but if you start from the original starter,
run:

    npx expo install @supabase/supabase-js react-native-url-polyfill @react-native-async-storage/async-storage

Then start the app:

    npx expo start

On the iPhone: install **Expo Go** from the App Store, then scan the QR code in
Terminal with the iPhone Camera app. The phone and the Mac must be on the same
Wi-Fi. Press `r` in Terminal to reload the app after a change.

If you change `.env.local`, stop Expo (Ctrl+C) and run `npx expo start` again,
because env values are only read when Expo starts.

---

## 2. Create the Supabase project and connect the app

1. Go to supabase.com and sign in. Press **New project**.
2. Pick your organization, give it a name (e.g. `quick-shop`), choose a
   database password (save it in your password manager) and a region close to
   you (e.g. London / West EU). Press **Create new project** and wait a minute.
3. Open **Project Settings > API Keys** (also shown on the project home page
   under "Connect"). You need two values:
   - **Project URL**, like `https://abcdefgh.supabase.co`
   - **Publishable key**, starting with `sb_publishable_`

   Don't use the **secret key** (`sb_secret_...`) in the app. Anything in the
   app can be read by anyone who has it on their phone.
4. In the project folder, copy the example file:

       cp .env.example .env.local

5. Open `.env.local` and fill in your two values:

       EXPO_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
       EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...

`src/shared/supabase.ts` reads these. If they're missing, the app shows
"Missing Supabase settings".

---

## 3. Create the orders table

1. Supabase > **SQL Editor** > **New query**.
2. Paste all of `supabase/orders.sql` and press **Run**.
3. Check: **Table Editor** now shows an `orders` table.

This creates the table and turns on Row Level Security (RLS). RLS means
nothing can read or write rows unless a policy allows it.

---

## 4. Sign-in rules for orders

1. SQL Editor > New query.
2. Paste all of `supabase/auth.sql` and press **Run**.

What it does:

- Adds a `user_id` column with **default `auth.uid()`**, so Supabase fills in
  the signed-in user's id itself. The app does not send `user_id`.
- Removes the old "anyone can place an order" rule.
- Lets signed-in users insert an order only if `user_id = auth.uid()` and the
  email is their own verified email.
- Lets signed-in users read only their own orders.
- Grants the table permissions (fixes "permission denied for table orders").

Note: the first time round, `auth.sql` didn't have the `default auth.uid()`
part and the app sent `user_id` itself, which caused RLS errors. The fix is
already in `auth.sql` now, so running it once on a new project is enough.

If your project still has the old version, this fixes it:

    alter table public.orders alter column user_id set default auth.uid();
    drop policy if exists "Users insert own orders" on public.orders;
    create policy "Users insert own orders"
      on public.orders for insert to authenticated
      with check (user_id = auth.uid() and customer_email = (auth.jwt() ->> 'email'));

---

## 5. Email code sign-in (OTP) with Resend

The app signs in with a 6-digit code sent by email (not a magic link, so no
deep links are needed). Supabase needs custom SMTP before it lets you edit the
email templates, so emails go through Resend.

### 5a. Resend account and API key

1. Sign up at resend.com. **Remember which email you sign up with**: see the
   limit below.
2. Resend > **API Keys** > **Create API key**. Name it e.g. `supabase-smtp`,
   permission **Sending access**. Copy the key (starts with `re_`) straight into
   the next step. It's only shown once.

### 5b. Custom SMTP in Supabase

Supabase > **Authentication** > **Emails** > **SMTP Settings** (sometimes under
Project Settings > Authentication). Turn on **Enable custom SMTP** and fill in:

| Field | Value |
| --- | --- |
| Sender email | `onboarding@resend.dev` |
| Sender name | `Quick Shop` |
| Host | `smtp.resend.com` |
| Port | `465` |
| Username | `resend` |
| Password | your Resend `re_...` API key |

Press **Save**.

**Limit:** with no verified domain, Resend only delivers to the email you signed
up to Resend with. So that's the only email you can sign in to the app with for
now. To send to anyone, add your own domain later (see the end of this guide).

### 5c. Make sure Email sign-in is on

Supabase > **Authentication** > **Sign In / Providers** > **Email**: enabled.

### 5d. Put the code in the email templates

Supabase > **Authentication** > **Emails** > **Templates**. By default the
emails contain a link. The app needs the code, which is `{{ .Token }}`.

Edit both **Magic Link** and **Confirm signup** (a new email gets "Confirm
signup", an existing one gets "Magic Link"). For example:

    <h2>Your Quick Shop code</h2>
    <p>Enter this code in the app: <strong>{{ .Token }}</strong></p>

Press **Save** on each.

### 5e. Test

In the app, enter your Resend sign-up email, wait for the email, type the code.
If no email comes: Resend > **Emails** shows each attempt and why it failed, and
Supabase > **Logs** > Auth shows sign-in errors.

---

## 6. Order confirmation emails (TODO 6)

How it fits together: the app inserts an order > a Database Webhook calls the
`order-email` Edge Function > the function calls Resend > emails arrive.
All of this is done in the Supabase dashboard. No CLI needed.

### 6a. Edge Function secrets

Supabase > **Edge Functions** > **Secrets** > add:

| Name | Value |
| --- | --- |
| `RESEND_API_KEY` | a Resend `re_...` API key (you can make a second key just for this) |
| `SHOP_EMAIL` | where the shop's copy goes. For now, your Resend sign-up email |

These stay on Supabase's servers. Never put them in the app or `.env.local`.

### 6b. Create and deploy the function

1. Supabase > **Edge Functions** > **Deploy a new function** > **Via Editor**.
2. Name it exactly `order-email` (the webhook finds it by name).
3. Paste in `supabase/functions/order-email/index.ts` and press **Deploy**.
4. Open the function's **Details / Settings** and turn **off** **Verify JWT**
   ("Enforce JWT verification"), then save. The webhook sends your secret key
   instead of a user's token, and `withSupabase({ auth: 'secret' })` in the code
   does that check.

Every time you change `index.ts`, paste it in and press Deploy again.

### 6c. Database Webhook

Supabase > **Integrations** > **Database Webhooks** (if asked, enable it
first) > **Create a new hook**:

- Name: `order_email`
- Table: `orders`
- Events: tick **Insert** only
- Type of webhook: **Supabase Edge Functions**
- Edge Function: `order-email`, Method: **POST**
- HTTP Headers: press **Add secret key**. This adds an `apikey` header whose
  value is your project's secret key. (If there's no such button, add a header
  yourself: name `apikey`, value your `sb_secret_...` key from Project Settings
  > API Keys.)

Press **Create webhook**.

### 6d. Test

Place an order from the app, then check:

- Edge Functions > `order-email` > **Logs** (your `console.log`s and errors)
- Integrations > Database Webhooks > the hook's recent calls / status codes
- Resend > **Emails**
- Your inbox

More detail: `supabase/order-emails-setup.md`.

---

## 7. Card payments with Stripe, test mode (TODO 8)

How it fits together: the app sends the cart to the `payment-sheet` Edge
Function > the function works out the total from its own price list and asks
Stripe for a PaymentIntent > the app shows Stripe's PaymentSheet > after the
payment succeeds the app inserts the order (and section 6 sends the emails).

Test mode means no real money moves, ever. Only test cards work.

### 7a. Stripe account and test keys

1. Sign up at stripe.com. You don't need to activate payments or give bank
   details for test mode.
2. Make sure you're in **test mode / a sandbox** (toggle or banner at the top of
   the dashboard). Test keys contain `_test_`.
3. **Developers > API keys** (or search "API keys"). Two keys:
   - **Publishable key** `pk_test_...`: goes in the app (`.env.local`). Public.
   - **Secret key** `sk_test_...`: goes ONLY in Supabase secrets (7c). It can
     create charges and refunds, so never put it in the app, `.env.local`, git,
     or a chat.

### 7b. App side

On the Mac, in the project folder:

    npx expo install @stripe/stripe-react-native

Stripe's React Native library is included in Expo Go, so no custom build is
needed. (Apple Pay and Google Pay don't work in Expo Go. Cards do.)

Add to `.env.local` (see `.env.example`):

    EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...

Then restart Expo (Ctrl+C, `npx expo start`), because env values are only read
at start.

### 7c. Edge Function secret

Supabase > **Edge Functions** > **Secrets** > add:

| Name | Value |
| --- | --- |
| `STRIPE_SECRET_KEY` | your `sk_test_...` key |

### 7d. Database change

SQL Editor > New query > paste all of `supabase/stripe.sql` > **Run**.
It adds a `payment_intent_id` column (unique, so one payment can't pay for two
orders) and makes the app only able to insert orders as `pending`.

### 7e. Create and deploy the function

1. Supabase > **Edge Functions** > **Deploy a new function** > **Via Editor**.
2. Name it exactly `payment-sheet` (the app calls it by name).
3. Paste in `supabase/functions/payment-sheet/index.ts` and press **Deploy**.
4. Leave **Verify JWT ON** this time. Unlike `order-email`, this one is called
   by signed-in users from the app, and `supabase.functions.invoke` sends their
   token.

Redeploy (paste + Deploy) after every change to `index.ts`.

### 7f. Test

Place an order and pay with Stripe's test card:

| Field | Value |
| --- | --- |
| Card number | `4242 4242 4242 4242` |
| Expiry | any future date, e.g. `12/34` |
| CVC | any 3 digits |
| Postcode | any, e.g. `SW1A 1AA` |

Other handy test cards: `4000 0000 0000 0002` (declined),
`4000 0025 0000 3155` (asks for 3D Secure; tap Complete in the test page).

Then check:

- Stripe dashboard > **Payments**: the payment, with your metadata
- Supabase > Edge Functions > `payment-sheet` > **Logs** for errors
- Table Editor > `orders`: new row with `payment_intent_id`
- Your inbox (order emails from section 6)

---

## 8. Publish the web version on Vercel (free)

The same code also runs in a browser. You build it into plain web files with
`npx expo export -p web` (they land in `dist/`), and Vercel hosts them for free
at a link like `quick-shop.vercel.app`. Good for your portfolio: recruiters
just click the link.

What's different on the web:

- **No card payments.** Stripe's React Native library only works on phones.
  The app imports Stripe through `src/shared/payments.ts`, and on the web Expo uses
  `src/shared/payments.web.ts` instead, which shows "Card payments work in the mobile
  app". (Files ending in `.web.ts` are picked automatically for the web build.)
- **Alert.alert does nothing in a browser.** `src/shared/alert.ts` / `src/shared/alert.web.ts`
  give you `showAlert`, which works on both. Swapping it in is TODO 9 in
  `src/screens/CartScreen.tsx`.
- **Sign-in codes only reach your own inbox** until you verify a domain in
  Resend (see "Later: email real customers"). So a recruiter can browse and
  fill a cart, but can't sign in and order. Say that in your portfolio blurb,
  or show it in a demo video.

### 8a. Add the web packages and try it locally

On the Mac, in the project folder:

    npx expo install react-dom react-native-web @expo/metro-runtime

Then `npx expo start` and press `w`. The shop opens in your browser.

To test the real build that Vercel will make:

    npm run build:web
    npx serve dist

and open the address it prints (usually http://localhost:3000). Ctrl+C to stop.

### 8b. Put the code on GitHub

Vercel builds straight from a GitHub repository, and every push redeploys.

1. First make sure no secrets go up. In Terminal:

       git status

   `.env.local` must **not** be in the list (it's in `.gitignore`). Then:

       git add -A
       git grep -n -e sk_test -e sk_live -e sb_secret

   That second command must print nothing. If it prints a line, remove the key
   from that file before going on.
2. Commit:

       git commit -m "Shop app with Supabase, emails, Stripe and web build"

3. On github.com: **+** (top right) > **New repository**. Name it e.g.
   `quick-shop`. Public is fine for a portfolio (there are no secrets in the
   code). Don't tick "Add a README". Press **Create repository**.
4. GitHub then shows commands under "...push an existing repository". Copy and
   run them in Terminal. They look like:

       git remote add origin https://github.com/YOUR-NAME/quick-shop.git
       git branch -M main
       git push -u origin main

### 8c. Create the Vercel project

1. Go to vercel.com > **Sign Up** > **Continue with GitHub** (Hobby plan, free).
2. **Add New... > Project**. Find `quick-shop` and press **Import**. If it's
   not listed, press **Adjust GitHub App Permissions** and allow that repo.
3. **Framework Preset:** leave it as **Other**. Build command (`npx expo export -p web`)
   and output folder (`dist`) come from `vercel.json`, so don't change them.
4. Open **Environment Variables** and add, with the same values as your
   `.env.local`:

   | Key | Value |
   | --- | --- |
   | `EXPO_PUBLIC_SUPABASE_URL` | `https://...supabase.co` |
   | `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` |
   | `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_test_...` (optional, the web version doesn't use it) |

   **Only these public keys.** Never add `sk_test_...`, `sb_secret_...` or your
   Resend key here. Anything starting with `EXPO_PUBLIC_` ends up inside the
   web page, where anyone can read it.
5. Press **Deploy** and wait a minute or two. You get a link like
   `https://quick-shop-xxxx.vercel.app`. Open it on your laptop and iPhone.

From now on, every `git push` builds and publishes a new version by itself.
If you change an environment variable in Vercel, go to **Deployments**, open
the "..." menu on the latest one, and press **Redeploy**, because the values
are baked in when the site is built.

Want a nicer address? Project > **Settings > Domains**: you can change the
`.vercel.app` name for free, or add your own domain.

### 8d. If something goes wrong

- **Blank white page:** open the browser's developer console (Safari: Develop >
  Show JavaScript Console; Chrome: right-click > Inspect > Console). "Missing
  Supabase settings" means the environment variables in 8c are missing or
  misspelled. Fix them and Redeploy.
- **Build fails on Vercel:** Project > **Deployments** > the failed one >
  **Build Logs**. Run `npm run build:web` on the Mac, as it usually fails the
  same way there, with a clearer error.
- **"Importing native-only module ... stripe"**: something imports
  `@stripe/stripe-react-native` directly. Import from `./payments` (or
  `./src/payments`) instead.

---

## 9. Products in a Supabase table (TODO 10)

The products move out of `src/shared/data.ts` into a `products` table, so you can
change prices or add products in the dashboard without updating the app.
Everyone can read the table; nobody can change it from the app.

### 9a. Create the table

1. Supabase > **SQL Editor** > **New query**.
2. Paste all of `supabase/products.sql` and press **Run**.
3. Check: **Table Editor** > `products` shows the 8 products with ids 1 to 8.
   Keep those ids: existing orders refer to products by id.

### 9b. App code

Write TODOs 10a to 10e (start in `src/shared/ProductsContext.tsx`). No new packages
are needed. Run `npx tsc --noEmit` when you're done.

### 9c. Update both Edge Functions

Write TODO 10f in `supabase/functions/payment-sheet/index.ts` and TODO 10g in
`supabase/functions/order-email/index.ts`, then redeploy each one: Edge
Functions > the function > **Code** > paste > **Deploy**. Keep the same
Verify JWT settings as before (on for `payment-sheet`, off for `order-email`).
No new secrets are needed.

### 9d. Test

- The shop list loads (with a spinner first). Turn on flight mode and reload to
  see your error message and Try again button.
- Table Editor > `products` > change a price > reload the app (press **r** in
  the Expo terminal): the new price shows in the list, the cart and the
  Stripe payment sheet.
- Place a test order: the email names the products, and Stripe charges the
  table's price.
- To add a product: Table Editor > **Insert row**. Leave `id` empty and pick
  a category of Drinks, Snacks or Gear (the table rejects anything else).

---

## 10. Product photos (TODO 11)

Photos live in Supabase **Storage** (file hosting), in a bucket called
`product-images`. The `products` table just says which file belongs to which
product. This section shows the photos in the app; section 11 adds an admin
page for uploading them. Until then you can upload in the dashboard (10c).
Do section 9 first.

### 10a. Create the bucket and the photo column

SQL Editor > New query > paste all of `supabase/product-images.sql` > **Run**.

Check: **Storage** now shows a `product-images` bucket marked Public, and
Table Editor > `products` has an empty `image_path` column.

### 10b. Get the photos ready

- Square photos look best (the app shows them as squares).
- Make them small: about 800 x 800 pixels, JPEG or WebP, under 2 MB each
  (the bucket refuses bigger files). On a Mac: open in **Preview** > Tools >
  **Adjust Size**, then File > Export as JPEG.
- Use simple file names with no spaces, e.g. `ceramic-mug.jpg`.

### 10c. Upload them

1. Supabase > **Storage** > `product-images` > **Upload files**, pick the photos.
2. Table Editor > `products`: in each row, type the file name into
   `image_path`, exactly as uploaded (e.g. `ceramic-mug.jpg`).
3. Check one: Storage > click the file > **Get URL** and open it in a browser.

Products with an empty `image_path` keep showing their emoji, so you can add
photos one at a time.

### 10d. App code and test

Write TODOs 11a to 11c (start in `src/shared/ProductsContext.tsx`), then reload the
app (press **r** in the Expo terminal). No new packages are needed.

If a photo doesn't show: check the file name in `image_path` matches exactly
(capital letters count), and that the image has a width and height in its style.

To change a photo later, upload the new file and update `image_path`. Uploading
a new file with the SAME name may keep showing the old photo for a while,
because phones and browsers cache images, so a new name is simpler.

---

## 11. Admin page: add, edit and delete products (TODO 12)

A screen in the app that lists your products, each with **Edit** and
**Delete**, and a form (name, price, category, description, photo) for adding
a new product or editing one. Saving uploads any new photo to Storage and
updates the table, and the shop shows it straight away, on the phone too. Use it in the browser (`npx expo start`, press **w**, or your Vercel
site). Do sections 9 and 10 first.

### 11a. Admin rules

1. Open `supabase/admin.sql` and change `you@example.com` to the email you
   sign in to the app with.
2. SQL Editor > New query > paste it > **Run**.
3. Check: Table Editor shows an `admins` table with your email.

This makes an admin list and lets only those emails add, edit or delete
products and photos. Everyone else can still only read.

### 11b. Install the photo picker

On your Mac, in the project folder:

```bash
npx expo install expo-image-picker
```

### 11c. App code and test

Write TODOs 12a to 12h (start in `src/screens/AdminScreen.tsx`).

1. `npx expo start`, press **w**, click **Admin**, sign in with your email code.
2. Add a product with a photo and press **Add product**.
3. Check: Storage > `product-images` has the photo, Table Editor > `products`
   has the row, and the shop list shows it (on the phone too, after pressing
   **r**).
4. **Edit** a product: change its price and photo, press **Save changes**.
   The shop shows the new price and photo, and the old photo file is gone
   from Storage.
5. **Delete** a test product: it disappears from the list, the shop and
   Storage.
6. Sign in with a different email: the admin page should refuse you.

If saving says **row-level security**: the email you signed in with isn't in
the `admins` table (check for capital letters and spaces).
If it says the file is **too large**: the bucket takes up to 2 MB. Shrink the
photo first (see 10b).

---

## Later: email real customers

1. Get a domain you own.
2. Resend > **Domains** > **Add domain**, then add the DNS records it shows at
   your domain provider and wait until it says Verified.
3. Change the sender to something like `orders@yourdomain.com` in Supabase
   SMTP Settings (5b) and in the `from` of `order-email`, then redeploy.

## Quick checklist

- [ ] `npm install`, Expo Go on iPhone, `npx expo start`
- [ ] Supabase project created, `.env.local` filled in (URL + publishable key)
- [ ] `orders.sql` run
- [ ] `auth.sql` run
- [ ] Resend API key, Supabase custom SMTP saved
- [ ] Email provider on, `{{ .Token }}` in Magic Link + Confirm signup templates
- [ ] Edge Function secrets `RESEND_API_KEY`, `SHOP_EMAIL`
- [ ] `order-email` deployed, Verify JWT off
- [ ] Database Webhook on `orders` Insert > `order-email` with secret key header
- [ ] Stripe account in test mode; `pk_test_` in `.env.local`, `npx expo install @stripe/stripe-react-native`
- [ ] Edge Function secret `STRIPE_SECRET_KEY` (`sk_test_...`)
- [ ] `stripe.sql` run
- [ ] `payment-sheet` deployed, Verify JWT on
- [ ] `npx expo install react-dom react-native-web @expo/metro-runtime`, `npm run build:web` works
- [ ] Code on GitHub (no `.env.local`, no secret keys), Vercel project with the `EXPO_PUBLIC_` variables
- [ ] `products.sql` run; `payment-sheet` and `order-email` redeployed after TODO 10f/10g
- [ ] `product-images.sql` run; photos uploaded to `product-images`; `image_path` filled in
- [ ] `admin.sql` run with your email; `npx expo install expo-image-picker`

---

## Exercises (search the code for TODO)

### Starter tasks

1. `src/mobile/ProductListScreen.tsx`: add category filter buttons (All, Drinks, Snacks, Gear). Use `useState`, then filter `products`.
2. `src/screens/CartScreen.tsx`: work out the cart total and show it. Use `reduce`.
3. `src/shared/CartContext.tsx`: write `removeFromCart` (lower the quantity by one, remove the line at 0).

### Next tasks

4. `src/screens/CartScreen.tsx`: save the order to Supabase (`supabase/orders.sql`).
5. Email sign-in before ordering: run `supabase/auth.sql`, then TODO 5a (`src/shared/supabase.ts`), 5b (`src/screens/SignInScreen.tsx`), 5c (`src/screens/CartScreen.tsx`).
6. Order confirmation emails to the shop and the customer: follow section 6 above (more detail in `supabase/order-emails-setup.md`), then TODOs 6a to 6f in `supabase/functions/order-email/index.ts`.
7. `src/screens/CartScreen.tsx`: confirm before placing the order.
8. Card payments with Stripe: TODOs 8a to 8g (section 7 above).
9. Web version: TODO 9 in `src/screens/CartScreen.tsx` (alerts that work in a browser), then publish it on Vercel (section 8 above).
10. Products in a Supabase table: TODOs 10a to 10g (section 9 above).
11. Product photos: TODOs 11a to 11c (section 10 above).
12. Admin page to add, edit and delete products with photos: TODOs 12a to 12h (section 11 above).

### Then, if you want more

- Search box on the list screen.
- Keep the cart when the app closes (AsyncStorage).
- Swap the simple screen switch in `App.tsx` for React Navigation or Expo Router.

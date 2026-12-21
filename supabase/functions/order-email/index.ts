
//　THIS FILE IS AN EDGE FUNCTION, NOT PART OF THE APP. It runs on Supabase's servers (Deno), not in the Expo app. See README.md for how to deploy it.
// Called by: Database Webhook on `orders` INSERT (not by the app).
// Deployed name in Supabase: `order-email`. If you rename it, update the webhook.

// TODO 6: send order confirmation emails (one to the shop, one to the customer).
//
// How it fits together:
//   app inserts a row into `orders`
//     -> Supabase Database Webhook (on INSERT) POSTs the new row here
//       -> this Edge Function calls the Resend API
//         -> Resend delivers the emails
//
// This file runs on Supabase's servers (Deno), NOT in the Expo app. That is why
// the Resend API key can live here: it's read from Edge Function secrets, never
// from app code or .env.local. Setup steps: supabase/order-emails-setup.md
//
// The wrapper below is done for you. withSupabase({ auth: 'secret' }) rejects any
// request that doesn't carry your project's secret key, so only your webhook
// (not random people on the internet) can make this function send email.

import { withSupabase } from 'npm:@supabase/server@1'


// Product names live in the app (src/shared/data.ts), which this function can't import.
// A small id -> name map is enough for the emails. Copy the names over.
//
// TODO 10g: read the names from the `products` table instead of this map.
//   1. Rename `_ctx` to `ctx` in the fetch line below (the _ meant "unused").
//   2. After `const order = body.record;`:
//        const ids = order.items.map((item: { productId: number }) => item.productId)
//        const { data: rows, error } = await ctx.supabaseAdmin
//          .from('products')
//          .select('id, name, price_in_pence')
//          .in('id', ids)
//      This function is called by the webhook (no user), so use supabaseAdmin,
//      the server-side client that comes with auth: 'secret'.
//      If error: console.error it, but carry on. The "Product 3" fallback
//      you already wrote means the emails still go out.
//   3. Build the same id -> name lookup from the rows (Object.fromEntries, like
//      TODO 10f) and delete the hardcoded map below.
//   Bonus: show each line's price too, e.g. "Green tea x 2: £9.00".
//   (Strictly the price paid could differ if you change a price later. Good
//   enough for now; a real shop would save prices into the order itself.)
//   Redeploy after: paste into the dashboard editor > Deploy.
const productNames: Record<number, string> = {
  1: 'Flat white beans',
  2: 'Green tea',
  3: 'Oat biscuits',
  4: 'Dark chocolate',
  5: 'Ceramic mug',
  6: 'Pour-over set',
  7: 'Sparkling water',
  8: 'Salted almonds',
}

export default {
  fetch: withSupabase({ auth: 'secret' }, async (req, _ctx) => {

    const body = await req.json();

    if(body.type !== 'INSERT') {
      return Response.json({ ok: false, message: 'Not an INSERT' }, { status: 400 })
    }
    
    const order = body.record;
    const itemsText = order.items.map((item: { productId: number, quantity: number }) => {
      const productName = productNames[item.productId] || `Product ${item.productId}`;
      return `${productName} x ${item.quantity}`;
    }).join('<br>');

    const totalPrice = `£${(order.total_in_pence / 100).toFixed(2)}`;

    const apiKey = Deno.env.get('RESEND_API_KEY');
    const shopEmail = Deno.env.get('SHOP_EMAIL');

    if (!apiKey || !shopEmail) {
      console.error('Missing secrets: RESEND_API_KEY or SHOP_EMAIL');
      return Response.json({ ok: false, message: 'Missing secrets' }, { status: 500 });
    }

    async function sendEmail(to: string, subject: string, html: string) {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: 'Quick Shop <onboarding@resend.dev>', to: [to], subject, html }),
      })
      if (!res.ok) {
        console.error(await res.text());
      }
      return res.ok
    }

    const customerOk = await sendEmail(order.customer_email, `Thanks for your order #${order.id}`, `Thanks for your order #${order.id}!<br>${itemsText}<br>Total: ${totalPrice}`);
    const shopOk = await sendEmail(shopEmail, `New order #${order.id} from ${order.customer_email}`, `New order #${order.id} from ${order.customer_email}:<br>${itemsText}<br>Total: ${totalPrice}`);
    if (customerOk && shopOk) { 
      return Response.json({ ok: true })
    } else {
      return Response.json({ ok: false, message: 'Failed to send one or both emails' }, { status: 500 })
    }

  }),
}

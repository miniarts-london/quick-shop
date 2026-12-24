// TODO 8 (server half): create a Stripe PaymentIntent for the signed-in user's cart.
//
// How a payment works:
//   app sends the cart lines here (supabase.functions.invoke('payment-sheet'))
//     -> this function works out the total FROM ITS OWN PRICE LIST
//       -> asks Stripe for a PaymentIntent for that amount
//         -> returns its client secret to the app
//   app shows Stripe's PaymentSheet with that secret, the user pays (test card 4242...)
//     -> only then the app inserts the order (which triggers the order emails)
//
// Why here and not in the app: the Stripe SECRET key can create charges and refunds,
// so it must never be in the app. It's read from Edge Function secrets.
// And why recompute the total: anyone could edit the app (or call this function
// themselves) and send "total: 1p". Never trust a price that comes from the phone.
//
// Done for you: the wrapper and the Stripe client.
// withSupabase({ auth: 'user' }) only lets in requests carrying a signed-in user's
// token. supabase.functions.invoke() in the app sends that token for you.
// Setup steps: README.md section 7.

import { withSupabase } from 'npm:@supabase/server@1'
import Stripe from 'npm:stripe@23'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY') ?? '', {
  httpClient: Stripe.createFetchHttpClient(), // Edge Functions use fetch, not Node's http
})

// The server's own price list, in pence. Copy the prices from src/shared/data.ts.
// (Later, when products live in a Supabase table, read them from there instead.)
//
// TODO 10f: read the prices from the `products` table instead of this map.
//   Still the SERVER's prices: the app only sends ids + quantities, never prices.
//   1. Inside the handler, after checking body.items, collect the ids:
//        const ids = body.items.map((line: CartLine) => line.productId)
//   2. Ask the database for just those products:
//        const { data: rows, error } = await ctx.supabase
//          .from('products')
//          .select('id, price_in_pence')
//          .in('id', ids)
//      ctx.supabase is already signed in as the user (withSupabase does that),
//      and products.sql lets signed-in users read products. If error: return
//      Response.json({ error: 'Could not load prices' }, { status: 500 }).
//   3. Turn the rows into the same kind of lookup as before, so your reduce
//      below barely changes:
//        const pricesInPence: Record<number, number> = Object.fromEntries(
//          rows.map((r) => [r.id, r.price_in_pence]))
//   4. Delete the hardcoded map below. An id that isn't in the table now comes
//      back as undefined, and your "Unknown productId" check catches it.
//   Bonus: those `throw new Error(...)` lines turn into a 500 with no message.
//   Returning Response.json({ error: ... }, { status: 400 }) is friendlier
//   (a for...of loop makes an early return easier than inside reduce).
//   Redeploy after: paste into the dashboard editor > Deploy.

type CartLine = { productId: number; quantity: number }

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {

    const body = await req.json();
    if (!Array.isArray(body.items) || body.items.length === 0) {
      return Response.json({ error: 'No items' }, { status: 400 })
    }
    const ids = body.items.map((line: CartLine) => line.productId)
    const { data: rows, error } = await ctx.supabase
      .from('products')
      .select('id, price_in_pence')
      .in('id', ids)
    if (error) {
      console.error('Could not load prices:', error)
      return Response.json({ error: 'Could not load prices' }, { status: 500 })
    }
    const pricesInPence: Record<number, number> = Object.fromEntries(
      rows.map((r: { id: number; price_in_pence: number }) => [r.id, r.price_in_pence]))

    const totalInPence = body.items.reduce((sum: number, line: CartLine) => {
      const price = pricesInPence[line.productId];
      if (price === undefined) {
        throw new Error(`Unknown productId: ${line.productId}`);
      }
      if (!Number.isInteger(line.quantity) || line.quantity < 1) {
        throw new Error(`Invalid quantity for productId ${line.productId}: ${line.quantity}`);
      }
      return sum + price * line.quantity;
    }, 0);
    
    if (totalInPence < 30) {
      return Response.json({ error: 'Total must be at least 30p' }, { status: 400 });
    }

    let paymentIntent;
    try {
      paymentIntent = await stripe.paymentIntents.create({
        amount: totalInPence,
        currency: 'gbp',
        automatic_payment_methods: { enabled: true },
        metadata: {
          user_id: ctx.userClaims?.sub ?? '',
          email: ctx.userClaims?.email ?? '',
        },
      });
    } catch (error) {
      console.error('Error creating PaymentIntent:', error);
      return Response.json({ error: 'Failed to create PaymentIntent' }, { status: 500 });
    }

    return Response.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      totalInPence: totalInPence,
    });
  }),
}

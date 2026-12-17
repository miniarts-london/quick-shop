# Quick shop (React Native, Expo)

A small e-commerce app with fake products. It already works: browse products, open one, add it to the cart.

## Run it

    npm install
    npx expo start

Then press `w` for the web version, or scan the QR code with the Expo Go app on your phone.

Supabase, Resend and other dashboard settings: see `docs/SETUP.md`.

## Your three tasks (search for TODO)

1. `src/ProductListScreen.tsx`: add category filter buttons (All, Drinks, Snacks, Gear). Use `useState`, then filter `products`.
2. `src/CartScreen.tsx`: work out the cart total and show it. Use `reduce`.
3. `src/CartContext.tsx`: write `removeFromCart` (lower the quantity by one, remove the line at 0).

## Next tasks

4. `src/CartScreen.tsx`: save the order to Supabase (`supabase/orders.sql`).
5. Email sign-in before ordering: run `supabase/auth.sql`, then TODO 5a (`src/supabase.ts`), 5b (`src/SignInScreen.tsx`), 5c (`src/CartScreen.tsx`).
6. Order confirmation emails to the shop and the customer: follow `supabase/order-emails-setup.md`, then TODOs 6a to 6f in `supabase/functions/order-email/index.ts`.
7. `src/CartScreen.tsx`: confirm before placing the order.
8. Card payments with Stripe: TODOs 8a to 8g (`docs/SETUP.md` section 7).
9. Web version: TODO 9 in `src/CartScreen.tsx` (alerts that work in a browser), then publish it on Vercel (`docs/SETUP.md` section 8).

## Then, if you want more

- Search box on the list screen.
- Keep the cart when the app closes (AsyncStorage).
- Replace the emoji with real images.
- Swap the simple screen switch in `App.tsx` for React Navigation or Expo Router.

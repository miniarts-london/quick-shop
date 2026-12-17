-- TODO 8 database step. Paste into Supabase: SQL Editor > New query > Run.
-- Links each order to the Stripe payment that paid for it.

-- 1. Which Stripe PaymentIntent (pi_...) paid for this order.
--    unique = one payment can't be reused for a second order.
alter table public.orders
  add column if not exists payment_intent_id text unique;

-- 2. Replace the insert rule: same as before, plus the app may only insert
--    orders with status 'pending'. The app can't be trusted to say "paid":
--    anyone could send that. Marking orders 'paid' is a server job
--    (later: a Stripe webhook that hears "payment_intent.succeeded").
drop policy if exists "Users insert own orders" on public.orders;

create policy "Users insert own orders"
  on public.orders for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and customer_email = (auth.jwt() ->> 'email')
    and status = 'pending'
  );

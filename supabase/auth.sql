-- TODO 5 database step. Paste into Supabase: SQL Editor > New query > Run.
-- Before: anyone (anon) could insert an order with any email.
-- After: only signed-in users can insert, and only with their own email and user id.

-- 1. Remember which user placed each order. auth.uid() is the signed-in user's id.
alter table public.orders
  add column if not exists user_id uuid references auth.users (id) default auth.uid();

-- 2. Remove the old "anyone can insert" rule.
drop policy if exists "Anyone can place an order" on public.orders;

-- 3. Signed-in users can insert only their own orders.
--    auth.jwt() ->> 'email' is the email Supabase verified with the code.
create policy "Users insert own orders"
  on public.orders for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and customer_email = (auth.jwt() ->> 'email')
  );

-- 4. Signed-in users can read their own orders (handy later for a "My orders" screen).
create policy "Users read own orders"
  on public.orders for select
  to authenticated
  using (user_id = auth.uid());

-- 5. Table permissions (RLS above decides which rows). Avoids "permission denied for table orders".
grant insert, select on public.orders to authenticated;
revoke insert on public.orders from anon;

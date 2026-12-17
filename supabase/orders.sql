-- Paste this into Supabase: SQL Editor > New query > Run.
-- It creates the orders table and lets the app (anon key) insert orders, but not read them.

create table public.orders (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  customer_email text not null,     -- where the order confirmation goes
  items jsonb not null,            -- e.g. [{ "productId": 1, "quantity": 2 }]
  total_in_pence integer not null check (total_in_pence >= 0),
  status text not null default 'pending'   -- becomes 'paid' once Stripe is added
);

alter table public.orders enable row level security;

create policy "Anyone can place an order"
  on public.orders for insert
  to anon
  with check (true);

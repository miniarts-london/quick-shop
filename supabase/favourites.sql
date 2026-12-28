-- Favourites: saves each signed-in user's hearts. Paste into Supabase: SQL Editor > New query > Run.
-- One row per heart: which user, which product. Safe to run more than once.
-- Signed-out hearts aren't saved here; the app keeps them until it closes.

-- 1. The table. The pair (user_id, product_id) is the primary key, so a user
--    can't heart the same product twice. user_id fills itself in from the
--    signed-in user, so the app only has to send product_id.
create table if not exists public.favourites (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  product_id bigint not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- 2. Row Level Security: each user can only see, add and remove their own hearts.
--    There's no update policy: a heart is either there or it isn't.
alter table public.favourites enable row level security;

drop policy if exists "Users read own favourites" on public.favourites;
create policy "Users read own favourites"
  on public.favourites for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users add own favourites" on public.favourites;
create policy "Users add own favourites"
  on public.favourites for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users remove own favourites" on public.favourites;
create policy "Users remove own favourites"
  on public.favourites for delete
  to authenticated
  using (user_id = auth.uid());

grant select, insert, delete on public.favourites to authenticated;

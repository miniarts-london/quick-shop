-- TODO 12 database step. Run products.sql and product-images.sql first.
-- Paste into Supabase: SQL Editor > New query > Run.
--
-- Lets YOU (the shop owner) add, edit and delete products and upload photos
-- from the admin page, while customers can still only read.
-- The admin page hides its buttons from customers, but that's just looks:
-- anyone can edit the app's code. These rules are what actually protect the shop.

-- 1. Who is an admin: a list of email addresses.
create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;
-- No policies on purpose: the app can't read or change this list at all.

-- 2. CHANGE THIS to the email you sign in with, then run.
--    (To add someone later: run just this insert with their email.)
insert into public.admins (email) values ('miniartslondon@gmail.com')
on conflict do nothing;

-- 3. A yes/no question the rules below (and the app) can ask:
--    "is the signed-in user on the admin list?"
--    security definer = it runs with the owner's rights, so it can look in
--    `admins` even though the app itself can't.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins
    where email = lower(auth.jwt() ->> 'email')
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 4. Admins can add, edit and delete products. (Everyone can still read them,
--    from products.sql.)
drop policy if exists "Admins insert products" on public.products;
create policy "Admins insert products"
  on public.products for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins update products" on public.products;
create policy "Admins update products"
  on public.products for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins delete products" on public.products;
create policy "Admins delete products"
  on public.products for delete
  to authenticated
  using (public.is_admin());

grant insert, update, delete on public.products to authenticated;

-- 5. Admins can upload, replace and delete photos in the product-images bucket.
--    (Viewing needs no rule: the bucket is public.)
drop policy if exists "Admins upload product images" on storage.objects;
create policy "Admins upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins update product images" on storage.objects;
create policy "Admins update product images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins delete product images" on storage.objects;
create policy "Admins delete product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

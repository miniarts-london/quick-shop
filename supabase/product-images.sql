-- TODO 11 database step. Run supabase/products.sql (TODO 10) first.
-- Paste into Supabase: SQL Editor > New query > Run.
-- Sets up somewhere to keep product photos, and a column saying which photo
-- belongs to which product.

-- 1. A Storage bucket (think: a folder in the cloud) for the photos.
--    public = true means anyone can VIEW a photo if they have its link, which
--    is what a shop wants. It does NOT let anyone upload: there's no upload
--    rule here. supabase/admin.sql (TODO 12) adds one for admins only, for the
--    admin page. Until then you can upload in the dashboard.
--    Limits: 2 MB per file, and only JPEG, PNG or WebP.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- 2. Which photo each product uses. We store the file's PATH inside the bucket
--    (e.g. 'flat-white-beans.jpg'), not the full https:// link. The app turns
--    the path into a link (TODO 11b). That way the table still works if you
--    ever move to a new Supabase project.
--    Empty (null) = no photo yet, and the app shows the emoji instead.
alter table public.products
  add column if not exists image_path text;

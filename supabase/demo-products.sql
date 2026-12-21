-- Demo products with photos, so the shop looks full when you show it off.
-- Run products.sql and product-images.sql first.
-- Paste into Supabase: SQL Editor > New query > Run. Safe to run twice:
-- a product is only added if no product with the same name exists yet.
--
-- Photos: free placeholder product photos from DummyJSON (dummyjson.com), a
-- fake-data service for developers. image_path holds the full https:// link;
-- the app uses a link as it is, and treats anything else as a file in the
-- product-images bucket (src/shared/ProductsContext.tsx).

-- 1. Photos for two of the original products that have a close match.
update public.products set image_path = 'https://cdn.dummyjson.com/product-images/groceries/nescafe-coffee/thumbnail.webp'
  where id = 1 and image_path is null;
update public.products set image_path = 'https://cdn.dummyjson.com/product-images/groceries/water/thumbnail.webp'
  where id = 7 and image_path is null;

-- 2. New products.
insert into public.products (name, price_in_pence, category, emoji, description, image_path)
select v.name, v.price_in_pence, v.category, v.emoji, v.description, v.image_path
from (values
  -- Drinks
  ('Fresh orange juice',   399, 'Drinks', '🧃', 'Pressed oranges, no added sugar. 1 litre.',                 'https://cdn.dummyjson.com/product-images/groceries/juice/thumbnail.webp'),
  ('Whole milk',           149, 'Drinks', '🥛', 'Fresh whole milk from local farms. 1 litre.',               'https://cdn.dummyjson.com/product-images/groceries/milk/thumbnail.webp'),
  ('Instant coffee',       799, 'Drinks', '☕', 'Smooth medium roast. 200g jar, about 100 cups.',             'https://cdn.dummyjson.com/product-images/groceries/nescafe-coffee/thumbnail.webp'),
  ('Soft drinks mix',      499, 'Drinks', '🥤', 'Six cans of assorted fizzy drinks, 330ml each.',            'https://cdn.dummyjson.com/product-images/groceries/soft-drinks/thumbnail.webp'),
  -- Snacks
  ('Red apples',           199, 'Snacks', '🍎', 'Crisp and sweet. Bag of six.',                              'https://cdn.dummyjson.com/product-images/groceries/apple/thumbnail.webp'),
  ('Strawberries',         399, 'Snacks', '🍓', 'Sweet British strawberries, 400g punnet.',                  'https://cdn.dummyjson.com/product-images/groceries/strawberry/thumbnail.webp'),
  ('Kiwi fruit',           249, 'Snacks', '🥝', 'Ripe and ready to eat. Pack of four.',                      'https://cdn.dummyjson.com/product-images/groceries/kiwi/thumbnail.webp'),
  ('Mulberries',           499, 'Snacks', '🫐', 'Juicy mulberries, 150g. Great with yoghurt.',               'https://cdn.dummyjson.com/product-images/groceries/mulberry/thumbnail.webp'),
  ('Lemons',                79, 'Snacks', '🍋', 'Unwaxed lemons for cooking and drinks. Each.',              'https://cdn.dummyjson.com/product-images/groceries/lemon/thumbnail.webp'),
  ('Vanilla ice cream',    549, 'Snacks', '🍨', 'Creamy vanilla ice cream, 500ml tub.',                      'https://cdn.dummyjson.com/product-images/groceries/ice-cream/thumbnail.webp'),
  ('Wildflower honey',     699, 'Snacks', '🍯', 'Raw wildflower honey, 340g jar.',                           'https://cdn.dummyjson.com/product-images/groceries/honey-jar/thumbnail.webp'),
  ('Cucumber',             149, 'Snacks', '🥒', 'Crunchy and fresh. Each.',                                  'https://cdn.dummyjson.com/product-images/groceries/cucumber/thumbnail.webp'),
  -- Gear
  ('Black aluminium cup',  599, 'Gear',   '☕', 'Light, unbreakable cup for camping or the office.',         'https://cdn.dummyjson.com/product-images/kitchen-accessories/black-aluminium-cup/thumbnail.webp'),
  ('Drinking glass',       499, 'Gear',   '🥛', 'Clear tumbler, 300ml. Dishwasher safe.',                    'https://cdn.dummyjson.com/product-images/kitchen-accessories/glass/thumbnail.webp'),
  ('Mug tree stand',      1599, 'Gear',   '🫖', 'Holds six mugs and saves cupboard space.',                  'https://cdn.dummyjson.com/product-images/kitchen-accessories/mug-tree-stand/thumbnail.webp'),
  ('Citrus squeezer',      899, 'Gear',   '🍋', 'Squeezes lemons and limes and catches the pips.',           'https://cdn.dummyjson.com/product-images/kitchen-accessories/citrus-squeezer-yellow/thumbnail.webp'),
  ('Ice cube tray',        599, 'Gear',   '🧊', 'Flexible silicone tray, 15 cubes.',                         'https://cdn.dummyjson.com/product-images/kitchen-accessories/ice-cube-tray/thumbnail.webp'),
  ('Lunch box',           1299, 'Gear',   '🍱', 'Leak-proof lunch box with two compartments.',              'https://cdn.dummyjson.com/product-images/kitchen-accessories/lunch-box/thumbnail.webp'),
  ('Chopping board',      1299, 'Gear',   '🪵', 'Solid wood board with a juice groove.',                     'https://cdn.dummyjson.com/product-images/kitchen-accessories/chopping-board/thumbnail.webp'),
  ('Chef''s knife',       1499, 'Gear',   '🔪', '20cm stainless steel chef''s knife.',                       'https://cdn.dummyjson.com/product-images/kitchen-accessories/knife/thumbnail.webp'),
  ('Frying pan',          2499, 'Gear',   '🍳', 'Non-stick 28cm pan for all hobs.',                          'https://cdn.dummyjson.com/product-images/kitchen-accessories/pan/thumbnail.webp'),
  ('Spice rack',          1999, 'Gear',   '🧂', 'Rotating rack with 12 filled jars.',                        'https://cdn.dummyjson.com/product-images/kitchen-accessories/spice-rack/thumbnail.webp'),
  ('Wooden rolling pin',  1199, 'Gear',   '🥖', 'Smooth beech rolling pin for pastry and bread.',            'https://cdn.dummyjson.com/product-images/kitchen-accessories/wooden-rolling-pin/thumbnail.webp'),
  ('Serving tray',        1699, 'Gear',   '🍽️', 'Large tray with handles, for breakfast in bed.',           'https://cdn.dummyjson.com/product-images/kitchen-accessories/tray/thumbnail.webp'),
  ('Bamboo spatula',       799, 'Gear',   '🥄', 'Heat-resistant bamboo spatula, safe on non-stick pans.',    'https://cdn.dummyjson.com/product-images/kitchen-accessories/bamboo-spatula/thumbnail.webp')
) as v(name, price_in_pence, category, emoji, description, image_path)
where not exists (select 1 from public.products p where p.name = v.name);

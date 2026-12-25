-- Demo gifts: 9 sample designs and their wording templates, so the gift builder can be tried
-- with real screens. Prices are examples. Run after migrations/20261222_custom_gifts.sql, once
-- the site that holds /gifts/demo/*.webp is deployed. Safe to run twice.
--
-- To hide every demo design later:
--   update public.products set status = 'archived' where slug like 'demo-gift-%';

insert into public.categories (name, slug, show_in_menu, sort_order)
select 'দোয়া মগ', 'custom-mug', false, (select coalesce(max(sort_order), 0) + 1 from public.categories)
where not exists (select 1 from public.categories where slug = 'custom-mug');

insert into public.gift_items (category_id, unit_label, is_active, sort_order)
select id, 'মগ', true, 2 from public.categories where slug = 'custom-mug'
on conflict (category_id) do nothing;

-- Designs: added as drafts, then published once they have a price and a photo.
insert into public.products (name, slug, subtitle, category_id, status)
select d.name, d.slug, 'নমুনা ডিজাইন', c.id, 'draft'
from (values
  ('সোনালি নকশা', 'demo-gift-frame-gold', 'custom-frames'),
  ('ফুলেল বর্ডার', 'demo-gift-frame-floral', 'custom-frames'),
  ('চাঁদনি রাত', 'demo-gift-frame-night', 'custom-frames'),
  ('মিহরাব', 'demo-gift-frame-minimal', 'custom-frames'),
  ('রাজকীয় সোনালি', 'demo-gift-nikah-royal', 'nikahnama'),
  ('পান্না সবুজ', 'demo-gift-nikah-emerald', 'nikahnama'),
  ('সাদা দোয়া মগ', 'demo-gift-mug-dua', 'custom-mug'),
  ('নীল মিহরাব মগ', 'demo-gift-mug-navy', 'custom-mug'),
  ('ফুলেল উস্তাদ মগ', 'demo-gift-mug-teacher', 'custom-mug')
) as d(name, slug, category)
join public.categories c on c.slug = d.category
on conflict (slug) do nothing;

insert into public.product_variants (product_id, sku_code, variant_label, selling_price, reorder_threshold, is_active)
select p.id, v.sku, v.label, v.price, 0, true
from (values
  ('demo-gift-frame-gold', 'DEMO-FRAME-GOLD-A4', 'A4', 650),
  ('demo-gift-frame-gold', 'DEMO-FRAME-GOLD-A3', 'A3', 950),
  ('demo-gift-frame-floral', 'DEMO-FRAME-FLORAL-A4', 'A4', 650),
  ('demo-gift-frame-floral', 'DEMO-FRAME-FLORAL-A3', 'A3', 950),
  ('demo-gift-frame-night', 'DEMO-FRAME-NIGHT-A4', 'A4', 650),
  ('demo-gift-frame-night', 'DEMO-FRAME-NIGHT-A3', 'A3', 950),
  ('demo-gift-frame-minimal', 'DEMO-FRAME-MINIMAL-A4', 'A4', 650),
  ('demo-gift-frame-minimal', 'DEMO-FRAME-MINIMAL-A3', 'A3', 950),
  ('demo-gift-nikah-royal', 'DEMO-NIKAH-ROYAL', null, 1200),
  ('demo-gift-nikah-emerald', 'DEMO-NIKAH-EMERALD', null, 1200),
  ('demo-gift-mug-dua', 'DEMO-MUG-DUA', null, 450),
  ('demo-gift-mug-navy', 'DEMO-MUG-NAVY', null, 490),
  ('demo-gift-mug-teacher', 'DEMO-MUG-TEACHER', null, 450)
) as v(slug, sku, label, price)
join public.products p on p.slug = v.slug
where not exists (select 1 from public.product_variants x where x.sku_code = v.sku);

insert into public.product_images (product_id, url, alt_text, sort_order)
select p.id, replace(p.slug, 'demo-gift-', '/gifts/demo/') || '.webp', p.name, 0
from public.products p
where p.slug like 'demo-gift-%' and not exists (select 1 from public.product_images i where i.product_id = p.id);

update public.products set status = 'active' where slug like 'demo-gift-%' and status = 'draft';

-- Templates the migration doesn't already add.
insert into public.gift_templates (gift_item_id, name, body, fields, sort_order)
select g.id, t.name, t.body, t.fields::jsonb, t.sort_order
from (values
  ('custom-frames', 'হিফজ সমাপনী', E'হিফজুল কুরআন সমাপনী\n{নামগুলো}\n{মাদরাসার নাম}\n{তারিখ}',
   '[{"key":"names","label":"নামগুলো","type":"names","required":true,"placeholder":"প্রতি লাইনে একটি নাম"},{"key":"madrasa","label":"মাদরাসার নাম","type":"text","required":true,"placeholder":"মাদরাসার পুরো নাম"},{"key":"date","label":"তারিখ","type":"text","required":false,"placeholder":"যেমন: ১৫ শাবান ১৪৪৮"}]', 1),
  ('custom-frames', 'নবজাতকের জন্য দোয়া', E'{শিশুর নাম}\nআল্লাহ তোমাকে নেক হায়াত দিন\nজন্ম: {জন্ম তারিখ}\n{কার পক্ষ থেকে}',
   '[{"key":"child","label":"শিশুর নাম","type":"text","required":true,"placeholder":"শিশুর পুরো নাম"},{"key":"born","label":"জন্ম তারিখ","type":"text","required":false,"placeholder":"যেমন: ৫ জানুয়ারি ২০২৭"},{"key":"from","label":"কার পক্ষ থেকে","type":"text","required":false,"placeholder":"যেমন: ভালোবাসায়, নানু ও নানা"}]', 2),
  ('custom-mug', 'নাম আর দোয়া', E'{নাম}\n{দোয়া বা শুভেচ্ছা}',
   '[{"key":"name","label":"নাম","type":"text","required":true,"placeholder":"যাঁকে দেবেন তাঁর নাম"},{"key":"dua","label":"দোয়া বা শুভেচ্ছা","type":"long","required":false,"placeholder":"যেমন: আজকের দিনটা বরকতময় হোক"}]', 0),
  ('custom-mug', 'উস্তাদের জন্য শুকরিয়া', E'প্রিয় {উস্তাদের নাম}\nজাযাকাল্লাহু খাইরান\n{কার পক্ষ থেকে}',
   '[{"key":"teacher","label":"উস্তাদের নাম","type":"text","required":true,"placeholder":"উস্তাদ বা উস্তাদার নাম"},{"key":"from","label":"কার পক্ষ থেকে","type":"text","required":false,"placeholder":"যেমন: আপনার ছাত্ররা, ২০২৭"}]', 1)
) as t(category, name, body, fields, sort_order)
join public.categories c on c.slug = t.category
join public.gift_items g on g.category_id = c.id
where not exists (select 1 from public.gift_templates x where x.gift_item_id = g.id and x.name = t.name);

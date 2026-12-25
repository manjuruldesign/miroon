-- Custom gifts: the shopper picks a gift item, a design, then a ready template or their own
-- words, and orders through the normal cart and checkout.
--
--   gift item  = a category (custom-*) plus a gift_items row with its rules
--   design     = an ordinary product in that category, so price, reports and finance keep working
--   template   = ready wording with blanks to fill in (gift_templates)
--   what to print for each ordered gift is kept in order_gift_details
--
-- Safe to run before the matching code is deployed: everything is new or additive, except
-- confirm_order_stock and enforce_product_photos_to_publish, which behave the same for
-- products outside the gift categories.

-- 1. Gift items -----------------------------------------------------------------------------
create table if not exists public.gift_items (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null unique references public.categories(id) on delete restrict,
  unit_label text not null default 'পিস' check (length(unit_label) between 1 and 20),
  allow_custom_text boolean not null default true,
  is_active boolean not null default false,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Templates ------------------------------------------------------------------------------
-- body:   the wording, with {Field label} where the shopper's answer goes. May be empty.
-- fields: [{key, label, type: text|long|names, required, placeholder}]
--         "names" takes one name per line, and each name is one piece.
create table if not exists public.gift_templates (
  id uuid primary key default gen_random_uuid(),
  gift_item_id uuid not null references public.gift_items(id) on delete cascade,
  product_id uuid references public.products(id) on delete cascade, -- null = works with every design
  name text not null check (length(name) between 1 and 80),
  body text not null default '' check (length(body) <= 1000),
  fields jsonb not null default '[]'::jsonb check (jsonb_typeof(fields) = 'array' and jsonb_array_length(fields) <= 12),
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists gift_templates_item_idx on public.gift_templates (gift_item_id, sort_order);
create index if not exists gift_templates_product_idx on public.gift_templates (product_id);

-- 3. What to print, one row per gift line. Names and labels are copied in, so editing or
--    deleting a template later never changes an order.
create table if not exists public.order_gift_details (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  line_no int not null,
  product_id uuid references public.products(id) on delete set null,
  template_id uuid references public.gift_templates(id) on delete set null,
  item_name text not null,
  design_name text not null,
  option_label text,            -- size or finish, when the design has more than one
  template_name text,           -- null = the shopper wrote their own words
  template_body text,
  quantity int not null check (quantity between 1 and 300),
  answers jsonb not null default '[]'::jsonb check (jsonb_typeof(answers) = 'array'), -- [{label, type, value}]
  custom_text text check (length(custom_text) <= 1000),
  instructions text check (length(instructions) <= 500),
  created_at timestamptz not null default now(),
  unique (order_id, line_no)
);
create index if not exists order_gift_details_product_idx on public.order_gift_details (product_id);
create index if not exists order_gift_details_template_idx on public.order_gift_details (template_id);

-- 4. Access ---------------------------------------------------------------------------------
alter table public.gift_items enable row level security;
alter table public.gift_templates enable row level security;
alter table public.order_gift_details enable row level security;

drop policy if exists "Public read active gift items" on public.gift_items;
create policy "Public read active gift items" on public.gift_items for select using (is_active);
drop policy if exists "Staff manage gift items" on public.gift_items;
create policy "Staff manage gift items" on public.gift_items for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

drop policy if exists "Public read active gift templates" on public.gift_templates;
create policy "Public read active gift templates" on public.gift_templates for select
  using (is_active and exists (select 1 from public.gift_items g where g.id = gift_item_id and g.is_active));
drop policy if exists "Staff manage gift templates" on public.gift_templates;
create policy "Staff manage gift templates" on public.gift_templates for all to authenticated
  using (public.is_staff()) with check (public.is_staff());

-- Written only by place_order_v3 (security definer); staff can read and correct.
drop policy if exists "Staff read gift details" on public.order_gift_details;
create policy "Staff read gift details" on public.order_gift_details for select to authenticated using (public.is_staff());
drop policy if exists "Staff update gift details" on public.order_gift_details;
create policy "Staff update gift details" on public.order_gift_details for update to authenticated
  using (public.is_staff()) with check (public.is_staff());
drop policy if exists "Staff delete gift details" on public.order_gift_details;
create policy "Staff delete gift details" on public.order_gift_details for delete to authenticated using (public.is_staff());

grant select on public.gift_items, public.gift_templates to anon, authenticated;
grant insert, update, delete on public.gift_items, public.gift_templates to authenticated;
grant select, update, delete on public.order_gift_details to authenticated;

-- 5. Made to order: gifts are printed after the order, so there is no stock to reserve. ------
-- Before this, confirming any frame or nikahnama order failed with "Not enough stock".
create or replace function public.is_made_to_order(p_variant uuid)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select exists (
    select 1 from product_variants v
    join products p on p.id = v.product_id
    join gift_items g on g.category_id = p.category_id
    where v.id = p_variant);
$function$;
revoke all on function public.is_made_to_order(uuid) from public, anon;
grant execute on function public.is_made_to_order(uuid) to authenticated;

create or replace function public.confirm_order_stock(p_order_id uuid)
 returns void
 language plpgsql
as $function$
declare
  item record;
  batch record;
  remaining_to_allocate integer;
  take integer;
begin
  for item in
    select oi.id as order_item_id, oi.variant_id, oi.quantity
    from public.order_items oi
    where oi.order_id = p_order_id
  loop
    if exists (select 1 from public.inventory_allocations where order_item_id = item.order_item_id) then
      continue;
    end if;
    if public.is_made_to_order(item.variant_id) then
      continue;
    end if;

    remaining_to_allocate := item.quantity;

    for batch in
      select id, remaining_quantity
      from public.inventory_batches
      where variant_id = item.variant_id and remaining_quantity > 0
      order by purchase_date asc
      for update
    loop
      exit when remaining_to_allocate <= 0;
      take := least(remaining_to_allocate, batch.remaining_quantity);

      update public.inventory_batches
      set remaining_quantity = remaining_quantity - take
      where id = batch.id;

      insert into public.inventory_allocations (order_item_id, batch_id, quantity)
      values (item.order_item_id, batch.id, take);

      remaining_to_allocate := remaining_to_allocate - take;
    end loop;

    if remaining_to_allocate > 0 then
      raise exception 'Not enough stock for variant % — % more needed than is on hand', item.variant_id, remaining_to_allocate;
    end if;
  end loop;
end;
$function$;

-- 6. Gift designs can go live with one photo (a mock-up); everything else still needs four. ---
create or replace function public.enforce_product_photos_to_publish()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  n int;
  v_need int := 4;
begin
  if new.status = 'active' and (tg_op = 'INSERT' or old.status is distinct from 'active') then
    if exists (select 1 from gift_items g where g.category_id = new.category_id) then
      v_need := 1;
    end if;
    select count(*) into n from product_images where product_id = new.id;
    if n < v_need then
      raise exception 'Add at least % photo(s) before publishing (this product has %).', v_need, n using errcode = 'P0001';
    end if;
  end if;
  return new;
end $function$;

-- 7. Checkout with gifts --------------------------------------------------------------------
-- p_items: [{slug, qty, variant, gift?: {template_id, answers: {key: value}, text, instructions}}]
-- Checks every gift, places the order through place_order_v2 (same customer, delivery, payment
-- and pricing rules), then stores what to print. All or nothing.
create or replace function public.place_order_v3(
  p_items jsonb, p_name text, p_phone text, p_email text, p_address text, p_zone text, p_payment text, p_note text default null
)
 returns table(order_id uuid, order_no bigint, subtotal numeric, shipping_fee numeric, discount numeric, total numeric)
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  it jsonb;
  g jsonb;
  f jsonb;
  v_design record;
  v_tpl record;
  v_lines jsonb := '[]'::jsonb;
  v_details jsonb := '[]'::jsonb;
  v_answers jsonb;
  v_val text;
  v_names text[];
  v_text text;
  v_instr text;
  v_qty int;
  v_left int;
  v_no int := 0;
  v_row record;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your bag is empty';
  end if;
  if jsonb_array_length(p_items) > 30 then
    raise exception 'Too many items in one order';
  end if;

  for it in select e from jsonb_array_elements(p_items) e
  loop
    select pr.id, pr.name, c.name as item_name, gi.id as item_id, gi.is_active, gi.allow_custom_text
      into v_design
    from products pr
    join categories c on c.id = pr.category_id
    join gift_items gi on gi.category_id = c.id
    where pr.slug = it ->> 'slug' and pr.status = 'active';

    g := it -> 'gift';
    if v_design.id is null then
      if g is not null and jsonb_typeof(g) = 'object' then
        raise exception 'That design is no longer available';
      end if;
      v_lines := v_lines || jsonb_build_array(it - 'gift');
      continue;
    end if;

    if not v_design.is_active then
      raise exception 'That design is no longer available';
    end if;
    if g is null or jsonb_typeof(g) <> 'object' then
      raise exception 'Tell us what to print on the gift';
    end if;

    v_no := v_no + 1;
    v_qty := greatest(1, least(20, coalesce((it ->> 'qty')::int, 1)));
    v_answers := '[]'::jsonb;
    v_text := null;
    select null::uuid as id, null::text as name, null::text as body, null::jsonb as fields into v_tpl;
    v_instr := nullif(trim(coalesce(g ->> 'instructions', '')), '');
    if length(v_instr) > 500 then
      raise exception 'Some details are too long';
    end if;

    if nullif(g ->> 'template_id', '') is not null then
      select t.id, t.name, t.body, t.fields into v_tpl
      from gift_templates t
      where t.id::text = g ->> 'template_id' and t.gift_item_id = v_design.item_id and t.is_active
        and (t.product_id is null or t.product_id = v_design.id);
      if v_tpl.id is null then
        raise exception 'That template is no longer available';
      end if;

      for f in select x from jsonb_array_elements(v_tpl.fields) x
      loop
        v_val := trim(coalesce(g -> 'answers' ->> (f ->> 'key'), ''), E' \t\r\n');
        if v_val = '' then
          if coalesce((f ->> 'required')::boolean, false) then
            raise exception 'Fill in every required field';
          end if;
          continue;
        end if;
        if f ->> 'type' = 'names' then
          select coalesce(array_agg(trim(n, E' \t\r') order by o), '{}') into v_names
          from regexp_split_to_table(v_val, E'\n') with ordinality as s(n, o)
          where trim(n, E' \t\r') <> '';
          v_qty := cardinality(v_names);
          if v_qty > 300 then
            raise exception 'Too many names in one order';
          end if;
          if exists (select 1 from unnest(v_names) n where length(n) > 80) then
            raise exception 'A name is too long';
          end if;
          v_val := array_to_string(v_names, E'\n');
        elsif length(v_val) > (case when f ->> 'type' = 'long' then 500 else 150 end) then
          raise exception 'Some details are too long';
        end if;
        v_answers := v_answers || jsonb_build_array(
          jsonb_build_object('label', f ->> 'label', 'type', coalesce(f ->> 'type', 'text'), 'value', v_val));
      end loop;
    else
      if not v_design.allow_custom_text then
        raise exception 'Choose a template for this gift';
      end if;
      v_text := trim(coalesce(g ->> 'text', ''), E' \t\r\n');
      if v_text = '' then
        raise exception 'Tell us what to print on the gift';
      end if;
      if length(v_text) > 1000 then
        raise exception 'Some details are too long';
      end if;
    end if;

    -- place_order_v2 caps one line at 20 pieces, so long name lists go in as several lines.
    v_left := v_qty;
    while v_left > 0 loop
      v_lines := v_lines || jsonb_build_array(jsonb_build_object('slug', it ->> 'slug', 'variant', it ->> 'variant', 'qty', least(20, v_left)));
      v_left := v_left - 20;
    end loop;

    v_details := v_details || jsonb_build_array(jsonb_build_object(
      'line_no', v_no, 'product_id', v_design.id, 'template_id', v_tpl.id, 'item_name', v_design.item_name,
      'design_name', v_design.name,
      'option_label', nullif(trim(coalesce(it ->> 'variant', '')), ''), 'template_name', v_tpl.name, 'template_body', nullif(v_tpl.body, ''),
      'quantity', v_qty, 'answers', v_answers, 'custom_text', v_text, 'instructions', v_instr));
  end loop;

  select * into v_row from place_order_v2(v_lines, p_name, p_phone, p_email, p_address, p_zone, p_payment, p_note);

  insert into order_gift_details (order_id, line_no, product_id, template_id, item_name, design_name, option_label,
                                  template_name, template_body, quantity, answers, custom_text, instructions)
  select v_row.order_id, d.line_no, d.product_id, d.template_id, d.item_name, d.design_name, d.option_label,
         d.template_name, d.template_body, d.quantity, d.answers, d.custom_text, d.instructions
  from jsonb_to_recordset(v_details) as d(line_no int, product_id uuid, template_id uuid, item_name text, design_name text, option_label text,
       template_name text, template_body text, quantity int, answers jsonb, custom_text text, instructions text);

  return query select v_row.order_id, v_row.order_no, v_row.subtotal, v_row.shipping_fee, v_row.discount, v_row.total;
end;
$function$;

revoke all on function public.place_order_v3(jsonb, text, text, text, text, text, text, text) from public;
grant execute on function public.place_order_v3(jsonb, text, text, text, text, text, text, text) to anon, authenticated;

-- 8. The two gifts MIROON already makes, with their templates ----------------------------------
insert into public.gift_items (category_id, unit_label, is_active, sort_order)
select c.id, case c.slug when 'custom-frames' then 'ফ্রেম' else 'কপি' end, true, case c.slug when 'custom-frames' then 0 else 1 end
from public.categories c
where c.slug in ('custom-frames', 'nikahnama')
on conflict (category_id) do nothing;

insert into public.gift_templates (gift_item_id, name, body, fields, sort_order)
select g.id, 'নামসহ হাদিয়া', E'{নামগুলো}\n{প্রতিষ্ঠানের নাম}\n{সাল বা ব্যাচ}',
  '[{"key":"names","label":"নামগুলো","type":"names","required":true,"placeholder":"প্রতি লাইনে একটি নাম"},
    {"key":"institution","label":"প্রতিষ্ঠানের নাম","type":"text","required":false,"placeholder":"মাদরাসা বা প্রতিষ্ঠানের নাম"},
    {"key":"year","label":"সাল বা ব্যাচ","type":"text","required":false,"placeholder":"যেমন: ২০২৭ বা ১৪৪৮ হি."}]'::jsonb, 0
from public.gift_items g join public.categories c on c.id = g.category_id
where c.slug = 'custom-frames' and not exists (select 1 from public.gift_templates t where t.gift_item_id = g.id);

insert into public.gift_templates (gift_item_id, name, body, fields, sort_order)
select g.id, 'নিকাহনামা', E'বর: {বরের নাম}\nপিতা: {বরের বাবার নাম}\nকনে: {কনের নাম}\nপিতা: {কনের বাবার নাম}\nতারিখ: {বিয়ের তারিখ}\nস্থান: {স্থান}\nমোহরানা: {মোহরানা}',
  '[{"key":"groom","label":"বরের নাম","type":"text","required":true,"placeholder":"বরের পুরো নাম"},
    {"key":"groom_father","label":"বরের বাবার নাম","type":"text","required":false,"placeholder":"বাবার নাম"},
    {"key":"bride","label":"কনের নাম","type":"text","required":true,"placeholder":"কনের পুরো নাম"},
    {"key":"bride_father","label":"কনের বাবার নাম","type":"text","required":false,"placeholder":"বাবার নাম"},
    {"key":"date","label":"বিয়ের তারিখ","type":"text","required":true,"placeholder":"যেমন: ১২ জানুয়ারি ২০২৭"},
    {"key":"venue","label":"স্থান","type":"text","required":false,"placeholder":"মসজিদ বা অনুষ্ঠানের স্থান"},
    {"key":"mahr","label":"মোহরানা","type":"text","required":false,"placeholder":"যেভাবে লেখা থাকবে"}]'::jsonb, 0
from public.gift_items g join public.categories c on c.id = g.category_id
where c.slug = 'nikahnama' and not exists (select 1 from public.gift_templates t where t.gift_item_id = g.id);

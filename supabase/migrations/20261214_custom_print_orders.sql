-- Made-to-order prints: name frames and nikahnama.
-- The customer picks a design, fills in what goes on it, and orders.
-- Each design is an ordinary product in its kind's category (photos and price are
-- managed in Admin -> Products). What to print is kept in order_print_details, so the
-- owner can see and copy it from the order page.

-- 1. Categories for the designs. Hidden from the header menu: the pages are linked from
--    the gift box dropdown instead.
insert into public.categories (name, slug, menu_label, description, show_in_menu, show_dropdown, sort_order)
select 'নামসহ হাদিয়া ফ্রেম', 'custom-frames', 'নামসহ হাদিয়া ফ্রেম',
       'ডিজাইন বেছে নিন, নামগুলো লিখে দিন। প্রিন্টের আগে আমরা WhatsApp-এ প্রিভিউ পাঠাই।',
       false, false, 20
where not exists (select 1 from public.categories where slug = 'custom-frames');

insert into public.categories (name, slug, menu_label, description, show_in_menu, show_dropdown, sort_order)
select 'নিকাহনামা', 'nikahnama', 'নিকাহনামা',
       'ডিজাইন বেছে নিন, বর-কনের নাম আর তারিখ লিখে দিন। প্রিন্টের আগে আমরা WhatsApp-এ প্রিভিউ পাঠাই।',
       false, false, 21
where not exists (select 1 from public.categories where slug = 'nikahnama');

-- 2. What to print, per order.
--    frame:     names = one per frame; details = {institution, year}
--    nikahnama: names empty; details = {groom, groom_father, bride, bride_father, date, venue, mahr}
create table if not exists public.order_print_details (
  order_id uuid primary key references public.orders(id) on delete cascade,
  kind text not null check (kind in ('frame', 'nikahnama')),
  design_slug text not null,
  names text[] not null default '{}' check (cardinality(names) <= 300),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  instructions text check (length(instructions) <= 500),
  created_at timestamptz not null default now()
);

alter table public.order_print_details enable row level security;

drop policy if exists "Staff read print details" on public.order_print_details;
create policy "Staff read print details" on public.order_print_details
  for select to authenticated using (public.is_staff());

drop policy if exists "Staff update print details" on public.order_print_details;
create policy "Staff update print details" on public.order_print_details
  for update to authenticated using (public.is_staff()) with check (public.is_staff());

drop policy if exists "Staff delete print details" on public.order_print_details;
create policy "Staff delete print details" on public.order_print_details
  for delete to authenticated using (public.is_staff());

-- 3. Storefront entry point. Validates the design and what to print, then places the order
--    through place_order_v2 (same customer, delivery and payment rules as checkout) and
--    stores the details. Quantity = number of names (frame) or copies (nikahnama).
create or replace function public.place_print_order(
  p_kind text,
  p_design text,
  p_names jsonb,
  p_details jsonb,
  p_copies int,
  p_instructions text,
  p_name text,
  p_phone text,
  p_email text,
  p_address text,
  p_zone text,
  p_payment text
)
 returns table(order_id uuid, order_no bigint, subtotal numeric, shipping_fee numeric, discount numeric, total numeric)
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_category text;
  v_names text[] := '{}';
  v_details jsonb := '{}'::jsonb;
  v_allowed text[];
  v_key text;
  v_val text;
  v_qty int;
  v_items jsonb := '[]'::jsonb;
  v_left int;
  v_note text;
  v_row record;
begin
  v_category := case p_kind when 'frame' then 'custom-frames' when 'nikahnama' then 'nikahnama' end;
  if v_category is null then
    raise exception 'That design is no longer available';
  end if;
  if not exists (
    select 1 from products pr join categories c on c.id = pr.category_id
    where pr.slug = p_design and pr.status = 'active' and c.slug = v_category
  ) then
    raise exception 'That design is no longer available';
  end if;

  -- Keep only known detail fields, trimmed, non-empty.
  v_allowed := case p_kind
    when 'frame' then array['institution', 'year']
    else array['groom', 'groom_father', 'bride', 'bride_father', 'date', 'venue', 'mahr'] end;
  if p_details is not null and jsonb_typeof(p_details) = 'object' then
    foreach v_key in array v_allowed loop
      v_val := trim(coalesce(p_details ->> v_key, ''));
      if v_val <> '' then
        if length(v_val) > 150 then
          raise exception 'Some details are too long';
        end if;
        v_details := v_details || jsonb_build_object(v_key, v_val);
      end if;
    end loop;
  end if;
  if length(coalesce(p_instructions, '')) > 500 then
    raise exception 'Some details are too long';
  end if;

  if p_kind = 'frame' then
    if p_names is null or jsonb_typeof(p_names) <> 'array' then
      raise exception 'Add at least one name';
    end if;
    select coalesce(array_agg(trim(n)), '{}') into v_names
    from jsonb_array_elements_text(p_names) n
    where trim(n) <> '';
    v_qty := cardinality(v_names);
    if v_qty = 0 then
      raise exception 'Add at least one name';
    end if;
    if v_qty > 300 then
      raise exception 'Too many names in one order';
    end if;
    if exists (select 1 from unnest(v_names) n where length(n) > 80) then
      raise exception 'A name is too long';
    end if;
    v_note := 'Custom frame order: ' || v_qty || ' name' || case when v_qty = 1 then '' else 's' end
      || '. Full list in the Frame details card.';
  else
    if v_details ->> 'groom' is null or v_details ->> 'bride' is null or v_details ->> 'date' is null then
      raise exception 'Add the groom, bride and date';
    end if;
    v_qty := coalesce(p_copies, 1);
    if v_qty < 1 or v_qty > 10 then
      raise exception 'Choose between 1 and 10 copies';
    end if;
    v_note := 'Nikahnama order: ' || v_qty || ' cop' || case when v_qty = 1 then 'y' else 'ies' end
      || '. Couple details in the Nikahnama details card.';
  end if;

  -- place_order_v2 caps one line at 20, so larger groups go in as several lines.
  v_left := v_qty;
  while v_left > 0 loop
    v_items := v_items || jsonb_build_array(jsonb_build_object('slug', p_design, 'qty', least(20, v_left)));
    v_left := v_left - 20;
  end loop;

  select * into v_row from place_order_v2(
    v_items, p_name, p_phone, p_email, p_address, p_zone, p_payment, v_note
  );

  insert into order_print_details (order_id, kind, design_slug, names, details, instructions)
  values (
    v_row.order_id, p_kind, p_design, v_names, v_details,
    nullif(trim(coalesce(p_instructions, '')), '')
  );

  return query select v_row.order_id, v_row.order_no, v_row.subtotal, v_row.shipping_fee, v_row.discount, v_row.total;
end;
$function$;

revoke all on function public.place_print_order(text, text, jsonb, jsonb, int, text, text, text, text, text, text, text) from public;
grant execute on function public.place_print_order(text, text, jsonb, jsonb, int, text, text, text, text, text, text, text) to anon, authenticated;

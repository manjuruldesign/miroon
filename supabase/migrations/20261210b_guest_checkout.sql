-- Guest checkout: place an order without an account (cash on delivery). Signed-in shoppers use it too.
-- Points/vouchers are gone from launch, so this version takes no discount inputs.
create or replace function public.place_order_v2(p_items jsonb, p_name text, p_phone text, p_email text, p_address text, p_zone text, p_payment text, p_note text default null)
 returns table(order_id uuid, order_no bigint, subtotal numeric, shipping_fee numeric, discount numeric, total numeric)
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_customer uuid;
  v_phone text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  v_order uuid;
  v_subtotal numeric := 0;
  v_fee numeric;
  v_total numeric;
  it record;
  v_variant record;
  v_cost numeric;
  v_delivery jsonb;
  v_payments jsonb;
  v_zone jsonb;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your bag is empty';
  end if;
  if jsonb_array_length(p_items) > 30 then
    raise exception 'Too many items in one order';
  end if;
  if coalesce(trim(p_name), '') = '' or length(v_phone) < 10 or length(v_phone) > 15 or coalesce(trim(p_address), '') = '' then
    raise exception 'Name, phone and address are required';
  end if;
  if length(p_name) > 120 or length(p_address) > 400 or length(coalesce(p_email, '')) > 200 or length(coalesce(p_note, '')) > 500 then
    raise exception 'Some details are too long';
  end if;

  -- Basic flood guard: at most 5 orders from one phone number in 30 minutes.
  if (select count(*) from orders o join customers c on c.id = o.customer_id
      where regexp_replace(coalesce(c.phone, ''), '\D', '', 'g') = v_phone and o.placed_at > now() - interval '30 minutes') >= 5 then
    raise exception 'Too many orders from this number. Please call us to order.';
  end if;

  select value into v_delivery from app_settings where key = 'delivery';
  select value into v_payments from app_settings where key = 'payments';

  if p_payment not in ('cod', 'online')
     or coalesce((v_payments -> p_payment ->> 'enabled')::boolean, p_payment = 'cod') = false then
    raise exception 'That payment method isn''t available right now';
  end if;
  if p_payment = 'online' and v_uid is null then
    raise exception 'Please sign in to pay online, or choose cash on delivery';
  end if;

  select z into v_zone from jsonb_array_elements(coalesce(v_delivery -> 'zones', '[]'::jsonb)) z
  where z ->> 'key' = coalesce(p_zone, 'inside') and coalesce((z ->> 'active')::boolean, true)
  limit 1;
  if v_zone is null and v_delivery is not null then
    raise exception 'We don''t deliver to that area right now';
  end if;
  v_fee := coalesce((v_zone ->> 'fee')::numeric, case when p_zone = 'outside' then 130 else 70 end);

  if v_uid is not null then
    insert into customers (id, full_name, phone, email, address)
    values (v_uid, trim(p_name), trim(p_phone), nullif(trim(coalesce(p_email, '')), ''), trim(p_address))
    on conflict (id) do update set full_name = excluded.full_name, phone = excluded.phone,
      email = coalesce(excluded.email, customers.email), address = excluded.address;
    v_customer := v_uid;
  else
    -- Guest: reuse an earlier guest record with this phone (never a registered account's), else create one.
    select c.id into v_customer from customers c
    where regexp_replace(coalesce(c.phone, ''), '\D', '', 'g') = v_phone
      and not exists (select 1 from auth.users u where u.id = c.id)
    order by c.created_at desc limit 1;
    if v_customer is null then
      insert into customers (id, full_name, phone, email, address)
      values (gen_random_uuid(), trim(p_name), trim(p_phone), nullif(trim(coalesce(p_email, '')), ''), trim(p_address))
      returning id into v_customer;
    else
      update customers set full_name = trim(p_name), address = trim(p_address),
        email = coalesce(nullif(trim(coalesce(p_email, '')), ''), email)
      where id = v_customer;
    end if;
  end if;

  insert into orders (customer_id, status, payment_status, payment_method, shipping_fee, shipping_address, notes)
  values (v_customer, 'pending', 'unpaid', p_payment, v_fee, trim(p_address), null)
  returning id into v_order;

  for it in select (e->>'slug') as slug, greatest(1, least(20, coalesce((e->>'qty')::int, 1))) as qty from jsonb_array_elements(p_items) e
  loop
    v_variant := null;
    select pv.id, pv.selling_price into v_variant
    from product_variants pv join products pr on pr.id = pv.product_id
    where pr.slug = it.slug and pr.status = 'active' and pv.is_active
    order by pv.selling_price asc limit 1;
    if v_variant.id is null then
      raise exception 'An item in your bag is no longer available';
    end if;
    select coalesce(sum(b.landed_unit_cost * b.remaining_quantity) / nullif(sum(b.remaining_quantity), 0), 0)
      into v_cost from inventory_batches b where b.variant_id = v_variant.id and b.remaining_quantity > 0;
    insert into order_items (order_id, variant_id, quantity, unit_price, unit_cost_at_sale)
    values (v_order, v_variant.id, it.qty, v_variant.selling_price, coalesce(v_cost, 0));
    v_subtotal := v_subtotal + v_variant.selling_price * it.qty;
  end loop;

  if coalesce((v_zone ->> 'free_eligible')::boolean, coalesce(p_zone, 'inside') <> 'outside')
     and coalesce((v_delivery ->> 'free_delivery_min')::numeric, 6000) > 0
     and v_subtotal >= coalesce((v_delivery ->> 'free_delivery_min')::numeric, 6000) then
    v_fee := 0;
  end if;

  v_total := v_subtotal + v_fee;

  update orders set subtotal = v_subtotal, shipping_fee = v_fee, discount = 0, total = v_total,
    notes = concat_ws(E'\n',
      'Placed on miroon.example.com' || case when v_uid is null then ' (guest)' else '' end || ' · ' || coalesce(v_zone ->> 'label', case when p_zone = 'outside' then 'Outside Dhaka' else 'Inside Dhaka' end),
      'Contact: ' || trim(p_name) || ' · ' || trim(p_phone),
      nullif(trim(coalesce(p_note, '')), ''))
  where id = v_order;

  return query select v_order, (select o.order_no::bigint from orders o where o.id = v_order), v_subtotal, v_fee, 0::numeric, v_total;
end;
$function$;

revoke all on function public.place_order_v2(jsonb, text, text, text, text, text, text, text) from public;
grant execute on function public.place_order_v2(jsonb, text, text, text, text, text, text, text) to anon, authenticated;

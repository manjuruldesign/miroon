-- Migration dated 2026-12-07 (migration finance_stock_cod). Kept here for reference.
-- MIROON Finance — stock count adjustments in the ledger, and COD reconciliation per order.
--
-- 1. Stock: any change to a batch's remaining quantity that isn't explained by orders now posts to
--    5030 Stock count adjustments (shortfall = expense, surplus = credit). Batch sync runs at commit
--    (deferred) so the reserve/release steps inside one transaction never post a temporary loss.
--    The difference that already existed before this migration (seed data) is booked once against
--    3900 Opening balances, not as a loss of this period.
-- 2. COD: courier payouts are recorded against the delivered COD orders they cover. Each settlement
--    posts one balanced entry (deposit, courier charge, written-off shortfall → 1050 COD clearing).

-- ───────────────────────── 1. Stock count adjustments ─────────────────────────
insert into public.fin_accounts (code, name, type, subtype, fin_group, is_system, sort_order, description)
values ('5030','Stock count adjustments','expense','cogs','cogs',true,415,
        'Stock missing (or found) when on-hand quantities are corrected by hand.')
on conflict (code) do nothing;

create table public.fin_stock_baseline (
  batch_id uuid primary key references public.inventory_batches(id) on delete cascade,
  units integer not null,
  offset_amount numeric(14,2) not null default 0,
  created_at timestamptz not null default now()
);
comment on table public.fin_stock_baseline is
  'Stock difference that existed before stock adjustments were posted to the ledger. Booked to 3900 once.';
alter table public.fin_stock_baseline enable row level security;
create policy fin_stock_baseline_owner_read on public.fin_stock_baseline for select to authenticated using (public.is_admin());

-- Has the ledger recognised this order as a sale (so its allocations are already cost of sales)?
create or replace function public.fin_order_has_sale(p_order uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.fin_entry_lines l
    join public.fin_entries e on e.id = l.entry_id
    join public.fin_accounts a on a.id = l.account_id
    where e.status = 'posted' and e.source_type = 'order' and e.source_id = p_order and a.code = '4000'
    group by e.source_id having sum(l.credit - l.debit) <> 0)
$$;

-- Units of a batch that orders account for: still reserved for an open order, or sold.
-- Allocations left on cancelled orders, or on returns that never became a sale, are not accounted for.
create or replace function public.fin_batch_accounted_units(p_batch uuid) returns integer
language sql stable security definer set search_path = public as $$
  select coalesce(sum(ia.quantity),0)::integer
  from public.inventory_allocations ia
  join public.order_items oi on oi.id = ia.order_item_id
  join public.orders o on o.id = oi.order_id
  where ia.batch_id = p_batch
    and (o.status in ('pending','confirmed','processing','shipped','delivered')
         or (o.status = 'returned' and public.fin_order_has_sale(o.id)))
$$;

create or replace function public.fin_sync_batch(p_batch uuid, p_date date default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  b record; c numeric; v_total numeric; v_damaged numeric; v_open numeric; v_shrink numeric;
  base_units int := 0; base_off numeric := 0; gap int; shrink int; had numeric; label text;
begin
  select ib.*, pv.sku_code, s.name as supplier_name into b
    from public.inventory_batches ib
    left join public.product_variants pv on pv.id = ib.variant_id
    left join public.suppliers s on s.id = ib.supplier_id
    where ib.id = p_batch;
  if not found then return; end if;
  select units, offset_amount into base_units, base_off from public.fin_stock_baseline where batch_id = p_batch;
  base_units := coalesce(base_units, 0); base_off := coalesce(base_off, 0);

  c := b.landed_unit_cost;
  v_total := round(b.purchase_quantity * c, 2);
  v_damaged := round(coalesce(b.damaged_quantity,0) * c, 2);
  gap := b.purchase_quantity - coalesce(b.damaged_quantity,0) - b.remaining_quantity - public.fin_batch_accounted_units(p_batch);
  shrink := gap - base_units;
  v_open := round(base_units * c, 2) - base_off;
  v_shrink := round(shrink * c, 2);

  select coalesce(sum(l.debit - l.credit),0) into had
    from public.fin_entry_lines l join public.fin_entries e on e.id = l.entry_id
    join public.fin_accounts a on a.id = l.account_id
    where e.status = 'posted' and e.source_type = 'inventory_batch' and e.source_id = p_batch and a.code = '5030';

  label := case
    when had <> v_shrink then 'Stock count adjustment · ' || coalesce(b.sku_code,'item') || ' · ' ||
      case when shrink - round(had / nullif(c,0))::int > 0 then (shrink - round(had / nullif(c,0))::int) || ' missing'
           else abs(shrink - round(had / nullif(c,0))::int) || ' found' end
    else 'Stock received · ' || coalesce(b.sku_code,'item') || ' × ' || b.purchase_quantity || coalesce(' from ' || b.supplier_name, '')
  end;

  perform public.fin_post_delta('stock_sync', label, 'inventory_batch', p_batch, coalesce(p_date, b.purchase_date),
    jsonb_build_object('1200', v_total - v_damaged - v_open - v_shrink, '5010', v_damaged, '5030', v_shrink,
                       '3900', v_open, '2000', -v_total),
    null, b.supplier_id, null, null);
end $$;

-- Batch changes: run at commit so reserve/release inside one transaction nets to nothing.
drop trigger if exists fin_batches_sync on public.inventory_batches;
create or replace function public.fin_batches_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.purchase_quantity = old.purchase_quantity and new.landed_unit_cost = old.landed_unit_cost
     and coalesce(new.damaged_quantity,0) = coalesce(old.damaged_quantity,0)
     and new.remaining_quantity = old.remaining_quantity then
    return null;
  end if;
  perform public.fin_sync_batch(new.id, case when tg_op = 'UPDATE' then (now() at time zone 'Asia/Dhaka')::date end);
  return null;
end $$;
create constraint trigger fin_batches_sync after insert or update on public.inventory_batches
  deferrable initially deferred for each row execute function public.fin_batches_trg();

create or replace function public.fin_alloc_batch_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.fin_sync_batch(coalesce(new.batch_id, old.batch_id), (now() at time zone 'Asia/Dhaka')::date);
  if tg_op = 'UPDATE' and new.batch_id is distinct from old.batch_id then
    perform public.fin_sync_batch(old.batch_id, (now() at time zone 'Asia/Dhaka')::date);
  end if;
  return null;
end $$;
create constraint trigger fin_alloc_batch_sync after insert or update or delete on public.inventory_allocations
  deferrable initially deferred for each row execute function public.fin_alloc_batch_trg();

-- An order moving into or out of a "lost" state (cancelled with stock held, returned before sale)
-- changes which of its allocations are accounted for.
create or replace function public.fin_order_batches_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare bid uuid;
begin
  if new.status is not distinct from old.status then return null; end if;
  for bid in select distinct ia.batch_id from public.inventory_allocations ia
             join public.order_items oi on oi.id = ia.order_item_id where oi.order_id = new.id loop
    perform public.fin_sync_batch(bid, (now() at time zone 'Asia/Dhaka')::date);
  end loop;
  return null;
end $$;
create constraint trigger fin_order_batches_sync after update on public.orders
  deferrable initially deferred for each row execute function public.fin_order_batches_trg();

revoke execute on function public.fin_batches_trg() from public, anon, authenticated;
revoke execute on function public.fin_alloc_batch_trg() from public, anon, authenticated;
revoke execute on function public.fin_order_batches_trg() from public, anon, authenticated;
revoke execute on function public.fin_sync_batch(uuid,date) from public, anon, authenticated;
revoke execute on function public.fin_batch_accounted_units(uuid) from public, anon, authenticated;
revoke execute on function public.fin_order_has_sale(uuid) from public, anon, authenticated;

-- Baseline: today's unexplained difference per batch. Cost already taken by delivered orders that had
-- no allocations (seed data, costed from unit_cost_at_sale) is offset so it isn't counted twice.
insert into public.fin_stock_baseline (batch_id, units)
select b.id, b.purchase_quantity - coalesce(b.damaged_quantity,0) - b.remaining_quantity - public.fin_batch_accounted_units(b.id)
from public.inventory_batches b
where b.purchase_quantity - coalesce(b.damaged_quantity,0) - b.remaining_quantity - public.fin_batch_accounted_units(b.id) <> 0;

with fallback as (
  select oi.variant_id, sum(oi.quantity * coalesce(oi.unit_cost_at_sale,0)) as cost
  from public.order_items oi join public.orders o on o.id = oi.order_id
  where public.fin_order_has_sale(o.id)
    and not exists (select 1 from public.inventory_allocations ia join public.order_items x on x.id = ia.order_item_id where x.order_id = o.id)
  group by oi.variant_id
), target as (
  select distinct on (b.variant_id) b.variant_id, b.id as batch_id, sb.units * b.landed_unit_cost as cap
  from public.inventory_batches b join public.fin_stock_baseline sb on sb.batch_id = b.id
  where sb.units > 0
  order by b.variant_id, b.purchase_date, b.id
)
update public.fin_stock_baseline sb set offset_amount = least(f.cost, t.cap)
from fallback f join target t on t.variant_id = f.variant_id
where sb.batch_id = t.batch_id;

select public.fin_sync_batch(id, (now() at time zone 'Asia/Dhaka')::date) from public.inventory_batches;

-- ───────────────────────── 2. COD reconciliation ─────────────────────────
create table public.fin_cod_settlements (
  id uuid primary key default gen_random_uuid(),
  courier text not null check (char_length(courier) between 1 and 80),
  settled_on date not null,
  reference text check (char_length(reference) <= 80),
  deposit_account_id uuid not null references public.fin_accounts(id),
  collected numeric(14,2) not null check (collected >= 0),
  fee numeric(14,2) not null default 0 check (fee >= 0),
  written_off numeric(14,2) not null default 0 check (written_off >= 0),
  received numeric(14,2) not null check (received >= 0),
  notes text check (char_length(notes) <= 1000),
  entry_id uuid not null unique references public.fin_entries(id),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index fin_cod_settlements_courier_idx on public.fin_cod_settlements (courier, settled_on desc);

create table public.fin_cod_settlement_lines (
  id uuid primary key default gen_random_uuid(),
  settlement_id uuid not null references public.fin_cod_settlements(id) on delete cascade,
  order_id uuid not null references public.orders(id),
  expected numeric(14,2) not null check (expected > 0),
  collected numeric(14,2) not null check (collected >= 0),
  written_off numeric(14,2) not null default 0 check (written_off >= 0),
  check (collected + written_off <= expected),
  unique (settlement_id, order_id)
);
create index fin_cod_lines_order_idx on public.fin_cod_settlement_lines (order_id);

alter table public.fin_cod_settlements enable row level security;
alter table public.fin_cod_settlement_lines enable row level security;
create policy fin_cod_settlements_owner_read on public.fin_cod_settlements for select to authenticated using (public.is_admin());
create policy fin_cod_lines_owner_read on public.fin_cod_settlement_lines for select to authenticated using (public.is_admin());

-- Delivered COD orders with what the courier still owes. A settlement stops counting once its entry is reversed.
create or replace function public.fin_cod_orders() returns table (
  order_id uuid, order_no bigint, courier text, tracking_number text, customer_name text,
  total numeric, collected numeric, written_off numeric, outstanding numeric,
  delivered_on date, payment_status text
)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the owner can see finance data.'; end if;
  return query
  select o.id, o.order_no::bigint, o.courier, o.tracking_number, c.full_name,
    o.total, coalesce(x.collected,0), coalesce(x.written_off,0),
    o.total - coalesce(x.collected,0) - coalesce(x.written_off,0),
    coalesce((select max(ev.created_at) from public.order_events ev
              where ev.order_id = o.id and ev.summary ilike 'Delivered%'), o.updated_at)::timestamptz::date,
    o.payment_status
  from public.orders o
  left join public.customers c on c.id = o.customer_id
  left join (
    select l.order_id, sum(l.collected) as collected, sum(l.written_off) as written_off
    from public.fin_cod_settlement_lines l join public.fin_cod_settlements s on s.id = l.settlement_id
    where not exists (select 1 from public.fin_entries r where r.reverses_entry_id = s.entry_id)
    group by l.order_id
  ) x on x.order_id = o.id
  where o.status = 'delivered' and o.payment_method = 'cod';
end $$;

-- p: {"courier","settled_on","reference","deposit_account_id","fee","notes",
--     "lines":[{"order_id","collected","shortfall":"owed"|"write_off"}]}
create or replace function public.fin_record_cod_settlement(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_courier text := trim(coalesce(p ->> 'courier',''));
  v_date date;
  v_dep uuid := nullif(p ->> 'deposit_account_id','')::uuid;
  v_fee numeric := round(coalesce(nullif(p ->> 'fee','')::numeric,0),2);
  v_sid uuid := gen_random_uuid();
  v_entry uuid;
  ln jsonb; o record; out_amt numeric; got numeric; wo numeric;
  t_col numeric := 0; t_wo numeric := 0; n int := 0; v_recv numeric;
begin
  if not public.is_admin() then raise exception 'Only the owner can record COD settlements.'; end if;
  if v_courier = '' then raise exception 'Name the courier.'; end if;
  v_date := nullif(p ->> 'settled_on','')::date;
  if v_date is null then raise exception 'Choose the payout date.'; end if;
  if not exists (select 1 from public.fin_accounts where id = v_dep and is_active and subtype in ('bank','cash','mfs','gateway')) then
    raise exception 'Choose where the payout was deposited.';
  end if;
  if v_fee < 0 then raise exception 'The courier charge can''t be negative.'; end if;
  if jsonb_typeof(p -> 'lines') <> 'array' or jsonb_array_length(p -> 'lines') = 0 then
    raise exception 'Select at least one order.';
  end if;

  -- Entry header first (lines added after the settlement rows are validated).
  insert into public.fin_entries (kind, title, entry_date, amount, counterparty, reference, notes, created_by)
  values ('cod_settlement', 'COD settlement · ' || left(v_courier,60), v_date, 0, left(v_courier,120),
          nullif(trim(coalesce(p ->> 'reference','')),''), nullif(trim(coalesce(p ->> 'notes','')),''), auth.uid())
  returning id into v_entry;

  insert into public.fin_cod_settlements (id, courier, settled_on, reference, deposit_account_id, collected, fee, written_off,
    received, notes, entry_id, created_by)
  values (v_sid, v_courier, v_date, nullif(trim(coalesce(p ->> 'reference','')),''), v_dep, 0, v_fee, 0, 0,
    nullif(trim(coalesce(p ->> 'notes','')),''), v_entry, auth.uid());

  for ln in select * from jsonb_array_elements(p -> 'lines') loop
    select * into o from public.fin_cod_orders() f where f.order_id = (ln ->> 'order_id')::uuid;
    if not found then raise exception 'One of the orders is not a delivered cash-on-delivery order.'; end if;
    out_amt := o.outstanding;
    if out_amt <= 0 then raise exception 'Order #% is already settled.', o.order_no; end if;
    got := round(coalesce(nullif(ln ->> 'collected','')::numeric, -1),2);
    if got < 0 or got > out_amt then
      raise exception 'Order #%: collected must be between 0 and ৳%.', o.order_no, out_amt;
    end if;
    wo := case when ln ->> 'shortfall' = 'write_off' then out_amt - got else 0 end;
    if got = 0 and wo = 0 then raise exception 'Order #%: nothing collected. Leave it out, or write the amount off.', o.order_no; end if;

    insert into public.fin_cod_settlement_lines (settlement_id, order_id, expected, collected, written_off)
    values (v_sid, o.order_id, out_amt, got, wo);

    -- The courier collected it, so the order is paid; this moves it from receivable to COD clearing.
    if o.payment_status <> 'paid' then
      update public.orders set payment_status = 'paid', updated_at = now() where id = o.order_id;
    end if;
    t_col := t_col + got; t_wo := t_wo + wo; n := n + 1;
  end loop;

  v_recv := t_col - v_fee;
  if v_recv < 0 then raise exception 'The courier charge (৳%) is more than the cash collected (৳%).', v_fee, t_col; end if;

  update public.fin_cod_settlements set collected = t_col, written_off = t_wo, received = v_recv where id = v_sid;
  update public.fin_entries set amount = t_col + t_wo,
    title = left('COD settlement · ' || v_courier || ' · ' || n || case when n = 1 then ' order' else ' orders' end, 160)
  where id = v_entry;

  if v_recv > 0 then
    insert into public.fin_entry_lines (entry_id, account_id, debit, credit, memo) values (v_entry, v_dep, v_recv, 0, 'Payout received');
  end if;
  if v_fee > 0 then
    insert into public.fin_entry_lines (entry_id, account_id, debit, credit, memo)
    select v_entry, id, v_fee, 0, 'Courier charge' from public.fin_accounts where code = '6040';
  end if;
  if t_wo > 0 then
    insert into public.fin_entry_lines (entry_id, account_id, debit, credit, memo)
    select v_entry, id, t_wo, 0, 'COD shortfall written off' from public.fin_accounts where code = '8000';
  end if;
  insert into public.fin_entry_lines (entry_id, account_id, debit, credit, memo)
  select v_entry, id, 0, t_col + t_wo, 'Cleared from COD clearing' from public.fin_accounts where code = '1050';

  update public.fin_entries set status = 'posted', posted_by = auth.uid() where id = v_entry;
  return v_sid;
end $$;

revoke execute on function public.fin_cod_orders() from public, anon;
revoke execute on function public.fin_record_cod_settlement(jsonb) from public, anon;
grant execute on function public.fin_cod_orders() to authenticated;
grant execute on function public.fin_record_cod_settlement(jsonb) to authenticated;

-- Migration dated 2026-12-07 (migrations finance_ledger, finance_docs_bucket, finance_ledger_hardening). Kept here for reference.
-- MIROON Finance — Phase 1: one double-entry ledger that every finance screen reads from.
-- Orders and stock receipts post to it automatically (idempotent "sync to desired state"
-- delta entries); everything else is posted by the owner from the Finance screens.
-- Posted entries are immutable; corrections are reversal entries.

-- ───────────────────────── Chart of accounts ─────────────────────────
create table public.fin_accounts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[0-9]{4}$'),
  name text not null check (char_length(name) between 1 and 80),
  type text not null check (type in ('asset','liability','equity','income','expense')),
  subtype text not null check (subtype in (
    'bank','cash','mfs','gateway','cod_clearing','receivable','inventory','supplier_advance','other_asset',
    'payable','tax_payable','other_liability',
    'capital','drawings','opening','retained',
    'sales','delivery_income','contra_revenue','other_income',
    'cogs','expense','other_expense','tax_expense')),
  fin_group text check (fin_group in ('sales','cogs','operating','financial','government','other','tax')),
  description text,
  is_system boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.fin_accounts (code, name, type, subtype, fin_group, is_system, sort_order, description) values
  ('1000','Business bank account','asset','bank',null,true,10,'Main bank account. Bank-transfer order payments land here.'),
  ('1010','Cash in hand','asset','cash',null,true,20,'Cash held by the business.'),
  ('1020','bKash merchant','asset','mfs',null,true,30,'bKash order payments land here.'),
  ('1030','Nagad merchant','asset','mfs',null,true,40,'Nagad order payments land here.'),
  ('1040','Payment gateway','asset','gateway',null,true,50,'Card payments waiting for gateway payout.'),
  ('1050','COD clearing','asset','cod_clearing',null,true,60,'Cash collected by couriers and not yet settled to you.'),
  ('1100','Customer receivables','asset','receivable',null,true,70,'Delivered but unpaid orders. A negative balance is customer prepayments.'),
  ('1200','Inventory','asset','inventory',null,true,80,'Stock at landed cost (FIFO).'),
  ('1300','Supplier advances','asset','supplier_advance',null,true,90,'Money paid to suppliers before stock arrives.'),
  ('2000','Supplier payables','liability','payable',null,true,100,'Stock received and not yet paid for.'),
  ('2900','Other payables','liability','other_liability',null,true,190,null),
  ('3000','Owner capital','equity','capital',null,true,200,'Money the owner put into the business.'),
  ('3100','Owner withdrawals','equity','drawings',null,true,210,'Money the owner took out of the business.'),
  ('3200','Retained profit','equity','retained',null,true,220,null),
  ('3900','Opening balances','equity','opening',null,true,290,'Balancing side of opening balances entered when Finance started.'),
  ('4000','Gross sales','income','sales','sales',true,300,'Product value of delivered orders.'),
  ('4010','Delivery charges collected','income','delivery_income','sales',true,310,'Delivery fees charged to customers on delivered orders.'),
  ('4100','Discounts','income','contra_revenue','sales',true,320,'Discounts given on delivered orders.'),
  ('4110','Sales returns and refunds','income','contra_revenue','sales',true,330,'Returned orders and refunds on kept orders.'),
  ('4500','Other income','income','other_income','other',true,390,null),
  ('5000','Cost of goods sold','expense','cogs','cogs',true,400,'Landed cost of delivered items (FIFO).'),
  ('5010','Inventory loss and damage','expense','cogs','cogs',true,410,'Stock written off as damaged.'),
  ('5020','Other direct procurement costs','expense','cogs','cogs',true,420,'Only costs not already in a batch''s landed cost.'),
  ('6000','Marketing and advertising','expense','expense','operating',true,500,null),
  ('6010','Facebook ads','expense','expense','operating',true,510,null),
  ('6020','Content production','expense','expense','operating',true,520,null),
  ('6030','Packaging','expense','expense','operating',true,530,null),
  ('6040','Courier and delivery','expense','expense','operating',true,540,null),
  ('6050','Software and subscriptions','expense','expense','operating',true,550,null),
  ('6060','Domain and hosting','expense','expense','operating',true,560,null),
  ('6070','Internet and utilities','expense','expense','operating',true,570,null),
  ('6080','Rent','expense','expense','operating',true,580,null),
  ('6090','Staff payments','expense','expense','operating',true,590,null),
  ('6100','Office and operations','expense','expense','operating',true,600,null),
  ('7000','Bank charges','expense','expense','financial',true,700,null),
  ('7010','Payment gateway fees','expense','expense','financial',true,710,null),
  ('7020','Mobile banking charges','expense','expense','financial',true,720,'bKash and Nagad fees.'),
  ('7500','Trade license and government fees','expense','expense','government',true,750,null),
  ('7510','Audit and accounting fees','expense','expense','government',true,760,null),
  ('7520','VAT paid (not recoverable)','expense','expense','government',true,770,null),
  ('8000','Other expenses','expense','other_expense','other',true,800,null),
  ('8500','Income tax','expense','tax_expense','tax',true,850,'Income tax paid. Shown below profit before tax.');

-- ───────────────────────── Entries and lines ─────────────────────────
create table public.fin_entries (
  id uuid primary key default gen_random_uuid(),
  entry_no bigint generated always as identity (start with 1001) unique,
  kind text not null check (kind in (
    'order_sync','stock_sync','expense','other_income','supplier_payment','owner_capital',
    'owner_withdrawal','transfer','cod_settlement','tax_payment','opening_balance','adjustment','reversal')),
  title text not null check (char_length(title) between 1 and 160),
  entry_date date not null default (now() at time zone 'Asia/Dhaka')::date,
  status text not null default 'draft' check (status in ('draft','posted')),
  amount numeric(14,2) not null default 0 check (amount >= 0),
  source_type text not null default 'manual' check (source_type in ('manual','order','inventory_batch')),
  source_id uuid,
  order_id uuid references public.orders(id) on delete set null,
  supplier_id uuid references public.suppliers(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  counterparty text check (char_length(counterparty) <= 120),
  payment_method text check (char_length(payment_method) <= 40),
  reference text check (char_length(reference) <= 80),
  notes text check (char_length(notes) <= 2000),
  attachment_url text,
  reverses_entry_id uuid unique references public.fin_entries(id),
  reversal_reason text check (char_length(reversal_reason) <= 300),
  created_by uuid references auth.users(id) on delete set null,
  posted_by uuid references auth.users(id) on delete set null,
  posted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (source_type = 'manual' or source_id is not null)
);
create index fin_entries_date_idx on public.fin_entries (entry_date desc);
create index fin_entries_source_idx on public.fin_entries (source_type, source_id);
create index fin_entries_kind_idx on public.fin_entries (kind);

create table public.fin_entry_lines (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.fin_entries(id) on delete cascade,
  account_id uuid not null references public.fin_accounts(id),
  debit numeric(14,2) not null default 0 check (debit >= 0),
  credit numeric(14,2) not null default 0 check (credit >= 0),
  memo text check (char_length(memo) <= 200),
  check ((debit = 0) <> (credit = 0))
);
create index fin_entry_lines_entry_idx on public.fin_entry_lines (entry_id);
create index fin_entry_lines_account_idx on public.fin_entry_lines (account_id);

-- Posted entries must balance and have lines.
create or replace function public.fin_assert_balanced(p_entry uuid) returns void
language plpgsql as $$
declare d numeric; c numeric; n int; st text;
begin
  select status into st from public.fin_entries where id = p_entry;
  if st is distinct from 'posted' then return; end if;
  select coalesce(sum(debit),0), coalesce(sum(credit),0), count(*) into d, c, n
    from public.fin_entry_lines where entry_id = p_entry;
  if n < 2 or d <> c or d = 0 then
    raise exception 'Ledger entry % is not balanced (debits %, credits %).', p_entry, d, c;
  end if;
end $$;

create or replace function public.fin_lines_balance_trg() returns trigger
language plpgsql as $$
begin
  perform public.fin_assert_balanced(coalesce(new.entry_id, old.entry_id));
  return null;
end $$;
create constraint trigger fin_lines_balanced after insert or update or delete on public.fin_entry_lines
  deferrable initially deferred for each row execute function public.fin_lines_balance_trg();

create or replace function public.fin_entries_balance_trg() returns trigger
language plpgsql as $$
begin
  perform public.fin_assert_balanced(new.id);
  return null;
end $$;
create constraint trigger fin_entries_balanced after insert or update on public.fin_entries
  deferrable initially deferred for each row execute function public.fin_entries_balance_trg();

-- Posted entries and their lines can't change or disappear.
create or replace function public.fin_entries_guard() returns trigger
language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if old.status = 'posted' then raise exception 'Posted ledger entries can''t be deleted. Reverse it instead.'; end if;
    return old;
  end if;
  if old.status = 'posted' then raise exception 'Posted ledger entries can''t be edited. Reverse it instead.'; end if;
  if new.status = 'posted' and old.status = 'draft' then
    new.posted_at := coalesce(new.posted_at, now());
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger fin_entries_guard before update or delete on public.fin_entries
  for each row execute function public.fin_entries_guard();

create or replace function public.fin_lines_guard() returns trigger
language plpgsql as $$
declare st text;
begin
  select status into st from public.fin_entries where id = coalesce(new.entry_id, old.entry_id);
  if st = 'posted' then raise exception 'Lines of a posted ledger entry can''t change.'; end if;
  return coalesce(new, old);
end $$;
create trigger fin_lines_guard before insert or update or delete on public.fin_entry_lines
  for each row execute function public.fin_lines_guard();

-- ───────────────────────── Delta posting helper ─────────────────────────
-- p_desired: {"<account code>": signed amount, debit positive}. Posts only the difference
-- between what the source should have in the ledger and what it already has.
create or replace function public.fin_post_delta(
  p_kind text, p_title text, p_source_type text, p_source_id uuid, p_date date,
  p_desired jsonb, p_order uuid default null, p_supplier uuid default null, p_customer uuid default null,
  p_method text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_rows jsonb;
  v_entry uuid;
  v_total numeric := 0;
begin
  select jsonb_agg(jsonb_build_object('account_id', x.account_id, 'amt', x.amt)), sum(greatest(x.amt,0))
    into v_rows, v_total
  from (
    select a.id as account_id, round(coalesce(d.want,0) - coalesce(p.have,0), 2) as amt
    from public.fin_accounts a
    left join (select key as code, value::numeric as want from jsonb_each_text(p_desired)) d on d.code = a.code
    left join (
      select l.account_id, sum(l.debit - l.credit) as have
      from public.fin_entry_lines l join public.fin_entries e on e.id = l.entry_id
      where e.status = 'posted' and e.source_type = p_source_type and e.source_id = p_source_id
      group by l.account_id
    ) p on p.account_id = a.id
    where d.code is not null or p.account_id is not null
  ) x
  where abs(x.amt) >= 0.005;

  if v_rows is null then return null; end if;

  insert into public.fin_entries (kind, title, entry_date, status, amount, source_type, source_id, order_id, supplier_id, customer_id, payment_method)
  values (p_kind, left(p_title,160), coalesce(p_date, (now() at time zone 'Asia/Dhaka')::date), 'draft', coalesce(v_total,0),
          p_source_type, p_source_id, p_order, p_supplier, p_customer, p_method)
  returning id into v_entry;

  insert into public.fin_entry_lines (entry_id, account_id, debit, credit)
  select v_entry, r.account_id, greatest(r.amt,0), greatest(-r.amt,0)
  from jsonb_to_recordset(v_rows) as r(account_id uuid, amt numeric);

  update public.fin_entries set status = 'posted' where id = v_entry;
  return v_entry;
end $$;

create or replace function public.fin_method_account(p_method text, p_for_refund boolean default false) returns text
language sql immutable as $$
  select case
    when p_method is null then '1010'
    when lower(p_method) like '%bkash%' then '1020'
    when lower(p_method) like '%nagad%' then '1030'
    when lower(p_method) like '%card%' or lower(p_method) like '%gateway%' then '1040'
    when lower(p_method) like '%bank%' then '1000'
    when lower(p_method) = 'cod' then case when p_for_refund then '1010' else '1050' end
    else '1010'
  end
$$;

-- ───────────────────────── Order → ledger ─────────────────────────
create or replace function public.fin_sync_order(p_order uuid, p_date date default null) returns void
language plpgsql security definer set search_path = public as $$
declare
  o record;
  had_sale boolean;
  s boolean; r boolean; paid boolean;
  v_cost numeric := 0;
  v_refund numeric := 0;
  d jsonb := '{}'::jsonb;
  bal numeric := 0;
  k text; v numeric;
  label text;
begin
  select * into o from public.orders where id = p_order;
  if not found then return; end if;

  select exists (
    select 1 from public.fin_entry_lines l
    join public.fin_entries e on e.id = l.entry_id
    join public.fin_accounts a on a.id = l.account_id
    where e.status = 'posted' and e.source_type = 'order' and e.source_id = p_order and a.code = '4000'
    group by e.source_id having sum(l.credit - l.debit) <> 0
  ) into had_sale;

  s := o.status = 'delivered' or (o.status = 'returned' and had_sale);
  r := o.status = 'returned' and s;
  paid := o.payment_status in ('paid','refunded');
  v_refund := case when o.refunded_at is not null then coalesce(o.refund_amount,0) else 0 end;

  if s then
    select coalesce(sum(ia.quantity * b.landed_unit_cost),0) into v_cost
      from public.inventory_allocations ia
      join public.order_items oi on oi.id = ia.order_item_id
      join public.inventory_batches b on b.id = ia.batch_id
      where oi.order_id = p_order;
    if v_cost = 0 and o.status = 'delivered'
       and not exists (select 1 from public.inventory_allocations ia join public.order_items oi on oi.id = ia.order_item_id where oi.order_id = p_order) then
      select coalesce(sum(quantity * coalesce(unit_cost_at_sale,0)),0) into v_cost from public.order_items where order_id = p_order;
    end if;

    d := d || jsonb_build_object('4000', -o.subtotal, '4010', -coalesce(o.shipping_fee,0), '4100', coalesce(o.discount,0));
    if v_cost <> 0 then d := d || jsonb_build_object('5000', v_cost, '1200', -v_cost); end if;
    if r then
      d := d || jsonb_build_object('4110', o.total);
    elsif v_refund > 0 then
      d := d || jsonb_build_object('4110', v_refund);
    end if;
  end if;

  if paid then
    k := public.fin_method_account(o.payment_method);
    d := d || jsonb_build_object(k, coalesce((d ->> k)::numeric,0) + o.total);
  end if;
  if v_refund > 0 then
    k := public.fin_method_account(coalesce(o.refund_method, o.payment_method), true);
    d := d || jsonb_build_object(k, coalesce((d ->> k)::numeric,0) - v_refund);
  end if;

  for k, v in select key, value::numeric from jsonb_each_text(d) loop bal := bal + v; end loop;
  if bal <> 0 then d := d || jsonb_build_object('1100', -bal); end if;

  label := 'Order #' || o.order_no || ' · ' ||
    case when r then 'returned' when s then 'delivered' when o.status = 'cancelled' then 'cancelled' else o.status end ||
    case when v_refund > 0 then ', refunded' when paid then ', paid' else '' end;

  perform public.fin_post_delta('order_sync', label, 'order', p_order, p_date, d, p_order, null, o.customer_id, o.payment_method);
end $$;

create or replace function public.fin_orders_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.fin_sync_order(coalesce(new.id, old.id));
  return null;
end $$;
create trigger fin_orders_sync after insert or update on public.orders
  for each row execute function public.fin_orders_trg();

create or replace function public.fin_order_items_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform public.fin_sync_order(coalesce(new.order_id, old.order_id));
  return null;
end $$;
create trigger fin_order_items_sync after insert or update or delete on public.order_items
  for each row execute function public.fin_order_items_trg();

create or replace function public.fin_allocations_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_order uuid;
begin
  select order_id into v_order from public.order_items where id = coalesce(new.order_item_id, old.order_item_id);
  if v_order is not null then perform public.fin_sync_order(v_order); end if;
  return null;
end $$;
create trigger fin_allocations_sync after insert or update or delete on public.inventory_allocations
  for each row execute function public.fin_allocations_trg();

-- ───────────────────────── Stock receipts → ledger ─────────────────────────
create or replace function public.fin_sync_batch(p_batch uuid, p_date date default null) returns void
language plpgsql security definer set search_path = public as $$
declare b record; v_total numeric; v_damaged numeric; label text;
begin
  select ib.*, pv.sku_code, s.name as supplier_name into b
    from public.inventory_batches ib
    left join public.product_variants pv on pv.id = ib.variant_id
    left join public.suppliers s on s.id = ib.supplier_id
    where ib.id = p_batch;
  if not found then return; end if;
  v_total := round(b.purchase_quantity * b.landed_unit_cost, 2);
  v_damaged := round(coalesce(b.damaged_quantity,0) * b.landed_unit_cost, 2);
  label := 'Stock received · ' || coalesce(b.sku_code,'item') || ' × ' || b.purchase_quantity ||
           coalesce(' from ' || b.supplier_name, '');
  perform public.fin_post_delta('stock_sync', label, 'inventory_batch', p_batch, coalesce(p_date, b.purchase_date),
    jsonb_build_object('1200', v_total - v_damaged, '5010', v_damaged, '2000', -v_total),
    null, b.supplier_id, null, null);
end $$;

create or replace function public.fin_batches_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.purchase_quantity = old.purchase_quantity and new.landed_unit_cost = old.landed_unit_cost
     and coalesce(new.damaged_quantity,0) = coalesce(old.damaged_quantity,0) then
    return null;
  end if;
  perform public.fin_sync_batch(new.id, case when tg_op = 'UPDATE' then (now() at time zone 'Asia/Dhaka')::date end);
  return null;
end $$;
create trigger fin_batches_sync after insert or update on public.inventory_batches
  for each row execute function public.fin_batches_trg();

-- ───────────────────────── Manual entries (owner) ─────────────────────────
-- Saves a manual entry with its lines in one transaction. p_lines: [{"account_id","debit","credit","memo"}].
create or replace function public.fin_save_entry(p_id uuid, p_header jsonb, p_lines jsonb, p_post boolean)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_status text; v_source text; ln jsonb; v_amount numeric;
begin
  if not public.is_admin() then raise exception 'Only the owner can record finance entries.'; end if;
  if (p_header ->> 'kind') in ('order_sync','stock_sync','reversal') then raise exception 'That entry type is created automatically.'; end if;

  select coalesce(sum((l ->> 'debit')::numeric),0) into v_amount from jsonb_array_elements(p_lines) l;

  if p_id is null then
    insert into public.fin_entries (kind, title, entry_date, amount, supplier_id, customer_id, order_id, counterparty,
      payment_method, reference, notes, attachment_url, created_by)
    values (p_header ->> 'kind', p_header ->> 'title', (p_header ->> 'entry_date')::date, v_amount,
      nullif(p_header ->> 'supplier_id','')::uuid, nullif(p_header ->> 'customer_id','')::uuid, nullif(p_header ->> 'order_id','')::uuid,
      nullif(p_header ->> 'counterparty',''), nullif(p_header ->> 'payment_method',''), nullif(p_header ->> 'reference',''),
      nullif(p_header ->> 'notes',''), nullif(p_header ->> 'attachment_url',''), auth.uid())
    returning id into v_id;
  else
    select status, source_type into v_status, v_source from public.fin_entries where id = p_id;
    if v_status is null then raise exception 'Entry not found.'; end if;
    if v_status <> 'draft' or v_source <> 'manual' then raise exception 'Only manual drafts can be edited.'; end if;
    update public.fin_entries set kind = p_header ->> 'kind', title = p_header ->> 'title',
      entry_date = (p_header ->> 'entry_date')::date, amount = v_amount,
      supplier_id = nullif(p_header ->> 'supplier_id','')::uuid, customer_id = nullif(p_header ->> 'customer_id','')::uuid,
      order_id = nullif(p_header ->> 'order_id','')::uuid, counterparty = nullif(p_header ->> 'counterparty',''),
      payment_method = nullif(p_header ->> 'payment_method',''), reference = nullif(p_header ->> 'reference',''),
      notes = nullif(p_header ->> 'notes',''), attachment_url = nullif(p_header ->> 'attachment_url','')
    where id = p_id;
    delete from public.fin_entry_lines where entry_id = p_id;
    v_id := p_id;
  end if;

  for ln in select * from jsonb_array_elements(p_lines) loop
    insert into public.fin_entry_lines (entry_id, account_id, debit, credit, memo)
    values (v_id, (ln ->> 'account_id')::uuid, round(coalesce((ln ->> 'debit')::numeric,0),2),
            round(coalesce((ln ->> 'credit')::numeric,0),2), nullif(ln ->> 'memo',''));
  end loop;

  if p_post then
    update public.fin_entries set status = 'posted', posted_by = auth.uid() where id = v_id;
  end if;
  return v_id;
end $$;

create or replace function public.fin_reverse_entry(p_id uuid, p_reason text) returns uuid
language plpgsql security definer set search_path = public as $$
declare e record; v_new uuid;
begin
  if not public.is_admin() then raise exception 'Only the owner can reverse finance entries.'; end if;
  if coalesce(trim(p_reason),'') = '' then raise exception 'Give a reason for the reversal.'; end if;
  select * into e from public.fin_entries where id = p_id;
  if not found then raise exception 'Entry not found.'; end if;
  if e.status <> 'posted' then raise exception 'Only posted entries can be reversed. Delete the draft instead.'; end if;
  if e.source_type <> 'manual' then raise exception 'Automatic entries follow their order or stock record. Change the source instead.'; end if;
  if e.kind = 'reversal' then raise exception 'A reversal can''t be reversed. Record a new entry instead.'; end if;
  if exists (select 1 from public.fin_entries where reverses_entry_id = p_id) then raise exception 'This entry is already reversed.'; end if;

  insert into public.fin_entries (kind, title, entry_date, amount, supplier_id, customer_id, order_id, counterparty,
    payment_method, reference, reverses_entry_id, reversal_reason, created_by)
  values ('reversal', left('Reversal of TXN-' || e.entry_no || ' · ' || e.title, 160), (now() at time zone 'Asia/Dhaka')::date,
    e.amount, e.supplier_id, e.customer_id, e.order_id, e.counterparty, e.payment_method, e.reference, p_id, trim(p_reason), auth.uid())
  returning id into v_new;

  insert into public.fin_entry_lines (entry_id, account_id, debit, credit, memo)
  select v_new, account_id, credit, debit, memo from public.fin_entry_lines where entry_id = p_id;

  update public.fin_entries set status = 'posted', posted_by = auth.uid() where id = v_new;
  return v_new;
end $$;

-- ───────────────────────── Access ─────────────────────────
alter table public.fin_accounts enable row level security;
alter table public.fin_entries enable row level security;
alter table public.fin_entry_lines enable row level security;

create policy fin_accounts_owner_all on public.fin_accounts for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy fin_entries_owner_read on public.fin_entries for select to authenticated using (public.is_admin());
create policy fin_entries_owner_delete_draft on public.fin_entries for delete to authenticated using (public.is_admin() and status = 'draft' and source_type = 'manual');
create policy fin_lines_owner_read on public.fin_entry_lines for select to authenticated using (public.is_admin());

revoke execute on function public.fin_post_delta(text,text,text,uuid,date,jsonb,uuid,uuid,uuid,text) from public, anon, authenticated;
revoke execute on function public.fin_sync_order(uuid,date) from public, anon, authenticated;
revoke execute on function public.fin_sync_batch(uuid,date) from public, anon, authenticated;
revoke execute on function public.fin_save_entry(uuid,jsonb,jsonb,boolean) from public, anon;
revoke execute on function public.fin_reverse_entry(uuid,text) from public, anon;
grant execute on function public.fin_save_entry(uuid,jsonb,jsonb,boolean) to authenticated;
grant execute on function public.fin_reverse_entry(uuid,text) to authenticated;

-- ───────────────────────── Backfill existing records ─────────────────────────
select public.fin_sync_batch(id, purchase_date) from public.inventory_batches;
select public.fin_sync_order(id, (coalesce(updated_at, placed_at) at time zone 'Asia/Dhaka')::date) from public.orders;

-- ───────────────────────── Receipts bucket (private, owner-only) ─────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('finance-docs', 'finance-docs', false, 10485760, array['image/jpeg','image/png','image/webp','image/heic','application/pdf'])
on conflict (id) do nothing;
create policy "finance docs owner read" on storage.objects for select to authenticated using (bucket_id = 'finance-docs' and public.is_admin());
create policy "finance docs owner upload" on storage.objects for insert to authenticated with check (bucket_id = 'finance-docs' and public.is_admin());
create policy "finance docs owner delete" on storage.objects for delete to authenticated using (bucket_id = 'finance-docs' and public.is_admin());

-- ───────────────────────── Hardening ─────────────────────────
revoke execute on function public.fin_orders_trg() from public, anon, authenticated;
revoke execute on function public.fin_order_items_trg() from public, anon, authenticated;
revoke execute on function public.fin_allocations_trg() from public, anon, authenticated;
revoke execute on function public.fin_batches_trg() from public, anon, authenticated;
alter function public.fin_assert_balanced(uuid) set search_path = public;
alter function public.fin_lines_balance_trg() set search_path = public;
alter function public.fin_entries_balance_trg() set search_path = public;
alter function public.fin_entries_guard() set search_path = public;
alter function public.fin_lines_guard() set search_path = public;
alter function public.fin_method_account(text, boolean) set search_path = public;

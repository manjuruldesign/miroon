-- Online payments through SSLCommerz.
-- The website server talks to SSLCommerz and writes results through the security-definer functions
-- below. Gateway-side calls (IPN, browser returns) carry no user session, so they prove they come
-- from our server with a shared secret derived from the SSLCommerz credentials; only its SHA-256
-- hash is stored, and only the owner can set it.

-- ───────── Checkout accepts the "online" method ─────────
do $$
declare d text;
begin
  d := pg_get_functiondef('public.place_customer_order(jsonb,text,text,text,text,text,text,integer,text,integer,text)'::regprocedure);
  if position($q$'card', 'online'$q$ in d) = 0 then
    d := replace(d, $q$('cod', 'bkash', 'nagad', 'card')$q$, $q$('cod', 'bkash', 'nagad', 'card', 'online')$q$);
    execute d;
  end if;
end $$;

-- Money paid through SSLCommerz lands in the payment gateway account until SSLCommerz settles to the bank.
create or replace function public.fin_method_account(p_method text, p_for_refund boolean default false)
returns text language sql immutable set search_path = public as $$
  select case
    when p_method is null then '1010'
    when lower(p_method) in ('online', 'sslcommerz') then '1040'
    when lower(p_method) like '%bkash%' then '1020'
    when lower(p_method) like '%nagad%' then '1030'
    when lower(p_method) like '%card%' or lower(p_method) like '%gateway%' then '1040'
    when lower(p_method) like '%bank%' then '1000'
    when lower(p_method) = 'cod' then case when p_for_refund then '1010' else '1050' end
    else '1010'
  end
$$;

alter table public.fin_entries drop constraint fin_entries_kind_check;
alter table public.fin_entries add constraint fin_entries_kind_check check (kind = any (array[
  'order_sync','stock_sync','expense','other_income','supplier_payment','owner_capital','owner_withdrawal','transfer',
  'cod_settlement','tax_payment','tax_assessment','vat_return','opening_balance','adjustment','reversal','gateway_fee']));
alter table public.fin_entries drop constraint fin_entries_source_type_check;
alter table public.fin_entries add constraint fin_entries_source_type_check check (source_type = any (array['manual','order','inventory_batch','vat_return','payment']));

-- ───────── Tables ─────────
create table if not exists public.payment_gateway_link (
  id smallint primary key default 1 check (id = 1),
  secret_hash text not null,
  mode text not null check (mode in ('sandbox', 'live')),
  store_id text not null,
  linked_by uuid default auth.uid(),
  linked_at timestamptz not null default now()
);
alter table public.payment_gateway_link enable row level security;
create policy owner_read on public.payment_gateway_link for select to authenticated using (public.is_admin());

create table if not exists public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  provider text not null default 'sslcommerz',
  mode text not null check (mode in ('sandbox', 'live')),
  tran_id text not null unique,
  amount numeric(12,2) not null check (amount > 0),
  currency text not null default 'BDT',
  status text not null default 'initiated' check (status in
    ('initiated','redirected','paid','risk_review','amount_mismatch','failed','cancelled','expired','unattempted','init_failed','rejected')),
  session_key text,
  failure_reason text,
  val_id text,
  bank_tran_id text,
  card_type text,
  card_brand text,
  card_issuer text,
  card_no text,
  paid_amount numeric(12,2),
  store_amount numeric(12,2),
  fee numeric(12,2),
  risk_level text,
  risk_title text,
  refunded_amount numeric(12,2) not null default 0,
  initiated_by uuid default auth.uid(),
  initiated_at timestamptz not null default now(),
  validated_at timestamptz,
  updated_at timestamptz not null default now()
);
create index if not exists payment_transactions_order on public.payment_transactions (order_id, initiated_at desc);
alter table public.payment_transactions enable row level security;
create policy staff_read on public.payment_transactions for select to authenticated using (public.is_staff());
create policy customer_read on public.payment_transactions for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id and o.customer_id = auth.uid()));

create table if not exists public.payment_events (
  id bigint generated always as identity primary key,
  payment_id uuid references public.payment_transactions(id) on delete cascade,
  source text not null check (source in ('init','ipn','return','recheck','review','refund')),
  status text,
  note text,
  data jsonb,
  created_at timestamptz not null default now()
);
create index if not exists payment_events_payment on public.payment_events (payment_id, created_at);
alter table public.payment_events enable row level security;
create policy staff_read on public.payment_events for select to authenticated using (public.is_staff());

create table if not exists public.payment_refunds (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payment_transactions(id) on delete restrict,
  amount numeric(12,2) not null check (amount > 0),
  remarks text,
  refund_ref_id text,
  status text not null check (status in ('processing', 'refunded', 'failed')),
  error text,
  requested_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.payment_refunds enable row level security;
create policy staff_read on public.payment_refunds for select to authenticated using (public.is_staff());

-- ───────── Secret ─────────
create or replace function public.payment_check_secret(p_secret text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.payment_gateway_link where secret_hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex'))
$$;
revoke all on function public.payment_check_secret(text) from public, anon, authenticated;

create or replace function public.payment_link_gateway(p_hash text, p_mode text, p_store_id text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only the owner can connect the payment gateway'; end if;
  if p_hash !~ '^[0-9a-f]{64}$' or p_mode not in ('sandbox', 'live') or coalesce(p_store_id, '') = '' then raise exception 'Bad input'; end if;
  insert into public.payment_gateway_link (id, secret_hash, mode, store_id, linked_by, linked_at)
  values (1, p_hash, p_mode, left(p_store_id, 60), auth.uid(), now())
  on conflict (id) do update set secret_hash = excluded.secret_hash, mode = excluded.mode, store_id = excluded.store_id, linked_by = excluded.linked_by, linked_at = now();
end $$;

-- ───────── Start a payment ─────────
-- The customer who owns the order, or staff (to send a payment link), opens a new attempt.
create or replace function public.payment_begin(p_secret text, p_order uuid, p_mode text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  o record; c record; v_id uuid; v_tran text; v_try int;
begin
  if not public.payment_check_secret(p_secret) then raise exception 'Online payment isn''t connected yet'; end if;
  select * into o from public.orders where id = p_order for update;
  if not found then raise exception 'Order not found'; end if;
  if auth.uid() is null or (o.customer_id is distinct from auth.uid() and not public.is_staff()) then raise exception 'Not your order'; end if;
  if o.status in ('cancelled', 'returned', 'delivered') then raise exception 'This order can''t be paid online'; end if;
  if o.payment_status in ('paid', 'refunded') then raise exception 'This order is already paid'; end if;
  if exists (select 1 from public.payment_transactions where order_id = p_order and status in ('paid', 'risk_review', 'amount_mismatch')) then
    raise exception 'A payment for this order is already being checked';
  end if;
  if coalesce(o.total, 0) < 10 then raise exception 'Online payments start at ৳10'; end if;

  select count(*) + 1 into v_try from public.payment_transactions where order_id = p_order;
  v_tran := 'MQ' || o.order_no || '-' || v_try || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 4));

  insert into public.payment_transactions (order_id, mode, tran_id, amount, status)
  values (p_order, p_mode, v_tran, o.total, 'initiated') returning id into v_id;
  insert into public.payment_events (payment_id, source, status, note) values (v_id, 'init', 'initiated', 'Attempt ' || v_try);

  if o.payment_method is distinct from 'online' then
    update public.orders set payment_method = 'online', updated_at = now() where id = p_order;
  end if;

  select full_name, phone, email, address into c from public.customers where id = o.customer_id;
  return jsonb_build_object(
    'payment_id', v_id, 'tran_id', v_tran, 'amount', o.total, 'order_no', o.order_no,
    'name', coalesce(c.full_name, 'MIROON customer'), 'phone', coalesce(c.phone, ''), 'email', coalesce(c.email, ''),
    'address', coalesce(o.shipping_address, c.address, ''), 'zone', o.delivery_zone,
    'items', (select coalesce(sum(quantity), 0) from public.order_items where order_id = p_order),
    'product_names', (select string_agg(distinct p.name, ', ') from public.order_items oi
                        join public.product_variants v on v.id = oi.variant_id join public.products p on p.id = v.product_id
                        where oi.order_id = p_order));
end $$;
revoke all on function public.payment_begin(text, uuid, text) from public, anon;
grant execute on function public.payment_begin(text, uuid, text) to authenticated;

-- Session created (or not) at SSLCommerz.
create or replace function public.payment_session(p_secret text, p_tran_id text, p_session_key text, p_error text)
returns void language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.payment_check_secret(p_secret) then raise exception 'Forbidden'; end if;
  update public.payment_transactions
     set session_key = nullif(p_session_key, ''),
         status = case when coalesce(p_error, '') = '' then 'redirected' else 'init_failed' end,
         failure_reason = nullif(left(p_error, 300), ''),
         updated_at = now()
   where tran_id = p_tran_id and status = 'initiated'
  returning id into v_id;
  if v_id is not null then
    insert into public.payment_events (payment_id, source, status, note)
    values (v_id, 'init', case when coalesce(p_error, '') = '' then 'redirected' else 'init_failed' end, nullif(left(p_error, 300), ''));
  end if;
end $$;
revoke all on function public.payment_session(text, text, text, text) from public;
grant execute on function public.payment_session(text, text, text, text) to anon, authenticated;

-- ───────── Apply a gateway result ─────────
-- p is what our server got back from SSLCommerz's validation or query API (never the raw browser post).
create or replace function public.payment_apply(p_secret text, p_source text, p jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  t record; o record;
  v_status text := upper(coalesce(p ->> 'status', ''));
  v_amount numeric := nullif(p ->> 'amount', '')::numeric;
  v_store numeric := nullif(p ->> 'store_amount', '')::numeric;
  v_currency text := upper(coalesce(nullif(p ->> 'currency_type', ''), nullif(p ->> 'currency', ''), ''));
  v_risk text := coalesce(p ->> 'risk_level', '0');
  v_new text; v_fee numeric;
begin
  if not public.payment_check_secret(p_secret) then raise exception 'Forbidden'; end if;
  if p_source not in ('ipn', 'return', 'recheck') then raise exception 'Bad source'; end if;
  select * into t from public.payment_transactions where tran_id = p ->> 'tran_id' for update;
  if not found then raise exception 'Unknown transaction'; end if;
  select * into o from public.orders where id = t.order_id for update;

  insert into public.payment_events (payment_id, source, status, data)
  values (t.id, p_source, v_status, p - 'store_passwd' - 'verify_sign' - 'verify_key');

  -- Settled results never move backwards.
  if t.status in ('paid', 'rejected') then
    return jsonb_build_object('status', t.status, 'order_id', t.order_id, 'order_no', o.order_no, 'changed', false);
  end if;

  if v_status in ('VALID', 'VALIDATED') then
    if v_currency <> 'BDT' or v_amount is null or abs(v_amount - t.amount) > 0.5 then
      v_new := 'amount_mismatch';
    elsif v_risk = '1' then
      v_new := 'risk_review';
    else
      v_new := 'paid';
    end if;
  elsif v_status = 'FAILED' then v_new := 'failed';
  elsif v_status = 'CANCELLED' then v_new := 'cancelled';
  elsif v_status = 'EXPIRED' then v_new := 'expired';
  elsif v_status = 'UNATTEMPTED' then v_new := 'unattempted';
  else
    return jsonb_build_object('status', t.status, 'order_id', t.order_id, 'order_no', o.order_no, 'changed', false);
  end if;

  v_fee := case when v_amount is not null and v_store is not null then greatest(round(v_amount - v_store, 2), 0) end;
  update public.payment_transactions set
    status = v_new,
    val_id = coalesce(nullif(p ->> 'val_id', ''), val_id),
    bank_tran_id = coalesce(nullif(p ->> 'bank_tran_id', ''), bank_tran_id),
    card_type = coalesce(nullif(p ->> 'card_type', ''), card_type),
    card_brand = coalesce(nullif(p ->> 'card_brand', ''), card_brand),
    card_issuer = coalesce(nullif(p ->> 'card_issuer', ''), card_issuer),
    card_no = coalesce(nullif(left(p ->> 'card_no', 30), ''), card_no),
    paid_amount = coalesce(v_amount, paid_amount),
    store_amount = coalesce(v_store, store_amount),
    fee = coalesce(v_fee, fee),
    risk_level = coalesce(nullif(p ->> 'risk_level', ''), risk_level),
    risk_title = coalesce(nullif(left(p ->> 'risk_title', 120), ''), risk_title),
    failure_reason = case when v_new in ('failed','cancelled','expired','unattempted') then nullif(left(coalesce(p ->> 'error', p ->> 'failedreason', ''), 300), '') else failure_reason end,
    validated_at = case when v_new in ('paid','risk_review','amount_mismatch') then now() else validated_at end,
    updated_at = now()
  where id = t.id;

  if v_new = 'paid' then
    perform public.payment_settle(t.id);
  elsif v_new in ('risk_review', 'amount_mismatch') then
    update public.orders set payment_status = 'pending', updated_at = now() where id = o.id and payment_status not in ('paid', 'refunded');
    insert into public.order_events (order_id, kind, summary)
    values (o.id, 'payment', case when v_new = 'risk_review' then 'Online payment received but flagged by SSLCommerz for review' else 'Online payment amount doesn''t match the order; check before shipping' end);
  elsif v_new = 'failed' then
    update public.orders set payment_status = 'failed', updated_at = now() where id = o.id and payment_status in ('unpaid', 'pending');
    insert into public.order_events (order_id, kind, summary) values (o.id, 'payment', 'Online payment failed');
  end if;

  return jsonb_build_object('status', v_new, 'order_id', o.id, 'order_no', o.order_no, 'changed', true);
end $$;
revoke all on function public.payment_apply(text, text, jsonb) from public;
grant execute on function public.payment_apply(text, text, jsonb) to anon, authenticated;

-- Marks the order paid and books the gateway fee. Internal.
create or replace function public.payment_settle(p_payment uuid)
returns void language plpgsql security definer set search_path = public as $$
declare t record; o record;
begin
  select * into t from public.payment_transactions where id = p_payment;
  select * into o from public.orders where id = t.order_id;
  update public.payment_transactions set status = 'paid', updated_at = now() where id = p_payment;
  update public.orders set payment_status = 'paid', payment_method = 'online', updated_at = now() where id = o.id;
  insert into public.order_events (order_id, kind, summary, detail)
  values (o.id, 'payment', 'Paid online · ৳' || to_char(coalesce(t.paid_amount, t.amount), 'FM999,999,990.00') || ' via ' || coalesce(nullif(t.card_type, ''), 'SSLCommerz'),
          'Transaction ' || t.tran_id || coalesce(' · bank ref ' || t.bank_tran_id, ''));
  if coalesce(t.fee, 0) > 0 then
    perform public.fin_post_delta('gateway_fee', 'SSLCommerz fee · Order #' || o.order_no, 'payment', t.id, null,
      jsonb_build_object('7010', t.fee, '1040', -t.fee), o.id, null, o.customer_id, 'online');
  end if;
end $$;
revoke all on function public.payment_settle(uuid) from public, anon, authenticated;

-- Owner decision on a payment SSLCommerz flagged, or one whose amount didn't match.
create or replace function public.payment_review(p_payment uuid, p_approve boolean, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare t record;
begin
  if not public.is_admin() then raise exception 'Only the owner can review payments'; end if;
  select * into t from public.payment_transactions where id = p_payment for update;
  if not found or t.status not in ('risk_review', 'amount_mismatch') then raise exception 'Nothing to review'; end if;
  insert into public.payment_events (payment_id, source, status, note) values (t.id, 'review', case when p_approve then 'approved' else 'rejected' end, left(p_note, 300));
  if p_approve then
    perform public.payment_settle(t.id);
  else
    update public.payment_transactions set status = 'rejected', failure_reason = left(p_note, 300), updated_at = now() where id = t.id;
    update public.orders set payment_status = 'unpaid', updated_at = now() where id = t.order_id and payment_status = 'pending';
    insert into public.order_events (order_id, kind, summary, detail) values (t.order_id, 'payment', 'Online payment rejected after review', left(p_note, 300));
  end if;
end $$;
revoke all on function public.payment_review(uuid, boolean, text) from public, anon;
grant execute on function public.payment_review(uuid, boolean, text) to authenticated;

-- Refund accepted (or refused) by SSLCommerz. Accepted refunds update the order, which posts the ledger.
create or replace function public.payment_record_refund(p_payment uuid, p_amount numeric, p_remarks text, p_ref text, p_ok boolean, p_error text)
returns void language plpgsql security definer set search_path = public as $$
declare t record; v_total numeric;
begin
  if not public.is_admin() then raise exception 'Only the owner can refund payments'; end if;
  select * into t from public.payment_transactions where id = p_payment for update;
  if not found or t.status <> 'paid' then raise exception 'Only paid online payments can be refunded'; end if;
  if p_amount <= 0 or t.refunded_amount + p_amount > coalesce(t.paid_amount, t.amount) + 0.001 then raise exception 'Refund is more than what was paid'; end if;
  insert into public.payment_refunds (payment_id, amount, remarks, refund_ref_id, status, error)
  values (p_payment, p_amount, left(p_remarks, 255), nullif(p_ref, ''), case when p_ok then 'processing' else 'failed' end, nullif(left(p_error, 300), ''));
  insert into public.payment_events (payment_id, source, status, note) values (p_payment, 'refund', case when p_ok then 'accepted' else 'refused' end, coalesce(nullif(p_error, ''), p_ref));
  if not p_ok then return; end if;
  v_total := t.refunded_amount + p_amount;
  update public.payment_transactions set refunded_amount = v_total, updated_at = now() where id = p_payment;
  update public.orders set payment_status = 'refunded', refund_amount = v_total, refund_method = 'online', refunded_at = now(), updated_at = now() where id = t.order_id;
  insert into public.order_events (order_id, kind, summary, detail)
  values (t.order_id, 'refund', 'Refund of ৳' || to_char(p_amount, 'FM999,999,990.00') || ' sent through SSLCommerz', 'Refund ref ' || coalesce(p_ref, '—'));
end $$;
revoke all on function public.payment_record_refund(uuid, numeric, text, text, boolean, text) from public, anon;
grant execute on function public.payment_record_refund(uuid, numeric, text, text, boolean, text) to authenticated;

-- Refund status updates from SSLCommerz's refund query. A refund SSLCommerz later declines is taken back off the order.
create or replace function public.payment_refund_status(p_refund uuid, p_status text, p_note text)
returns void language plpgsql security definer set search_path = public as $$
declare r record; t record; v_total numeric;
begin
  if not public.is_admin() then raise exception 'Only the owner can update refunds'; end if;
  if p_status not in ('processing', 'refunded', 'failed') then raise exception 'Bad status'; end if;
  select * into r from public.payment_refunds where id = p_refund for update;
  if not found or r.status = p_status then return; end if;
  update public.payment_refunds set status = p_status, error = case when p_status = 'failed' then left(p_note, 300) else error end, updated_at = now() where id = p_refund;
  if p_status = 'failed' and r.status = 'processing' then
    select * into t from public.payment_transactions where id = r.payment_id for update;
    v_total := greatest(t.refunded_amount - r.amount, 0);
    update public.payment_transactions set refunded_amount = v_total, updated_at = now() where id = t.id;
    update public.orders set
      payment_status = case when v_total > 0 then 'refunded' else 'paid' end,
      refund_amount = case when v_total > 0 then v_total end,
      refund_method = case when v_total > 0 then refund_method end,
      refunded_at = case when v_total > 0 then refunded_at end,
      updated_at = now()
    where id = t.order_id;
    insert into public.order_events (order_id, kind, summary, detail) values (t.order_id, 'refund', 'SSLCommerz declined a refund; it was taken off the order', left(p_note, 300));
  end if;
end $$;
revoke all on function public.payment_refund_status(uuid, text, text) from public, anon;
grant execute on function public.payment_refund_status(uuid, text, text) to authenticated;

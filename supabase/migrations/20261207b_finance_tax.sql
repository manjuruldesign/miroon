-- Migration dated 2026-12-07 (migration finance_tax). Kept here for reference.
-- MIROON Finance — Phase 2: tax and compliance.
-- No tax rate is seeded. Rules are entered by the owner (ideally from their accountant) with
-- effective dates and a source, so the system never claims a rate it can't stand behind.

-- Ledger accounts for income tax. Payments during the year are advances against the final
-- liability; only a confirmed assessment becomes income tax expense.
insert into public.fin_accounts (code, name, type, subtype, fin_group, is_system, sort_order, description) values
  ('1400','Advance income tax paid','asset','other_asset',null,true,95,'Income tax paid or deducted at source before the final assessment.'),
  ('2100','Income tax payable','liability','tax_payable',null,true,110,'Confirmed income tax still to be paid.'),
  ('2200','VAT payable','liability','tax_payable',null,true,120,'VAT due on filed returns, less payments. Used only when VAT registered.'),
  ('4120','VAT on sales','income','contra_revenue','sales',true,335,'Output VAT on filed returns, taken out of revenue.'),
  ('7530','Input VAT credit','expense','expense','government',true,775,'Input VAT claimed on filed returns. A credit here lowers costs.')
on conflict (code) do nothing;

update public.fin_accounts set description = 'Confirmed income tax for a tax year, recorded when the return or assessment is final.' where code = '8500';

alter table public.fin_entries drop constraint fin_entries_kind_check;
alter table public.fin_entries add constraint fin_entries_kind_check check (kind in (
  'order_sync','stock_sync','expense','other_income','supplier_payment','owner_capital',
  'owner_withdrawal','transfer','cod_settlement','tax_payment','tax_assessment','vat_return','opening_balance','adjustment','reversal'));
alter table public.fin_entries drop constraint fin_entries_source_type_check;
alter table public.fin_entries add constraint fin_entries_source_type_check check (source_type in ('manual','order','inventory_batch','vat_return'));
alter table public.fin_entries add column if not exists tax_year text check (tax_year ~ '^[0-9]{4}-[0-9]{2}$');
create index if not exists fin_entries_tax_year_idx on public.fin_entries (tax_year) where tax_year is not null;

-- fin_save_entry also stores tax_year.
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
      payment_method, reference, notes, attachment_url, tax_year, created_by)
    values (p_header ->> 'kind', p_header ->> 'title', (p_header ->> 'entry_date')::date, v_amount,
      nullif(p_header ->> 'supplier_id','')::uuid, nullif(p_header ->> 'customer_id','')::uuid, nullif(p_header ->> 'order_id','')::uuid,
      nullif(p_header ->> 'counterparty',''), nullif(p_header ->> 'payment_method',''), nullif(p_header ->> 'reference',''),
      nullif(p_header ->> 'notes',''), nullif(p_header ->> 'attachment_url',''), nullif(p_header ->> 'tax_year',''), auth.uid())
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
      notes = nullif(p_header ->> 'notes',''), attachment_url = nullif(p_header ->> 'attachment_url',''),
      tax_year = nullif(p_header ->> 'tax_year','')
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

-- Reversals keep the tax year so a reversed assessment drops out of that year.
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
    payment_method, reference, reverses_entry_id, reversal_reason, tax_year, created_by)
  values ('reversal', left('Reversal of TXN-' || e.entry_no || ' · ' || e.title, 160), (now() at time zone 'Asia/Dhaka')::date,
    e.amount, e.supplier_id, e.customer_id, e.order_id, e.counterparty, e.payment_method, e.reference, p_id, trim(p_reason), e.tax_year, auth.uid())
  returning id into v_new;

  insert into public.fin_entry_lines (entry_id, account_id, debit, credit, memo)
  select v_new, account_id, credit, debit, memo from public.fin_entry_lines where entry_id = p_id;

  update public.fin_entries set status = 'posted', posted_by = auth.uid() where id = v_new;
  return v_new;
end $$;

-- ───────────────────────── Tax rules (effective-dated, owner-entered) ─────────────────────────
create table public.fin_tax_rules (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('income','vat')),
  name text not null check (char_length(name) between 1 and 120),
  effective_from date not null,
  effective_to date,
  -- income tax
  method text check (method in ('slabs','flat')),
  slabs jsonb,           -- [{"upto": number|null, "rate": number}] in order; upto null = rest
  flat_rate numeric(6,3) check (flat_rate between 0 and 100),
  minimum_tax numeric(14,2) check (minimum_tax >= 0),
  -- VAT
  vat_rate numeric(6,3) check (vat_rate between 0 and 100),
  category_id uuid references public.categories(id) on delete cascade,
  prices_include_vat boolean not null default true,
  source text check (char_length(source) <= 300),
  reviewed_by_accountant boolean not null default false,
  notes text check (char_length(notes) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (effective_to is null or effective_to >= effective_from),
  check (kind <> 'income' or (method = 'slabs' and jsonb_typeof(slabs) = 'array') or (method = 'flat' and flat_rate is not null)),
  check (kind <> 'vat' or vat_rate is not null)
);

-- Manual taxable-income adjustments (add-backs, disallowed expenses, exempt income), ideally accountant-reviewed.
create table public.fin_tax_adjustments (
  id uuid primary key default gen_random_uuid(),
  tax_year text not null check (tax_year ~ '^[0-9]{4}-[0-9]{2}$'),
  description text not null check (char_length(description) between 1 and 200),
  amount numeric(14,2) not null check (amount <> 0), -- + adds to taxable income, − reduces it
  reviewed_by_accountant boolean not null default false,
  notes text check (char_length(notes) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Tax deducted or collected at source (TDS/AIT), counted as a credit against the year's tax.
create table public.fin_tds_records (
  id uuid primary key default gen_random_uuid(),
  tax_year text not null check (tax_year ~ '^[0-9]{4}-[0-9]{2}$'),
  deducted_on date not null,
  deducted_by text not null check (char_length(deducted_by) between 1 and 120),
  description text check (char_length(description) <= 200),
  amount numeric(14,2) not null check (amount > 0),
  certificate_path text,
  certificate_received boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- VAT return register (one per month). Payable is computed; payment links to a ledger tax payment.
create table public.fin_vat_returns (
  id uuid primary key default gen_random_uuid(),
  period_month date not null unique check (extract(day from period_month) = 1),
  output_vat numeric(14,2) not null default 0 check (output_vat >= 0),
  input_vat numeric(14,2) not null default 0 check (input_vat >= 0),
  adjustments numeric(14,2) not null default 0,
  payable numeric(14,2) generated always as (output_vat - input_vat + adjustments) stored,
  status text not null default 'draft' check (status in ('draft','filed','paid')),
  filed_on date,
  reference text check (char_length(reference) <= 80),
  document_path text,
  payment_entry_id uuid references public.fin_entries(id) on delete set null,
  notes text check (char_length(notes) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Compliance calendar. Dates are entered by the owner; nothing statutory is assumed.
create table public.fin_compliance_items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  kind text not null check (kind in ('trade_license','income_tax_return','vat_return','tax_payment','bin','annual_documents','other')),
  due_date date not null,
  recurrence text not null default 'none' check (recurrence in ('none','monthly','quarterly','yearly')),
  remind_days integer not null default 14 check (remind_days between 0 and 120),
  status text not null default 'open' check (status in ('open','done')),
  completed_on date,
  notes text check (char_length(notes) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index fin_compliance_due_idx on public.fin_compliance_items (status, due_date);

-- Tax and business documents (files in the private finance-docs bucket).
create table public.fin_tax_documents (
  id uuid primary key default gen_random_uuid(),
  doc_type text not null check (doc_type in ('trade_license','tin_certificate','bin_certificate','tax_return','tax_payment_receipt','vat_return','bank_statement','purchase_invoice','sales_invoice','tds_certificate','other')),
  title text not null check (char_length(title) between 1 and 160),
  tax_year text check (tax_year ~ '^[0-9]{4}-[0-9]{2}$'),
  doc_date date,
  file_path text not null,
  file_name text,
  notes text check (char_length(notes) <= 1000),
  uploaded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index fin_tax_documents_year_idx on public.fin_tax_documents (tax_year, doc_type);

alter table public.fin_tax_rules enable row level security;
alter table public.fin_tax_adjustments enable row level security;
alter table public.fin_tds_records enable row level security;
alter table public.fin_vat_returns enable row level security;
alter table public.fin_compliance_items enable row level security;
alter table public.fin_tax_documents enable row level security;

create policy owner_all on public.fin_tax_rules for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy owner_all on public.fin_tax_adjustments for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy owner_all on public.fin_tds_records for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy owner_all on public.fin_vat_returns for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy owner_all on public.fin_compliance_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy owner_all on public.fin_tax_documents for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Filed or paid VAT returns post to the ledger; editing a filed return posts the difference.
create or replace function public.fin_sync_vat_return(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if not public.is_admin() then raise exception 'Only the owner can file VAT returns.'; end if;
  select * into r from public.fin_vat_returns where id = p_id;
  if not found then return; end if;
  perform public.fin_post_delta('vat_return',
    'VAT return · ' || to_char(r.period_month, 'Mon YYYY') || ' · ' || r.status,
    'vat_return', p_id, coalesce(r.filed_on, (now() at time zone 'Asia/Dhaka')::date),
    case when r.status in ('filed','paid')
      then jsonb_build_object('4120', r.output_vat + r.adjustments, '7530', -r.input_vat, '2200', -r.payable)
      else '{}'::jsonb end);
end $$;
revoke execute on function public.fin_sync_vat_return(uuid) from public, anon;
grant execute on function public.fin_sync_vat_return(uuid) to authenticated;

-- Finance upgrade phases 4–6: cost profiles, price history, purchase VAT assessment, supplier BIN.
-- Additive only: no existing rows are changed.

-- ───────── Cost & pricing ─────────
-- One default row (variant_id null) plus optional per-variant overrides. Amounts are per order
-- unless named per unit; percentages are of the selling price.
create table if not exists public.fin_cost_profiles (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid references public.product_variants(id) on delete cascade,
  packaging numeric(12,2) not null default 0 check (packaging >= 0),
  outbound_delivery numeric(12,2) not null default 0 check (outbound_delivery >= 0),
  customer_delivery_charge numeric(12,2) not null default 0 check (customer_delivery_charge >= 0),
  cod_fee_pct numeric(6,3) not null default 0 check (cod_fee_pct between 0 and 100),
  gateway_fee_pct numeric(6,3) not null default 0 check (gateway_fee_pct between 0 and 100),
  marketing_per_order numeric(12,2) not null default 0 check (marketing_per_order >= 0),
  return_allowance_pct numeric(6,3) not null default 0 check (return_allowance_pct between 0 and 100),
  other_per_unit numeric(12,2) not null default 0 check (other_per_unit >= 0),
  target_margin_pct numeric(6,3) not null default 0 check (target_margin_pct between 0 and 95),
  notes text,
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now()
);
create unique index if not exists fin_cost_profiles_variant_uniq
  on public.fin_cost_profiles (coalesce(variant_id, '00000000-0000-0000-0000-000000000000'::uuid));
alter table public.fin_cost_profiles enable row level security;
create policy owner_all on public.fin_cost_profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Selling price history. Orders keep their own unit_price, so completed orders never change.
create table if not exists public.product_price_history (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  old_price numeric(12,2),
  new_price numeric(12,2) not null,
  changed_by uuid default auth.uid(),
  changed_at timestamptz not null default now()
);
create index if not exists product_price_history_variant on public.product_price_history (variant_id, changed_at desc);
alter table public.product_price_history enable row level security;
create policy owner_read on public.product_price_history for select to authenticated using (public.is_admin());

create or replace function public.log_variant_price()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.selling_price is distinct from old.selling_price then
    insert into public.product_price_history (variant_id, old_price, new_price)
    values (new.id, case when tg_op = 'UPDATE' then old.selling_price end, new.selling_price);
  end if;
  return new;
end $$;
drop trigger if exists product_variants_price_history on public.product_variants;
create trigger product_variants_price_history
  after insert or update of selling_price on public.product_variants
  for each row execute function public.log_variant_price();

-- Starting point: today's price for every variant.
insert into public.product_price_history (variant_id, old_price, new_price, changed_by)
select id, null, selling_price, null from public.product_variants v
where not exists (select 1 from public.product_price_history h where h.variant_id = v.id);

-- ───────── Tax ─────────
alter table public.suppliers add column if not exists bin text;

-- Purchase-wise VAT assessment, one per received batch. Input VAT counts as creditable only
-- when the supplier's VAT invoice is verified; everything else is non-creditable.
create table if not exists public.fin_purchase_tax (
  batch_id uuid primary key references public.inventory_batches(id) on delete cascade,
  invoice_no text,
  invoice_date date,
  supplier_bin text,
  taxable_amount numeric(14,2) not null default 0 check (taxable_amount >= 0),
  vat_rate numeric(6,3) not null default 0 check (vat_rate between 0 and 100),
  vat_amount numeric(14,2) not null default 0 check (vat_amount >= 0),
  other_tax numeric(14,2) not null default 0 check (other_tax >= 0),
  invoice_verified boolean not null default false,
  document_id uuid references public.fin_tax_documents(id) on delete set null,
  notes text,
  updated_by uuid default auth.uid(),
  updated_at timestamptz not null default now()
);
alter table public.fin_purchase_tax enable row level security;
create policy owner_all on public.fin_purchase_tax for all to authenticated using (public.is_admin()) with check (public.is_admin());

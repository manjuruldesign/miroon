-- Migration dated 2026-12-07 (migration finance_bi). Kept here for reference.
-- MIROON Finance — Phase 3: business intelligence.

-- Campaigns, so expenses and orders can be attributed.
create table public.fin_campaigns (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9-]{2,24}$'),
  name text not null check (char_length(name) between 1 and 120),
  start_date date not null,
  end_date date not null,
  product_ids uuid[] not null default '{}',
  category_ids uuid[] not null default '{}',
  notes text check (char_length(notes) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check (end_date >= start_date)
);

alter table public.fin_entries add column if not exists campaign_id uuid references public.fin_campaigns(id) on delete set null;
create index if not exists fin_entries_campaign_idx on public.fin_entries (campaign_id) where campaign_id is not null;

-- fin_save_entry stores campaign_id too.
create or replace function public.fin_save_entry(p_id uuid, p_header jsonb, p_lines jsonb, p_post boolean)
returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_status text; v_source text; ln jsonb; v_amount numeric;
begin
  if not public.is_admin() then raise exception 'Only the owner can record finance entries.'; end if;
  if (p_header ->> 'kind') in ('order_sync','stock_sync','reversal','vat_return') then raise exception 'That entry type is created automatically.'; end if;

  select coalesce(sum((l ->> 'debit')::numeric),0) into v_amount from jsonb_array_elements(p_lines) l;

  if p_id is null then
    insert into public.fin_entries (kind, title, entry_date, amount, supplier_id, customer_id, order_id, counterparty,
      payment_method, reference, notes, attachment_url, tax_year, campaign_id, created_by)
    values (p_header ->> 'kind', p_header ->> 'title', (p_header ->> 'entry_date')::date, v_amount,
      nullif(p_header ->> 'supplier_id','')::uuid, nullif(p_header ->> 'customer_id','')::uuid, nullif(p_header ->> 'order_id','')::uuid,
      nullif(p_header ->> 'counterparty',''), nullif(p_header ->> 'payment_method',''), nullif(p_header ->> 'reference',''),
      nullif(p_header ->> 'notes',''), nullif(p_header ->> 'attachment_url',''), nullif(p_header ->> 'tax_year',''),
      nullif(p_header ->> 'campaign_id','')::uuid, auth.uid())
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
      tax_year = nullif(p_header ->> 'tax_year',''), campaign_id = nullif(p_header ->> 'campaign_id','')::uuid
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

-- Planned money in and out, for forecasting. Never posted; marked done once the real transaction is recorded.
create table public.fin_planned_items (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  direction text not null check (direction in ('in','out')),
  category text not null check (category in ('inventory_purchase','supplier_payment','recurring_expense','tax','owner_withdrawal','customer_payment','capital','other')),
  amount numeric(14,2) not null check (amount > 0),
  expected_date date not null,
  recurrence text not null default 'none' check (recurrence in ('none','monthly','quarterly','yearly')),
  status text not null default 'planned' check (status in ('planned','done','cancelled')),
  notes text check (char_length(notes) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index fin_planned_items_date_idx on public.fin_planned_items (status, expected_date);

-- Monthly budgets by spending area.
create table public.fin_budgets (
  id uuid primary key default gen_random_uuid(),
  month date not null check (extract(day from month) = 1),
  area text not null check (area in ('inventory','marketing','packaging','delivery','software','operations','staff','other')),
  amount numeric(14,2) not null check (amount >= 0),
  created_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (month, area)
);

-- Monthly targets.
create table public.fin_targets (
  id uuid primary key default gen_random_uuid(),
  month date not null check (extract(day from month) = 1),
  metric text not null check (metric in ('revenue','net_profit','delivered_orders','inventory_investment','expense_limit','owner_reward')),
  target numeric(14,2) not null check (target >= 0),
  created_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (month, metric)
);

-- Profit allocation: an equity decision on profit already earned, never an expense.
create table public.fin_profit_allocations (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(label) between 1 and 120),
  basis text not null check (basis in ('period','campaign')),
  period_from date,
  period_to date,
  campaign_id uuid references public.fin_campaigns(id) on delete set null,
  net_profit numeric(14,2) not null,
  founder_reward numeric(14,2) not null default 0 check (founder_reward >= 0),
  reinvestment numeric(14,2) not null default 0 check (reinvestment >= 0),
  reserve numeric(14,2) not null default 0 check (reserve >= 0),
  payout_entry_id uuid references public.fin_entries(id) on delete set null,
  notes text check (char_length(notes) <= 1000),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- Risk register. Detected by the scan; the owner moves it through open → in progress → resolved.
create table public.fin_risk_alerts (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (char_length(key) <= 120),
  category text not null check (category in ('cash','profitability','inventory','sales','compliance')),
  severity text not null check (severity in ('critical','high','medium','low')),
  title text not null check (char_length(title) <= 200),
  description text not null check (char_length(description) <= 1000),
  impact numeric(14,2),
  recommendation text not null check (char_length(recommendation) <= 500),
  action_href text,
  data jsonb not null default '{}',
  status text not null default 'open' check (status in ('open','in_progress','resolved')),
  auto_resolved boolean not null default false,
  first_detected_at timestamptz not null default now(),
  last_detected_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null,
  resolution_note text check (char_length(resolution_note) <= 500)
);
create index fin_risk_alerts_status_idx on public.fin_risk_alerts (status, severity);

alter table public.fin_campaigns enable row level security;
alter table public.fin_planned_items enable row level security;
alter table public.fin_budgets enable row level security;
alter table public.fin_targets enable row level security;
alter table public.fin_profit_allocations enable row level security;
alter table public.fin_risk_alerts enable row level security;

create policy owner_all on public.fin_campaigns for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy owner_all on public.fin_planned_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy owner_all on public.fin_budgets for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy owner_all on public.fin_targets for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy owner_all on public.fin_profit_allocations for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy owner_all on public.fin_risk_alerts for all to authenticated using (public.is_admin()) with check (public.is_admin());

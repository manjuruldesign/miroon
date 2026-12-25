import "server-only";
import { productPhoto } from "@/lib/catalog/photo";
import { createClient } from "@/lib/supabase/server";
import {
  normaliseSettings,
  isMoneyAccount,
  toPaisa,
  fromPaisa,
  type FinAccount,
  type FinanceSettings,
  type EntryKind,
} from "@/lib/finance/types";
import { addDays, bucketOf, bucketsBetween, type Granularity } from "@/lib/finance/period";

type DB = Awaited<ReturnType<typeof createClient>>;

/** Is the signed-in user the owner (admin)? Finance is owner-only. */
export async function financeAccess(): Promise<{ allowed: boolean; supabase: DB }> {
  const supabase = await createClient();
  const { data: ok } = await supabase.rpc("is_admin");
  return { allowed: ok === true, supabase };
}

export async function getFinanceSettings(supabase?: DB): Promise<FinanceSettings> {
  const db = supabase ?? (await createClient());
  const { data } = await db.from("app_settings").select("value").eq("key", "finance").maybeSingle();
  return normaliseSettings((data?.value ?? {}) as Partial<FinanceSettings>);
}

export async function getAccounts(supabase?: DB): Promise<FinAccount[]> {
  const db = supabase ?? (await createClient());
  const { data } = await db.from("fin_accounts").select("*").order("sort_order").order("code");
  return (data ?? []) as FinAccount[];
}

// ───────────────────────── Ledger lines ─────────────────────────

export interface Line {
  entryId: string;
  date: string;
  kind: EntryKind;
  accountId: string;
  sourceId: string | null;
  /** debit − credit, in paisa */
  net: number;
}

async function loadLines(db: DB, opts: { from?: string; to?: string }): Promise<Line[]> {
  const out: Line[] = [];
  const PAGE = 1000;
  for (let page = 0; page < 200; page++) {
    let q = db
      .from("fin_entry_lines")
      .select("entry_id, account_id, debit, credit, fin_entries!inner(entry_date, status, kind, source_id)")
      .eq("fin_entries.status", "posted")
      .order("id")
      .range(page * PAGE, page * PAGE + PAGE - 1);
    if (opts.from) q = q.gte("fin_entries.entry_date", opts.from);
    if (opts.to) q = q.lte("fin_entries.entry_date", opts.to);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    for (const r of data ?? []) {
      const e = (Array.isArray(r.fin_entries) ? r.fin_entries[0] : r.fin_entries) as {
        entry_date: string;
        kind: EntryKind;
        source_id: string | null;
      };
      out.push({
        entryId: r.entry_id,
        date: e.entry_date,
        kind: e.kind,
        accountId: r.account_id,
        sourceId: e.source_id,
        net: toPaisa(r.debit) - toPaisa(r.credit),
      });
    }
    if (!data || data.length < PAGE) break;
  }
  return out;
}

/** Balance (debit-positive, paisa) per account as of the end of a date. */
async function balancesAsOf(db: DB, date: string): Promise<Map<string, number>> {
  const lines = await loadLines(db, { to: date });
  const m = new Map<string, number>();
  for (const l of lines) m.set(l.accountId, (m.get(l.accountId) ?? 0) + l.net);
  return m;
}

// ───────────────────────── Profit and loss ─────────────────────────

export interface PnlRow {
  code: string;
  name: string;
  amount: number; // taka, positive = the natural direction for the row
}

export interface Pnl {
  grossSales: number;
  salesRows: PnlRow[];
  discounts: number;
  returns: number;
  netSales: number;
  cogs: number;
  cogsRows: PnlRow[];
  grossProfit: number;
  opex: number;
  opexGroups: { group: "operating" | "financial" | "government"; total: number; rows: PnlRow[] }[];
  operatingProfit: number;
  otherIncome: number;
  otherExpenses: number;
  otherRows: PnlRow[];
  profitBeforeTax: number;
  incomeTax: number;
  netProfit: number;
  deliveredOrders: number;
  metrics: {
    grossMargin: number | null;
    netMargin: number | null;
    opexRatio: number | null;
    cogsPct: number | null;
    marketingPct: number | null;
    aov: number | null;
    contributionPerOrder: number | null;
  };
}

const MARKETING_CODES = ["6000", "6010", "6020"];
const VARIABLE_ORDER_CODES = ["6030", "6040", "7010", "7020"];

function computePnl(lines: Line[], accounts: FinAccount[]): Pnl {
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const amt = new Map<string, number>(); // by code, debit-positive paisa
  const firstSaleOrders = new Set<string>();
  const saleNet = new Map<string, number>();
  for (const l of lines) {
    const a = byId.get(l.accountId);
    if (!a || (a.type !== "income" && a.type !== "expense")) continue;
    amt.set(a.code, (amt.get(a.code) ?? 0) + l.net);
    if (a.code === "4000" && l.kind === "order_sync" && l.sourceId) saleNet.set(l.sourceId, (saleNet.get(l.sourceId) ?? 0) + l.net);
  }
  for (const [id, net] of saleNet) if (net < 0) firstSaleOrders.add(id);

  const credit = (code: string) => fromPaisa(-(amt.get(code) ?? 0));
  const debit = (code: string) => fromPaisa(amt.get(code) ?? 0);
  const rowsFor = (pred: (a: FinAccount) => boolean, sign: "debit" | "credit") =>
    accounts
      .filter(pred)
      .map((a) => ({ code: a.code, name: a.name, amount: sign === "debit" ? debit(a.code) : credit(a.code) }))
      .filter((r) => r.amount !== 0);

  const salesRows = rowsFor((a) => a.subtype === "sales" || a.subtype === "delivery_income", "credit");
  const grossSales = salesRows.reduce((s, r) => s + r.amount, 0);
  const discounts = debit("4100");
  const returns = debit("4110");
  const netSales = grossSales - discounts - returns;

  const cogsRows = rowsFor((a) => a.fin_group === "cogs", "debit");
  const cogs = cogsRows.reduce((s, r) => s + r.amount, 0);
  const grossProfit = netSales - cogs;

  const opexGroups = (["operating", "financial", "government"] as const).map((g) => {
    const rows = rowsFor((a) => a.type === "expense" && a.fin_group === g, "debit");
    return { group: g, total: rows.reduce((s, r) => s + r.amount, 0), rows };
  });
  const opex = opexGroups.reduce((s, g) => s + g.total, 0);
  const operatingProfit = grossProfit - opex;

  const otherIncome = accounts.filter((a) => a.type === "income" && a.fin_group === "other").reduce((s, a) => s + credit(a.code), 0);
  const otherExpenses = accounts.filter((a) => a.type === "expense" && a.fin_group === "other").reduce((s, a) => s + debit(a.code), 0);
  const otherRows = [
    ...rowsFor((a) => a.type === "income" && a.fin_group === "other", "credit"),
    ...rowsFor((a) => a.type === "expense" && a.fin_group === "other", "debit").map((r) => ({ ...r, amount: -r.amount })),
  ];
  const profitBeforeTax = operatingProfit + otherIncome - otherExpenses;
  const incomeTax = accounts.filter((a) => a.fin_group === "tax").reduce((s, a) => s + debit(a.code), 0);
  const netProfit = profitBeforeTax - incomeTax;

  const deliveredOrders = firstSaleOrders.size;
  const ratio = (n: number) => (netSales > 0 ? (n / netSales) * 100 : null);
  const marketing = MARKETING_CODES.reduce((s, c) => s + debit(c), 0);
  const variable = VARIABLE_ORDER_CODES.reduce((s, c) => s + debit(c), 0);

  return {
    grossSales,
    salesRows,
    discounts,
    returns,
    netSales,
    cogs,
    cogsRows,
    grossProfit,
    opex,
    opexGroups,
    operatingProfit,
    otherIncome,
    otherExpenses,
    otherRows,
    profitBeforeTax,
    incomeTax,
    netProfit,
    deliveredOrders,
    metrics: {
      grossMargin: ratio(grossProfit),
      netMargin: ratio(netProfit),
      opexRatio: ratio(opex),
      cogsPct: ratio(cogs),
      marketingPct: ratio(marketing),
      aov: deliveredOrders > 0 ? netSales / deliveredOrders : null,
      contributionPerOrder: deliveredOrders > 0 ? (netSales - cogs - variable) / deliveredOrders : null,
    },
  };
}

/** P&L for one period only. */
export async function getPnl(from: string, to: string): Promise<Pnl> {
  const db = await createClient();
  const [accounts, lines] = await Promise.all([getAccounts(db), loadLines(db, { from, to })]);
  return computePnl(lines, accounts);
}

export async function getProfitAndLoss(from: string, to: string, prevFrom: string, prevTo: string) {
  const db = await createClient();
  const [accounts, cur, prev] = await Promise.all([
    getAccounts(db),
    loadLines(db, { from, to }),
    loadLines(db, { from: prevFrom, to: prevTo }),
  ]);
  return { current: computePnl(cur, accounts), previous: computePnl(prev, accounts) };
}

// ───────────────────────── Cash flow ─────────────────────────

export type CashCategory =
  | "Customer payments"
  | "COD settlements"
  | "Customer refunds"
  | "Supplier payments"
  | "Marketing payments"
  | "Operating expenses"
  | "Owner capital"
  | "Owner withdrawals"
  | "Tax payments"
  | "Other income"
  | "Opening balances"
  | "Adjustments";

function cashCategory(kind: EntryKind, sign: number, expenseCodes: string[]): CashCategory {
  switch (kind) {
    case "order_sync":
      return sign > 0 ? "Customer payments" : "Customer refunds";
    case "cod_settlement":
      return "COD settlements";
    case "supplier_payment":
      return "Supplier payments";
    case "expense":
      return expenseCodes.some((c) => MARKETING_CODES.includes(c)) ? "Marketing payments" : "Operating expenses";
    case "owner_capital":
      return "Owner capital";
    case "owner_withdrawal":
      return "Owner withdrawals";
    case "tax_payment":
      return "Tax payments";
    case "other_income":
      return "Other income";
    case "opening_balance":
      return "Opening balances";
    default:
      return "Adjustments";
  }
}

export interface CashFlow {
  opening: number;
  closing: number;
  inflows: { category: CashCategory; amount: number }[];
  outflows: { category: CashCategory; amount: number }[];
  totalIn: number;
  totalOut: number;
  accounts: { id: string; code: string; name: string; subtype: string; opening: number; closing: number }[];
  series: { key: string; label: string; inflow: number; outflow: number; net: number; closing: number }[];
  pendingCod: number;
  receivables: number;
  payables: number;
}

export async function getCashFlow(from: string, to: string, g?: Granularity): Promise<CashFlow> {
  const db = await createClient();
  const accounts = await getAccounts(db);
  const money = new Set(accounts.filter(isMoneyAccount).map((a) => a.id));
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const [before, during] = await Promise.all([balancesAsOf(db, addDays(from, -1)), loadLines(db, { from, to })]);

  // Group lines by entry so each entry is classified once.
  const entries = new Map<string, { kind: EntryKind; date: string; money: number; codes: string[] }>();
  for (const l of during) {
    const e = entries.get(l.entryId) ?? { kind: l.kind, date: l.date, money: 0, codes: [] };
    if (money.has(l.accountId)) e.money += l.net;
    const a = byId.get(l.accountId);
    if (a?.type === "expense") e.codes.push(a.code);
    entries.set(l.entryId, e);
  }

  const inflow = new Map<CashCategory, number>();
  const outflow = new Map<CashCategory, number>();
  const buckets = g ? bucketsBetween(from, to, g) : [];
  const bucketMap = new Map(buckets.map((b) => [b.key, { ...b, inflow: 0, outflow: 0 }]));
  for (const e of entries.values()) {
    if (e.money === 0) continue; // internal transfers between money accounts net to zero
    const cat = cashCategory(e.kind, e.money, e.codes);
    const target = e.money > 0 ? inflow : outflow;
    target.set(cat, (target.get(cat) ?? 0) + Math.abs(e.money));
    if (g) {
      const b = bucketMap.get(bucketOf(e.date, g).key);
      if (b) {
        if (e.money > 0) b.inflow += e.money;
        else b.outflow += -e.money;
      }
    }
  }

  const opening = [...money].reduce((s, id) => s + (before.get(id) ?? 0), 0);
  const totalIn = [...inflow.values()].reduce((s, v) => s + v, 0);
  const totalOut = [...outflow.values()].reduce((s, v) => s + v, 0);
  const movement = new Map<string, number>();
  for (const l of during) movement.set(l.accountId, (movement.get(l.accountId) ?? 0) + l.net);

  let running = opening;
  const series = buckets.map((b) => {
    const x = bucketMap.get(b.key)!;
    running += x.inflow - x.outflow;
    return {
      key: b.key,
      label: b.label,
      inflow: fromPaisa(x.inflow),
      outflow: fromPaisa(x.outflow),
      net: fromPaisa(x.inflow - x.outflow),
      closing: fromPaisa(running),
    };
  });

  const bal = (code: string) => {
    const a = accounts.find((x) => x.code === code);
    return a ? (before.get(a.id) ?? 0) + (movement.get(a.id) ?? 0) : 0;
  };

  return {
    opening: fromPaisa(opening),
    closing: fromPaisa(opening + totalIn - totalOut),
    inflows: [...inflow].map(([category, v]) => ({ category, amount: fromPaisa(v) })).sort((a, b) => b.amount - a.amount),
    outflows: [...outflow].map(([category, v]) => ({ category, amount: fromPaisa(v) })).sort((a, b) => b.amount - a.amount),
    totalIn: fromPaisa(totalIn),
    totalOut: fromPaisa(totalOut),
    accounts: accounts
      .filter((a) => money.has(a.id))
      .map((a) => ({
        id: a.id,
        code: a.code,
        name: a.name,
        subtype: a.subtype,
        opening: fromPaisa(before.get(a.id) ?? 0),
        closing: fromPaisa((before.get(a.id) ?? 0) + (movement.get(a.id) ?? 0)),
      })),
    series,
    pendingCod: fromPaisa(bal("1050")),
    receivables: fromPaisa(bal("1100")),
    payables: fromPaisa(-bal("2000") - bal("2900")),
  };
}

// ───────────────────────── Overview ─────────────────────────

export interface AccountBalance extends FinAccount {
  balance: number; // natural sign: assets/expenses debit-positive, others credit-positive
}

export async function getAccountBalances(asOf: string, supabase?: DB): Promise<AccountBalance[]> {
  const db = supabase ?? (await createClient());
  const [accounts, bal] = await Promise.all([getAccounts(db), balancesAsOf(db, asOf)]);
  return accounts.map((a) => {
    const raw = bal.get(a.id) ?? 0;
    const natural = a.type === "asset" || a.type === "expense" ? raw : -raw;
    return { ...a, balance: fromPaisa(natural) };
  });
}

export interface PositionSnapshot {
  /** Bank, cash, mobile wallets and gateway: money you can spend. Excludes COD still with couriers. */
  availableCash: number;
  bankBalance: number;
  cashInHand: number;
  /** Payment gateway and mobile-wallet merchant balances. */
  gatewayBalance: number;
  inventory: number;
  receivables: number;
  /** Supplier and other payables; tax is reported separately. */
  payables: number;
  pendingCod: number;
  supplierAdvances: number;
  /** VAT and income tax payable in the ledger. */
  taxLiability: number;
  totalAssets: number;
  totalLiabilities: number;
  /** Assets minus liabilities. */
  netWorth: number;
}

function snapshot(bal: AccountBalance[]): PositionSnapshot {
  const sum = (pred: (a: AccountBalance) => boolean) => bal.filter(pred).reduce((s, a) => s + a.balance, 0);
  return {
    availableCash: sum(isMoneyAccount),
    bankBalance: sum((a) => a.subtype === "bank"),
    inventory: sum((a) => a.subtype === "inventory"),
    receivables: Math.max(0, sum((a) => a.subtype === "receivable")),
    payables: sum((a) => a.type === "liability" && a.subtype !== "tax_payable"),
    pendingCod: sum((a) => a.subtype === "cod_clearing"),
    cashInHand: sum((a) => a.subtype === "cash"),
    gatewayBalance: sum((a) => a.subtype === "gateway" || a.subtype === "mfs"),
    supplierAdvances: sum((a) => a.subtype === "supplier_advance"),
    taxLiability: sum((a) => a.subtype === "tax_payable"),
    totalAssets: sum((a) => a.type === "asset"),
    totalLiabilities: sum((a) => a.type === "liability"),
    netWorth: sum((a) => a.type === "asset") - sum((a) => a.type === "liability"),
  };
}

export async function getPositions(asOf: string, prevAsOf: string) {
  const db = await createClient();
  const [cur, prev] = await Promise.all([getAccountBalances(asOf, db), getAccountBalances(prevAsOf, db)]);
  return { current: snapshot(cur), previous: snapshot(prev), balances: cur };
}

export interface SeriesPoint {
  key: string;
  label: string;
  revenue: number;
  expenses: number;
  grossProfit: number;
  netProfit: number;
}

export async function getProfitSeries(from: string, to: string, g: Granularity): Promise<SeriesPoint[]> {
  const db = await createClient();
  const [accounts, lines] = await Promise.all([getAccounts(db), loadLines(db, { from, to })]);
  const buckets = bucketsBetween(from, to, g);
  const grouped = new Map<string, Line[]>(buckets.map((b) => [b.key, []]));
  for (const l of lines) grouped.get(bucketOf(l.date, g).key)?.push(l);
  return buckets.map((b) => {
    const p = computePnl(grouped.get(b.key) ?? [], accounts);
    return {
      key: b.key,
      label: b.label,
      revenue: p.netSales + p.otherIncome,
      expenses: p.cogs + p.opex + p.otherExpenses + p.incomeTax,
      grossProfit: p.grossProfit,
      netProfit: p.netProfit,
    };
  });
}

export async function getExpenseBreakdown(from: string, to: string) {
  const db = await createClient();
  const [accounts, lines] = await Promise.all([getAccounts(db), loadLines(db, { from, to })]);
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const m = new Map<string, number>();
  for (const l of lines) {
    const a = byId.get(l.accountId);
    if (a?.type === "expense") m.set(a.id, (m.get(a.id) ?? 0) + l.net);
  }
  return [...m]
    .map(([id, v]) => {
      const a = byId.get(id)!;
      return { id, code: a.code, name: a.name, group: a.fin_group, amount: fromPaisa(v) };
    })
    .filter((r) => r.amount !== 0)
    .sort((a, b) => b.amount - a.amount);
}

// ───────────────────────── Inventory valuation ─────────────────────────

export interface InventoryValuationRow {
  variantId: string;
  imageUrl: string | null;
  sku: string;
  product: string;
  label: string | null;
  sellingPrice: number;
  avgLandedCost: number;
  purchasedQty: number;
  soldQty: number;
  reservedQty: number;
  availableQty: number;
  damagedQty: number;
  stockInvestment: number;
  availableValue: number;
  reservedValue: number;
  damagedValue: number;
  expectedRevenue: number;
  realizedGrossProfit: number;
  /** Cost of goods sold: units delivered × the unit cost recorded at sale. */
  cogs: number;
  lowStock: boolean;
  lastSoldAt: string | null;
}

export async function getInventoryValuation() {
  const db = await createClient();
  const [{ data: batches }, { data: allocs }, { data: soldItems }] = await Promise.all([
    db
      .from("inventory_batches")
      .select("id, variant_id, purchase_quantity, remaining_quantity, damaged_quantity, landed_unit_cost, product_variants(sku_code, variant_label, selling_price, reorder_threshold, products(name, slug, product_images(url, sort_order)))"),
    db.from("inventory_allocations").select("batch_id, quantity, order_items(order_id, variant_id, orders(status))"),
    db.from("order_items").select("variant_id, quantity, unit_price, unit_cost_at_sale, orders!inner(status, updated_at)").eq("orders.status", "delivered"),
  ]);

  const rows = new Map<string, InventoryValuationRow>();
  const landedByBatch = new Map<string, number>();
  type V = { sku_code: string; variant_label: string | null; selling_price: number; reorder_threshold: number; products: { name: string; slug: string; product_images: { url: string; sort_order: number }[] | null } | { name: string; slug: string; product_images: { url: string; sort_order: number }[] | null }[] | null };
  for (const b of batches ?? []) {
    const v = (Array.isArray(b.product_variants) ? b.product_variants[0] : b.product_variants) as V | null;
    const p = Array.isArray(v?.products) ? v?.products[0] : v?.products;
    const landed = Number(b.landed_unit_cost ?? 0);
    landedByBatch.set(b.id, landed);
    const r =
      rows.get(b.variant_id) ??
      ({
        variantId: b.variant_id,
        sku: v?.sku_code ?? "-",
        product: p?.name ?? "Unknown product",
        imageUrl: productPhoto(p),
        label: v?.variant_label ?? null,
        sellingPrice: Number(v?.selling_price ?? 0),
        avgLandedCost: 0,
        purchasedQty: 0,
        soldQty: 0,
        reservedQty: 0,
        availableQty: 0,
        damagedQty: 0,
        stockInvestment: 0,
        availableValue: 0,
        reservedValue: 0,
        damagedValue: 0,
        expectedRevenue: 0,
        realizedGrossProfit: 0,
        cogs: 0,
        lowStock: false,
        lastSoldAt: null,
        _threshold: Number(v?.reorder_threshold ?? 0),
      } as InventoryValuationRow & { _threshold: number });
    r.purchasedQty += b.purchase_quantity;
    r.availableQty += b.remaining_quantity;
    r.damagedQty += b.damaged_quantity ?? 0;
    r.stockInvestment += b.purchase_quantity * landed;
    r.availableValue += b.remaining_quantity * landed;
    r.damagedValue += (b.damaged_quantity ?? 0) * landed;
    rows.set(b.variant_id, r);
  }

  type A = { batch_id: string; quantity: number; order_items: { variant_id: string; orders: { status: string } | { status: string }[] | null } | null };
  for (const a of (allocs ?? []) as unknown as A[]) {
    const oi = Array.isArray(a.order_items) ? a.order_items[0] : a.order_items;
    const o = Array.isArray(oi?.orders) ? oi?.orders[0] : oi?.orders;
    if (!oi || !o || !["confirmed", "processing", "shipped"].includes(o.status)) continue;
    const r = rows.get(oi.variant_id);
    if (!r) continue;
    r.reservedQty += a.quantity;
    r.reservedValue += a.quantity * (landedByBatch.get(a.batch_id) ?? 0);
  }

  type S = { variant_id: string; quantity: number; unit_price: number; unit_cost_at_sale: number | null; orders: { updated_at: string } | { updated_at: string }[] };
  for (const s of (soldItems ?? []) as unknown as S[]) {
    const r = rows.get(s.variant_id);
    if (!r) continue;
    const o = Array.isArray(s.orders) ? s.orders[0] : s.orders;
    r.soldQty += s.quantity;
    r.realizedGrossProfit += s.quantity * (Number(s.unit_price) - Number(s.unit_cost_at_sale ?? 0));
    r.cogs += s.quantity * Number(s.unit_cost_at_sale ?? 0);
    if (o?.updated_at && (!r.lastSoldAt || o.updated_at > r.lastSoldAt)) r.lastSoldAt = o.updated_at;
  }

  const list = [...rows.values()].map((r) => {
    const t = (r as InventoryValuationRow & { _threshold: number })._threshold;
    delete (r as Partial<InventoryValuationRow & { _threshold: number }>)._threshold;
    r.avgLandedCost = r.purchasedQty > 0 ? r.stockInvestment / r.purchasedQty : 0;
    r.expectedRevenue = r.availableQty * r.sellingPrice;
    r.lowStock = r.availableQty <= t;
    return r;
  });
  list.sort((a, b) => b.availableValue - a.availableValue);

  const total = (k: keyof InventoryValuationRow) => list.reduce((s, r) => s + (r[k] as number), 0);
  return {
    rows: list,
    totals: {
      available: total("availableValue"),
      reserved: total("reservedValue"),
      damaged: total("damagedValue"),
      lowStock: list.filter((r) => r.lowStock).reduce((s, r) => s + r.availableValue, 0),
      unsold: total("availableValue") + total("reservedValue"),
      expectedRevenue: total("expectedRevenue"),
      investment: total("stockInvestment"),
    },
  };
}

// ───────────────────────── Transactions ─────────────────────────

export interface EntryListFilters {
  q?: string;
  kind?: string;
  accountId?: string;
  status?: "draft" | "posted" | "reversed" | "all";
  from?: string;
  to?: string;
  sort?: "date_desc" | "date_asc" | "amount_desc" | "amount_asc";
  page?: number;
  expensesOnly?: boolean;
  group?: string;
  /** Entries that charge any of these expense account codes (drill-down from an expense category). */
  accountCodes?: string[];
}

export interface EntryListRow {
  id: string;
  entryNo: number;
  kind: EntryKind;
  title: string;
  date: string;
  amount: number;
  status: "draft" | "posted";
  reversed: boolean;
  isReversal: boolean;
  sourceType: string;
  counterparty: string | null;
  reference: string | null;
  accounts: string[];
  hasAttachment: boolean;
  /** Where the transaction came from (order, purchase, supplier, customer), linked. */
  source: { label: string; href: string } | null;
}

/** Matches the admin list standard (components/admin/list-frame: 8 rows a page). */
export const ENTRY_PAGE_SIZE = 8;

export async function listEntries(f: EntryListFilters) {
  const db = await createClient();
  const page = Math.max(1, f.page ?? 1);

  let entryIds: string[] | null = null;
  if (f.accountId && f.accountId !== "all") {
    const { data } = await db.from("fin_entry_lines").select("entry_id").eq("account_id", f.accountId).limit(5000);
    entryIds = [...new Set((data ?? []).map((r) => r.entry_id))];
  }
  if (f.expensesOnly || f.group) {
    let aq = db.from("fin_accounts").select("id").eq("type", "expense");
    if (f.group && f.group !== "all") aq = aq.eq("fin_group", f.group);
    const { data: accs } = await aq;
    const { data } = await db
      .from("fin_entry_lines")
      .select("entry_id")
      .in("account_id", (accs ?? []).map((a) => a.id))
      .gt("debit", 0)
      .limit(5000);
    const ids = new Set((data ?? []).map((r) => r.entry_id));
    entryIds = entryIds ? entryIds.filter((id) => ids.has(id)) : [...ids];
  }

  if (f.accountCodes?.length) {
    const { data: accs } = await db.from("fin_accounts").select("id").in("code", f.accountCodes);
    const { data } = await db
      .from("fin_entry_lines")
      .select("entry_id")
      .in("account_id", (accs ?? []).map((x) => x.id))
      .gt("debit", 0)
      .limit(5000);
    const ids = new Set((data ?? []).map((r) => r.entry_id));
    entryIds = entryIds ? entryIds.filter((id) => ids.has(id)) : [...ids];
  }

  let q = db
    .from("fin_entries")
    .select(
      "id, entry_no, kind, title, entry_date, amount, status, source_type, source_id, order_id, supplier_id, customer_id, counterparty, reference, attachment_url, reverses_entry_id, fin_entry_lines(fin_accounts(name)), orders(order_no), suppliers(name), customers(full_name)",
      { count: "exact" }
    );
  if (entryIds) q = q.in("id", entryIds.length ? entryIds.slice(0, 1000) : ["00000000-0000-0000-0000-000000000000"]);
  if (f.expensesOnly) q = q.neq("kind", "reversal").neq("kind", "order_sync").neq("kind", "stock_sync");
  if (f.kind && f.kind !== "all") q = q.eq("kind", f.kind);
  if (f.status === "draft" || f.status === "posted") q = q.eq("status", f.status);
  if (f.from) q = q.gte("entry_date", f.from);
  if (f.to) q = q.lte("entry_date", f.to);
  const term = f.q?.trim().replace(/[%,()]/g, " ");
  if (term) {
    const no = Number(term.replace(/^txn-/i, ""));
    q = q.or(
      [`title.ilike.%${term}%`, `reference.ilike.%${term}%`, `counterparty.ilike.%${term}%`, Number.isInteger(no) && no > 0 ? `entry_no.eq.${no}` : null]
        .filter(Boolean)
        .join(",")
    );
  }
  const sort = f.sort ?? "date_desc";
  q =
    sort === "amount_desc" || sort === "amount_asc"
      ? q.order("amount", { ascending: sort === "amount_asc" }).order("entry_no", { ascending: false })
      : q.order("entry_date", { ascending: sort === "date_asc" }).order("entry_no", { ascending: sort === "date_asc" });

  // "Reversed" is derived: some reversal entry points at it.
  let reversedIds: Set<string> = new Set();
  const { data: revs } = await db.from("fin_entries").select("reverses_entry_id").not("reverses_entry_id", "is", null);
  reversedIds = new Set((revs ?? []).map((r) => r.reverses_entry_id as string));
  if (f.status === "reversed") q = q.in("id", reversedIds.size ? [...reversedIds] : ["00000000-0000-0000-0000-000000000000"]);

  const { data, error, count } = await q.range((page - 1) * ENTRY_PAGE_SIZE, page * ENTRY_PAGE_SIZE - 1);
  if (error) return { rows: [] as EntryListRow[], total: 0, error: error.message };

  type Raw = {
    id: string;
    entry_no: number;
    kind: EntryKind;
    title: string;
    entry_date: string;
    amount: number;
    status: "draft" | "posted";
    source_type: string;
    counterparty: string | null;
    reference: string | null;
    attachment_url: string | null;
    reverses_entry_id: string | null;
    source_id: string | null;
    order_id: string | null;
    supplier_id: string | null;
    customer_id: string | null;
    orders: { order_no: number } | { order_no: number }[] | null;
    suppliers: { name: string } | { name: string }[] | null;
    customers: { full_name: string } | { full_name: string }[] | null;
    fin_entry_lines: { fin_accounts: { name: string } | { name: string }[] | null }[];
  };
  const first = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);
  const sourceOf = (r: Raw): EntryListRow["source"] => {
    const o = first(r.orders);
    if (r.order_id && o) return { label: `Order #${o.order_no}`, href: `/admin/orders/${r.order_id}` };
    if (r.source_type === "inventory_batch" && r.source_id) return { label: `Purchase PUR-${r.source_id.slice(0, 8).toUpperCase()}`, href: `/admin/inventory?batch=${r.source_id}` };
    if (r.source_type === "cod_settlement") return { label: "COD settlement", href: "/admin/finance/cod" };
    if (r.source_type === "vat_return") return { label: "VAT return", href: "/admin/finance/tax/vat" };
    if (r.source_type === "payment") return { label: "Online payment", href: "/admin/finance/online-payments" };
    const sup = first(r.suppliers);
    if (r.supplier_id && sup) return { label: sup.name, href: `/admin/finance/suppliers?supplier=${r.supplier_id}` };
    const c = first(r.customers);
    if (r.customer_id && c) return { label: c.full_name, href: `/admin/customers?customer=${r.customer_id}` };
    return null;
  };
  const rows: EntryListRow[] = ((data ?? []) as unknown as Raw[]).map((r) => ({
    id: r.id,
    entryNo: r.entry_no,
    kind: r.kind,
    title: r.title,
    date: r.entry_date,
    amount: Number(r.amount),
    status: r.status,
    reversed: reversedIds.has(r.id),
    isReversal: !!r.reverses_entry_id,
    sourceType: r.source_type,
    counterparty: r.counterparty,
    reference: r.reference,
    hasAttachment: !!r.attachment_url,
    source: sourceOf(r),
    accounts: [
      ...new Set(
        r.fin_entry_lines
          .map((l) => (Array.isArray(l.fin_accounts) ? l.fin_accounts[0]?.name : l.fin_accounts?.name))
          .filter((x): x is string => !!x)
      ),
    ],
  }));
  return { rows, total: count ?? rows.length, error: null as string | null };
}

export async function getEntry(id: string) {
  const db = await createClient();
  const { data: e } = await db
    .from("fin_entries")
    .select("*, fin_entry_lines(id, debit, credit, memo, account_id, fin_accounts(code, name, type, subtype)), orders(order_no), suppliers(name), customers(full_name)")
    .eq("id", id)
    .maybeSingle();
  if (!e) return null;
  const [{ data: reversal }, { data: original }, { data: creator }] = await Promise.all([
    db.from("fin_entries").select("id, entry_no, reversal_reason, entry_date").eq("reverses_entry_id", id).maybeSingle(),
    e.reverses_entry_id
      ? db.from("fin_entries").select("id, entry_no, title").eq("id", e.reverses_entry_id).maybeSingle()
      : Promise.resolve({ data: null }),
    e.created_by ? db.from("profiles").select("full_name").eq("id", e.created_by).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  let attachmentUrl: string | null = null;
  if (e.attachment_url) {
    const { data } = await db.storage.from("finance-docs").createSignedUrl(e.attachment_url, 60 * 10);
    attachmentUrl = data?.signedUrl ?? null;
  }
  return { entry: e, reversal, original, creatorName: creator?.full_name ?? null, attachmentUrl };
}

export async function listSuppliers() {
  const db = await createClient();
  const { data } = await db.from("suppliers").select("id, name").order("name");
  return data ?? [];
}

export async function countDrafts() {
  const db = await createClient();
  const { count } = await db.from("fin_entries").select("id", { count: "exact", head: true }).eq("status", "draft");
  return count ?? 0;
}

export async function countPartialOrders() {
  const db = await createClient();
  const { count } = await db.from("orders").select("id", { count: "exact", head: true }).eq("payment_status", "partial");
  return count ?? 0;
}

/** Posted ledger lines for a date range (for analysis modules). */
export async function getLedgerLines(opts: { from?: string; to?: string } = {}): Promise<{ lines: Line[]; accounts: FinAccount[] }> {
  const db = await createClient();
  const [lines, accounts] = await Promise.all([loadLines(db, opts), getAccounts(db)]);
  return { lines, accounts };
}

export { computePnl };

export async function listCampaignOptions() {
  const db = await createClient();
  const { data } = await db.from("fin_campaigns").select("id, code, name").order("start_date", { ascending: false });
  return data ?? [];
}

import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  computePnl,
  getAccountBalances,
  getFinanceSettings,
  getInventoryValuation,
  getLedgerLines,
  type Line,
} from "@/lib/finance/queries";
import { getIncomeTaxSummary, listCompliance } from "@/lib/finance/tax-queries";
import { addDays, daysBetween, dhakaToday } from "@/lib/finance/period";
import { fromPaisa, isMoneyAccount, type FinAccount, type FinanceSettings } from "@/lib/finance/types";

const round2 = (n: number) => Math.round(n * 100) / 100;
const codeMap = (accounts: FinAccount[]) => new Map(accounts.map((a) => [a.id, a.code]));
const monthStart = (d: string) => `${d.slice(0, 7)}-01`;
const monthEnd = (m: string) => {
  const d = new Date(`${m.slice(0, 7)}-01T00:00:00Z`);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
};
const addMonths = (d: string, n: number) => {
  const x = new Date(`${d}T00:00:00Z`);
  const day = x.getUTCDate();
  const t = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + n, 1));
  const last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate();
  t.setUTCDate(Math.min(day, last));
  return t.toISOString().slice(0, 10);
};

// ───────────────────────── Ageing (FIFO) ─────────────────────────

export interface AgedItem {
  sourceId: string | null;
  entryId: string;
  date: string;
  amount: number; // still open, taka
  ageDays: number;
}

/** Open items on an account, oldest first: increases matched against later decreases first-in, first-out. */
function ageAccount(lines: Line[], accountId: string, side: "debit" | "credit", today: string): AgedItem[] {
  const rows = lines.filter((l) => l.accountId === accountId).sort((a, b) => a.date.localeCompare(b.date));
  const sign = side === "debit" ? 1 : -1;
  const opens: AgedItem[] = [];
  let reductions = 0;
  for (const l of rows) {
    const v = l.net * sign;
    if (v > 0) opens.push({ sourceId: l.sourceId, entryId: l.entryId, date: l.date, amount: v, ageDays: daysBetween(l.date, today) });
    else reductions += -v;
  }
  const out: AgedItem[] = [];
  for (const o of opens) {
    const take = Math.min(o.amount, reductions);
    reductions -= take;
    const left = o.amount - take;
    if (left > 0) out.push({ ...o, amount: fromPaisa(left) });
  }
  return out;
}

export async function getAgeing() {
  const today = dhakaToday();
  const [{ lines, accounts }, settings] = await Promise.all([getLedgerLines({ to: today }), getFinanceSettings()]);
  const id = (c: string) => accounts.find((a) => a.code === c)?.id ?? "";
  const cod = ageAccount(lines, id("1050"), "debit", today);
  const receivables = ageAccount(lines, id("1100"), "debit", today);
  const payables = ageAccount(lines, id("2000"), "credit", today);
  return { today, settings, cod, receivables, payables };
}

// ───────────────────────── Cash forecast ─────────────────────────

export interface ForecastEvent {
  date: string;
  label: string;
  group: string;
  amount: number; // + in, − out
  basis: "recorded" | "planned" | "assumption";
}

export async function getCashForecast(horizon: 7 | 30 | 90) {
  const db = await createClient();
  const { today, settings, cod, receivables, payables } = await getAgeing();
  const end = addDays(today, horizon);
  const [balances, { data: planned }, compliance] = await Promise.all([
    getAccountBalances(today),
    db.from("fin_planned_items").select("*").eq("status", "planned").lte("expected_date", end),
    listCompliance({ status: "open" }),
  ]);
  const cash = balances.filter(isMoneyAccount).reduce((s, a) => s + a.balance, 0);
  const events: ForecastEvent[] = [];
  const clamp = (d: string) => (d < today ? today : d);

  for (const c of cod) {
    const d = clamp(addDays(c.date, settings.codSettlementDays));
    if (d <= end) events.push({ date: d, label: "COD settlement from courier", group: "COD with couriers", amount: c.amount, basis: "assumption" });
  }
  for (const r of receivables) {
    const d = clamp(addDays(r.date, settings.codSettlementDays));
    if (d <= end) events.push({ date: d, label: "Customer payment due", group: "Delivered orders not yet paid", amount: r.amount, basis: "assumption" });
  }
  for (const p of payables) {
    const d = clamp(addDays(p.date, settings.supplierTermsDays));
    if (d <= end) events.push({ date: d, label: "Supplier payment due", group: "Supplier payables", amount: -p.amount, basis: "assumption" });
  }
  const taxDue = (kind: string) => compliance.filter((c) => c.kind === kind || c.kind === "tax_payment").sort((a, b) => a.due_date.localeCompare(b.due_date))[0]?.due_date;
  const vatPayable = balances.find((a) => a.code === "2200")?.balance ?? 0;
  const itPayable = balances.find((a) => a.code === "2100")?.balance ?? 0;
  if (vatPayable > 0) {
    const d = taxDue("vat_return");
    if (d && clamp(d) <= end) events.push({ date: clamp(d), label: "VAT payable on filed returns", group: "Tax", amount: -vatPayable, basis: "recorded" });
  }
  if (itPayable > 0) {
    const d = taxDue("income_tax_return");
    if (d && clamp(d) <= end) events.push({ date: clamp(d), label: "Income tax payable", group: "Tax", amount: -itPayable, basis: "recorded" });
  }

  const GROUP: Record<string, string> = {
    inventory_purchase: "Planned inventory purchases",
    supplier_payment: "Planned supplier payments",
    recurring_expense: "Recurring expenses",
    tax: "Tax",
    owner_withdrawal: "Owner withdrawals",
    customer_payment: "Expected customer payments",
    capital: "Owner capital",
    other: "Other planned items",
  };
  for (const p of planned ?? []) {
    const step = p.recurrence === "monthly" ? 1 : p.recurrence === "quarterly" ? 3 : p.recurrence === "yearly" ? 12 : 0;
    let d = p.expected_date;
    for (let i = 0; i < 400 && d <= end; i++) {
      if (d >= today || i === 0) {
        events.push({
          date: clamp(d),
          label: p.title,
          group: GROUP[p.category] ?? "Other planned items",
          amount: (p.direction === "in" ? 1 : -1) * Number(p.amount),
          basis: "planned",
        });
      }
      if (!step) break;
      d = addMonths(d, step);
    }
  }
  events.sort((a, b) => a.date.localeCompare(b.date));

  // Daily running balance.
  const series: { date: string; balance: number }[] = [];
  let bal = cash;
  let lowest = { date: today, balance: cash };
  let i = 0;
  for (let d = today; d <= end; d = addDays(d, 1)) {
    while (i < events.length && events[i].date === d) bal += events[i++].amount;
    series.push({ date: d, balance: round2(bal) });
    if (bal < lowest.balance) lowest = { date: d, balance: round2(bal) };
  }
  const groups = new Map<string, { group: string; amount: number; basis: Set<string> }>();
  for (const e of events) {
    const g = groups.get(e.group) ?? { group: e.group, amount: 0, basis: new Set() };
    g.amount += e.amount;
    g.basis.add(e.basis);
    groups.set(e.group, g);
  }
  const totalIn = events.filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0);
  const totalOut = -events.filter((e) => e.amount < 0).reduce((s, e) => s + e.amount, 0);
  const daysBelowReserve = settings.minCashReserve > 0 ? series.filter((p) => p.balance < settings.minCashReserve).length : 0;
  return {
    today,
    end,
    horizon,
    opening: round2(cash),
    totalIn: round2(totalIn),
    totalOut: round2(totalOut),
    closing: round2(cash + totalIn - totalOut),
    lowest,
    daysBelowReserve,
    events,
    groups: [...groups.values()].map((g) => ({ group: g.group, amount: round2(g.amount), basis: [...g.basis] })),
    series,
    settings,
  };
}

// ───────────────────────── Working capital ─────────────────────────

export async function getWorkingCapital() {
  const today = dhakaToday();
  const [balances, { lines, accounts }] = await Promise.all([getAccountBalances(today), getLedgerLines({ from: addDays(today, -89), to: today })]);
  const b = (code: string) => balances.find((a) => a.code === code)?.balance ?? 0;
  const pnl90 = computePnl(lines, accounts);
  const cash = balances.filter(isMoneyAccount).reduce((s, a) => s + a.balance, 0);
  const tied = {
    inventory: b("1200"),
    supplierAdvances: b("1300"),
    pendingCod: b("1050"),
    receivables: Math.max(0, b("1100")),
    advanceTax: b("1400"),
  };
  const owed = { supplierPayables: b("2000"), otherPayables: b("2900"), taxPayable: b("2100") + b("2200"), customerPrepayments: Math.max(0, -b("1100")) };
  const currentAssets = Object.values(tied).reduce((s, v) => s + v, 0) + cash;
  const currentLiabilities = Object.values(owed).reduce((s, v) => s + v, 0);
  const dailyCogs = pnl90.cogs / 90;
  return {
    cash,
    tied,
    owed,
    workingCapital: currentAssets - currentLiabilities,
    tiedUp: Object.values(tied).reduce((s, v) => s + v, 0),
    currentRatio: currentLiabilities > 0 ? currentAssets / currentLiabilities : null,
    inventoryDays: dailyCogs > 0 ? tied.inventory / dailyCogs : null,
  };
}

// ───────────────────────── Inventory risk ─────────────────────────

export interface InventoryRiskRow {
  variantId: string;
  product: string;
  sku: string;
  availableQty: number;
  availableValue: number;
  sold30: number;
  sold90: number;
  lastSoldAt: string | null;
  oldestBatch: string | null;
  daysOfCover: number | null;
  flags: ("slow" | "dead" | "overstock" | "shortage" | "margin_down" | "cost_up")[];
  marginNow: number | null;
  marginBefore: number | null;
  costChangePct: number | null;
}

export async function getInventoryRisk() {
  const db = await createClient();
  const today = dhakaToday();
  const settings = await getFinanceSettings(db);
  const [{ rows }, { data: batches }, { data: items }] = await Promise.all([
    getInventoryValuation(),
    db.from("inventory_batches").select("variant_id, purchase_date, landed_unit_cost, product_variants(reorder_threshold)").order("purchase_date"),
    db
      .from("order_items")
      .select("variant_id, quantity, unit_price, unit_cost_at_sale, orders!inner(status, updated_at)")
      .eq("orders.status", "delivered")
      .gte("orders.updated_at", `${addDays(today, -180)}T00:00:00+06:00`),
  ]);
  type B = { variant_id: string; purchase_date: string; landed_unit_cost: number | null; product_variants: { reorder_threshold: number } | { reorder_threshold: number }[] | null };
  const byVariant = new Map<string, B[]>();
  for (const b of (batches ?? []) as unknown as B[]) byVariant.set(b.variant_id, [...(byVariant.get(b.variant_id) ?? []), b]);
  type I = { variant_id: string; quantity: number; unit_price: number; unit_cost_at_sale: number | null; orders: { updated_at: string } | { updated_at: string }[] };
  const sales = new Map<string, { d: string; q: number; m: number; rev: number }[]>();
  for (const it of (items ?? []) as unknown as I[]) {
    const o = Array.isArray(it.orders) ? it.orders[0] : it.orders;
    const d = o.updated_at.slice(0, 10);
    sales.set(it.variant_id, [
      ...(sales.get(it.variant_id) ?? []),
      { d, q: it.quantity, rev: it.quantity * Number(it.unit_price), m: it.quantity * (Number(it.unit_price) - Number(it.unit_cost_at_sale ?? 0)) },
    ]);
  }
  const d30 = addDays(today, -30);
  const d90 = addDays(today, -90);

  const out: InventoryRiskRow[] = rows.map((r) => {
    const s = sales.get(r.variantId) ?? [];
    const sold30 = s.filter((x) => x.d >= d30).reduce((a, x) => a + x.q, 0);
    const sold90 = s.filter((x) => x.d >= d90).reduce((a, x) => a + x.q, 0);
    const bs = byVariant.get(r.variantId) ?? [];
    const oldest = bs[0]?.purchase_date ?? null;
    const daily = sold90 / 90;
    const cover = daily > 0 ? r.availableQty / daily : null;
    const lastSold = r.lastSoldAt?.slice(0, 10) ?? null;
    const sinceSale = lastSold ? daysBetween(lastSold, today) : oldest ? daysBetween(oldest, today) : 0;
    const margin = (arr: typeof s) => {
      const rev = arr.reduce((a, x) => a + x.rev, 0);
      return rev > 0 ? (arr.reduce((a, x) => a + x.m, 0) / rev) * 100 : null;
    };
    const marginNow = margin(s.filter((x) => x.d >= d30));
    const marginBefore = margin(s.filter((x) => x.d < d30 && x.d >= addDays(today, -120)));
    const landed = bs.map((b) => Number(b.landed_unit_cost ?? 0)).filter((x) => x > 0);
    const costChangePct = landed.length >= 2 && landed[landed.length - 2] > 0 ? ((landed[landed.length - 1] - landed[landed.length - 2]) / landed[landed.length - 2]) * 100 : null;
    const flags: InventoryRiskRow["flags"] = [];
    const onHand = r.availableQty > 0;
    const old = (days: number) => (oldest ? daysBetween(oldest, today) >= days : false);
    if (onHand && sinceSale >= settings.deadStockDays && old(settings.deadStockDays)) flags.push("dead");
    else if (onHand && sinceSale >= settings.slowMovingDays && old(settings.slowMovingDays)) flags.push("slow");
    if (onHand && cover !== null && cover > settings.deadStockDays) flags.push("overstock");
    if (r.lowStock && sold90 > 0) flags.push("shortage");
    if (marginNow !== null && marginBefore !== null && marginBefore - marginNow >= 5) flags.push("margin_down");
    if (costChangePct !== null && costChangePct >= 5) flags.push("cost_up");
    return {
      variantId: r.variantId,
      product: r.product + (r.label ? ` · ${r.label}` : ""),
      sku: r.sku,
      availableQty: r.availableQty,
      availableValue: r.availableValue,
      sold30,
      sold90,
      lastSoldAt: lastSold,
      oldestBatch: oldest,
      daysOfCover: cover,
      flags,
      marginNow,
      marginBefore,
      costChangePct,
    };
  });
  return { rows: out, settings, today };
}

// ───────────────────────── Sales and customer metrics ─────────────────────────

export async function getSalesMetrics() {
  const db = await createClient();
  const today = dhakaToday();
  const from = addDays(today, -59);
  const mid = addDays(today, -29);
  const [{ data: orders }, { lines, accounts }] = await Promise.all([
    db.from("orders").select("id, customer_id, status, payment_method, shipment_status, placed_at, total").gte("placed_at", `${from}T00:00:00+06:00`),
    getLedgerLines({ from, to: today }),
  ]);
  const { data: firstOrders } = await db.from("orders").select("customer_id, placed_at").order("placed_at", { ascending: true });
  const firstBy = new Map<string, string>();
  for (const o of firstOrders ?? []) if (o.customer_id && !firstBy.has(o.customer_id)) firstBy.set(o.customer_id, o.placed_at.slice(0, 10));

  const win = (a: string, b: string) => {
    const os = (orders ?? []).filter((o) => o.placed_at.slice(0, 10) >= a && o.placed_at.slice(0, 10) <= b);
    const placed = os.length;
    const cancelled = os.filter((o) => o.status === "cancelled").length;
    const returned = os.filter((o) => o.status === "returned").length;
    const delivered = os.filter((o) => o.status === "delivered").length;
    const codShipped = os.filter((o) => o.payment_method === "cod" && ["delivered", "returned"].includes(o.status)).length;
    const codRejected = os.filter((o) => o.payment_method === "cod" && o.status === "returned").length;
    const pnl = computePnl(lines.filter((l) => l.date >= a && l.date <= b), accounts);
    const codes = codeMap(accounts);
    const marketing = lines.filter((l) => l.date >= a && l.date <= b && ["6000", "6010", "6020"].includes(codes.get(l.accountId) ?? "")).reduce((s, l) => s + l.net, 0);
    const newCustomers = [...firstBy.values()].filter((d) => d >= a && d <= b).length;
    return {
      placed,
      cancelled,
      returned,
      delivered,
      cancellationRate: placed ? (cancelled / placed) * 100 : null,
      returnRate: delivered + returned ? (returned / (delivered + returned)) * 100 : null,
      codRejectionRate: codShipped ? (codRejected / codShipped) * 100 : null,
      aov: pnl.metrics.aov,
      contributionPerOrder: pnl.metrics.contributionPerOrder,
      marketing: fromPaisa(marketing),
      newCustomers,
      cac: newCustomers ? fromPaisa(marketing) / newCustomers : null,
    };
  };
  return { current: win(mid, today), previous: win(from, addDays(mid, -1)), from, mid, today };
}

// ───────────────────────── Budgets and targets ─────────────────────────

export const BUDGET_AREAS: { area: string; label: string; codes: string[] }[] = [
  { area: "inventory", label: "Inventory procurement", codes: [] },
  { area: "marketing", label: "Marketing", codes: ["6000", "6010", "6020"] },
  { area: "packaging", label: "Packaging", codes: ["6030"] },
  { area: "delivery", label: "Delivery", codes: ["6040"] },
  { area: "software", label: "Software and hosting", codes: ["6050", "6060"] },
  { area: "operations", label: "Operations", codes: ["6070", "6080", "6100"] },
  { area: "staff", label: "Staff", codes: ["6090"] },
  { area: "other", label: "Other expenses", codes: ["5020", "7000", "7010", "7020", "7500", "7510", "7520", "8000"] },
];

export async function getBudgetMonth(month: string) {
  const db = await createClient();
  const from = monthStart(month);
  const to = monthEnd(month);
  const [{ data: budgets }, { lines, accounts }] = await Promise.all([db.from("fin_budgets").select("area, amount").eq("month", from), getLedgerLines({ from, to })]);
  const codes = codeMap(accounts);
  const inv = accounts.find((a) => a.code === "1200")?.id;
  const rows = BUDGET_AREAS.map((b) => {
    const actual =
      b.area === "inventory"
        ? lines.filter((l) => l.kind === "stock_sync" && l.accountId === inv && l.net > 0).reduce((s, l) => s + l.net, 0)
        : lines.filter((l) => b.codes.includes(codes.get(l.accountId) ?? "")).reduce((s, l) => s + l.net, 0);
    const budget = Number(budgets?.find((x) => x.area === b.area)?.amount ?? 0);
    const has = budgets?.some((x) => x.area === b.area) ?? false;
    return { ...b, budget: has ? budget : null, actual: fromPaisa(actual) };
  });
  return { from, to, rows };
}

export const TARGET_METRICS: { metric: string; label: string; money: boolean; lowerIsBetter?: boolean }[] = [
  { metric: "revenue", label: "Revenue", money: true },
  { metric: "net_profit", label: "Net profit", money: true },
  { metric: "delivered_orders", label: "Delivered orders", money: false },
  { metric: "inventory_investment", label: "Inventory investment", money: true, lowerIsBetter: true },
  { metric: "expense_limit", label: "Total expenses", money: true, lowerIsBetter: true },
  { metric: "owner_reward", label: "Owner reward taken", money: true },
];

export async function getTargetsMonth(month: string) {
  const db = await createClient();
  const from = monthStart(month);
  const to = monthEnd(month);
  const [{ data: targets }, { lines, accounts }] = await Promise.all([db.from("fin_targets").select("metric, target").eq("month", from), getLedgerLines({ from, to })]);
  const pnl = computePnl(lines, accounts);
  const codes = codeMap(accounts);
  const inv = accounts.find((a) => a.code === "1200")?.id;
  const actual: Record<string, number> = {
    revenue: pnl.netSales + pnl.otherIncome,
    net_profit: pnl.netProfit,
    delivered_orders: pnl.deliveredOrders,
    inventory_investment: fromPaisa(lines.filter((l) => l.kind === "stock_sync" && l.accountId === inv && l.net > 0).reduce((s, l) => s + l.net, 0)),
    expense_limit: pnl.cogs + pnl.opex + pnl.otherExpenses + pnl.incomeTax,
    owner_reward: fromPaisa(lines.filter((l) => codes.get(l.accountId) === "3100").reduce((s, l) => s + l.net, 0)),
  };
  return {
    from,
    to,
    rows: TARGET_METRICS.map((t) => {
      const target = targets?.find((x) => x.metric === t.metric);
      return { ...t, target: target ? Number(target.target) : null, actual: actual[t.metric] };
    }),
  };
}

// ───────────────────────── Capital ─────────────────────────

export async function getCapitalSummary() {
  const db = await createClient();
  const today = dhakaToday();
  const [{ lines, accounts }, { data: allocations }, balances] = await Promise.all([
    getLedgerLines({ to: today }),
    db.from("fin_profit_allocations").select("*").order("created_at", { ascending: false }),
    getAccountBalances(today),
  ]);
  const codes = codeMap(accounts);
  const contributions = lines
    .filter((l) => ["3000", "3900"].includes(codes.get(l.accountId) ?? "") && l.net < 0)
    .sort((a, b) => a.date.localeCompare(b.date));
  const initial = contributions[0] ? fromPaisa(-contributions[0].net) : 0;
  const totalInvested = fromPaisa(-lines.filter((l) => ["3000", "3900"].includes(codes.get(l.accountId) ?? "")).reduce((s, l) => s + l.net, 0));
  const withdrawals = fromPaisa(lines.filter((l) => codes.get(l.accountId) === "3100").reduce((s, l) => s + l.net, 0));
  const lifetime = computePnl(lines, accounts);
  const assets = balances.filter((a) => a.type === "asset").reduce((s, a) => s + a.balance, 0);
  const liabilities = balances.filter((a) => a.type === "liability").reduce((s, a) => s + a.balance, 0);
  const cash = balances.filter(isMoneyAccount).reduce((s, a) => s + a.balance, 0);
  const allocs = (allocations ?? []).map((a) => ({ ...a, net_profit: Number(a.net_profit), founder_reward: Number(a.founder_reward), reinvestment: Number(a.reinvestment), reserve: Number(a.reserve) }));
  return {
    initial,
    additional: totalInvested - initial,
    totalInvested,
    withdrawals,
    lifetimeProfit: lifetime.netProfit,
    netWorth: assets - liabilities,
    cash,
    deployed: assets - liabilities - cash,
    reinvested: allocs.reduce((s, a) => s + a.reinvestment, 0),
    reserved: allocs.reduce((s, a) => s + a.reserve, 0),
    founderAllocated: allocs.reduce((s, a) => s + a.founder_reward, 0),
    allocations: allocs,
  };
}

// ───────────────────────── Campaigns ─────────────────────────

export interface CampaignResult {
  id: string;
  code: string;
  name: string;
  start: string;
  end: string;
  products: number;
  totalOrders: number;
  delivered: number;
  cancelled: number;
  grossSales: number;
  discounts: number;
  productCost: number;
  marketing: number;
  delivery: number;
  packaging: number;
  other: number;
  netProfit: number;
  margin: number | null;
}

export async function getCampaignResults(): Promise<CampaignResult[]> {
  const db = await createClient();
  const { data: campaigns } = await db.from("fin_campaigns").select("*").order("start_date", { ascending: false });
  if (!campaigns?.length) return [];
  const minStart = campaigns.reduce((m, c) => (c.start_date < m ? c.start_date : m), campaigns[0].start_date);
  const [{ data: orders }, { data: entries }, { data: variants }] = await Promise.all([
    db
      .from("orders")
      .select("id, status, placed_at, subtotal, discount, order_items(variant_id, quantity, unit_price, unit_cost_at_sale)")
      .gte("placed_at", `${minStart}T00:00:00+06:00`),
    db.from("fin_entries").select("campaign_id, status, fin_entry_lines(debit, credit, fin_accounts(code, type))").not("campaign_id", "is", null).eq("status", "posted"),
    db.from("product_variants").select("id, product_id, products(category_id)"),
  ]);
  type V = { id: string; product_id: string; products: { category_id: string | null } | { category_id: string | null }[] | null };
  const variantInfo = new Map(
    ((variants ?? []) as unknown as V[]).map((v) => [v.id, { product: v.product_id, category: (Array.isArray(v.products) ? v.products[0] : v.products)?.category_id ?? null }])
  );
  type O = { id: string; status: string; placed_at: string; subtotal: number; discount: number; order_items: { variant_id: string; quantity: number; unit_price: number; unit_cost_at_sale: number | null }[] };
  type E = { campaign_id: string; fin_entry_lines: { debit: number; credit: number; fin_accounts: { code: string; type: string } | { code: string; type: string }[] | null }[] };

  return campaigns.map((c) => {
    const inScope = (variantId: string) => {
      const v = variantInfo.get(variantId);
      if (!v) return false;
      if (!c.product_ids.length && !c.category_ids.length) return true;
      return c.product_ids.includes(v.product) || (!!v.category && c.category_ids.includes(v.category));
    };
    const os = ((orders ?? []) as unknown as O[]).filter((o) => {
      const d = o.placed_at.slice(0, 10);
      return d >= c.start_date && d <= c.end_date && o.order_items.some((i) => inScope(i.variant_id));
    });
    let gross = 0;
    let disc = 0;
    let cost = 0;
    for (const o of os.filter((x) => x.status === "delivered")) {
      const items = o.order_items.filter((i) => inScope(i.variant_id));
      const value = items.reduce((s, i) => s + i.quantity * Number(i.unit_price), 0);
      gross += value;
      disc += Number(o.subtotal) > 0 ? (Number(o.discount) * value) / Number(o.subtotal) : 0;
      cost += items.reduce((s, i) => s + i.quantity * Number(i.unit_cost_at_sale ?? 0), 0);
    }
    const exp = { marketing: 0, delivery: 0, packaging: 0, other: 0 };
    for (const e of ((entries ?? []) as unknown as E[]).filter((x) => x.campaign_id === c.id)) {
      for (const l of e.fin_entry_lines) {
        const a = Array.isArray(l.fin_accounts) ? l.fin_accounts[0] : l.fin_accounts;
        if (a?.type !== "expense") continue;
        const v = Number(l.debit) - Number(l.credit);
        if (["6000", "6010", "6020"].includes(a.code)) exp.marketing += v;
        else if (a.code === "6040") exp.delivery += v;
        else if (a.code === "6030") exp.packaging += v;
        else exp.other += v;
      }
    }
    const net = gross - disc - cost - exp.marketing - exp.delivery - exp.packaging - exp.other;
    return {
      id: c.id,
      code: c.code,
      name: c.name,
      start: c.start_date,
      end: c.end_date,
      products: c.product_ids.length + c.category_ids.length,
      totalOrders: os.length,
      delivered: os.filter((o) => o.status === "delivered").length,
      cancelled: os.filter((o) => o.status === "cancelled").length,
      grossSales: round2(gross),
      discounts: round2(disc),
      productCost: round2(cost),
      marketing: round2(exp.marketing),
      delivery: round2(exp.delivery),
      packaging: round2(exp.packaging),
      other: round2(exp.other),
      netProfit: round2(net),
      margin: gross - disc > 0 ? (net / (gross - disc)) * 100 : null,
    };
  });
}

// ───────────────────────── Break-even inputs ─────────────────────────

/** Averages of the last three complete months, as starting assumptions for the calculator. */
export async function getBreakEvenBaseline() {
  const today = dhakaToday();
  const thisMonth = monthStart(today);
  const from = addMonths(thisMonth, -3);
  const to = addDays(thisMonth, -1);
  const [{ lines, accounts }, balances] = await Promise.all([getLedgerLines({ from, to }), getAccountBalances(today)]);
  const pnl = computePnl(lines, accounts);
  const codes = codeMap(accounts);
  const sum = (cs: string[]) => fromPaisa(lines.filter((l) => cs.includes(codes.get(l.accountId) ?? "")).reduce((s, l) => s + l.net, 0));
  const variable = sum(["6030", "6040", "7010", "7020"]);
  const fixed = (pnl.opex - variable) / 3;
  const money = new Set(accounts.filter(isMoneyAccount).map((a) => a.id));
  const netCash = fromPaisa(lines.filter((l) => money.has(l.accountId) && !["opening_balance", "owner_capital"].includes(l.kind)).reduce((s, l) => s + l.net, 0)) / 3;
  return {
    from,
    to,
    months: 3,
    fixedMonthly: round2(Math.max(0, fixed)),
    contributionPerOrder: pnl.metrics.contributionPerOrder,
    aov: pnl.metrics.aov,
    ordersPerMonth: pnl.deliveredOrders / 3,
    cash: round2(balances.filter(isMoneyAccount).reduce((s, a) => s + a.balance, 0)),
    netCashPerMonth: round2(netCash),
    inventory: balances.find((a) => a.code === "1200")?.balance ?? 0,
    cogsMonthly: round2(pnl.cogs / 3),
  };
}

// ───────────────────────── Risk detection ─────────────────────────

export type RiskCategory = "cash" | "profitability" | "inventory" | "sales" | "compliance";
export type RiskSeverity = "critical" | "high" | "medium" | "low";

export interface DetectedRisk {
  key: string;
  category: RiskCategory;
  severity: RiskSeverity;
  title: string;
  description: string;
  impact: number | null;
  recommendation: string;
  actionHref: string | null;
  data: Record<string, unknown>;
}

const fmt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;
const pctS = (n: number) => `${n.toFixed(1)}%`;

export async function detectRisks(): Promise<DetectedRisk[]> {
  const db = await createClient();
  const today = dhakaToday();
  const settings: FinanceSettings = await getFinanceSettings(db);
  const [forecast30, ageing, wc, inv, sales, tax, compliance, monthLines, prevMonthLines] = await Promise.all([
    getCashForecast(30),
    getAgeing(),
    getWorkingCapital(),
    getInventoryRisk(),
    getSalesMetrics(),
    getIncomeTaxSummary(),
    listCompliance({ status: "open" }),
    getLedgerLines({ from: addDays(today, -29), to: today }),
    getLedgerLines({ from: addDays(today, -59), to: addDays(today, -30) }),
  ]);
  const out: DetectedRisk[] = [];
  const add = (r: DetectedRisk) => out.push(r);
  const cur = computePnl(monthLines.lines, monthLines.accounts);
  const prev = computePnl(prevMonthLines.lines, prevMonthLines.accounts);

  // Cash
  if (settings.minCashReserve > 0 && wc.cash < settings.minCashReserve)
    add({
      key: "cash.below_reserve",
      category: "cash",
      severity: "critical",
      title: "Cash is below your minimum reserve",
      description: `Available cash is ${fmt(wc.cash)}; your reserve is ${fmt(settings.minCashReserve)}.`,
      impact: wc.cash - settings.minCashReserve,
      recommendation: "Pause non-essential spending, chase COD settlements and receivables, or add capital.",
      actionHref: "/admin/finance/cash-flow",
      data: { cash: wc.cash, reserve: settings.minCashReserve },
    });
  if (forecast30.lowest.balance < 0)
    add({
      key: "cash.forecast_negative",
      category: "cash",
      severity: "critical",
      title: "Upcoming payments are more than the cash you'll have",
      description: `The 30-day forecast drops to ${fmt(forecast30.lowest.balance)} on ${forecast30.lowest.date}, based on recorded payables, planned items and your settlement assumptions.`,
      impact: forecast30.lowest.balance,
      recommendation: "Move planned purchases later, agree longer supplier terms, or arrange capital before that date.",
      actionHref: "/admin/finance/intelligence/forecast",
      data: { lowest: forecast30.lowest },
    });
  const plannedStock = forecast30.events.filter((e) => e.group === "Planned inventory purchases").reduce((s, e) => s - e.amount, 0);
  if (plannedStock > 0 && plannedStock > wc.cash)
    add({
      key: "cash.restock_unfunded",
      category: "cash",
      severity: "high",
      title: "Not enough cash for planned restocking",
      description: `Planned inventory purchases in the next 30 days total ${fmt(plannedStock)}; available cash is ${fmt(wc.cash)}.`,
      impact: wc.cash - plannedStock,
      recommendation: "Restock the fastest sellers first, or fund the gap before ordering.",
      actionHref: "/admin/finance/intelligence/forecast",
      data: { plannedStock, cash: wc.cash },
    });
  const oldCod = ageing.cod.filter((c) => c.ageDays > settings.codSettlementDays);
  if (oldCod.length)
    add({
      key: "cash.cod_delayed",
      category: "cash",
      severity: oldCod.some((c) => c.ageDays > settings.codSettlementDays * 2) ? "high" : "medium",
      title: "COD settlements are late",
      description: `${fmt(oldCod.reduce((s, c) => s + c.amount, 0))} collected by couriers is older than your ${settings.codSettlementDays}-day settlement assumption (oldest ${Math.max(...oldCod.map((c) => c.ageDays))} days).`,
      impact: oldCod.reduce((s, c) => s + c.amount, 0),
      recommendation: "Ask the courier for a payout statement and record the settlement.",
      actionHref: "/admin/finance/cod",
      data: { items: oldCod.length },
    });
  const withdrawals30 = fromPaisa(monthLines.lines.filter((l) => monthLines.accounts.find((a) => a.id === l.accountId)?.code === "3100").reduce((s, l) => s + l.net, 0));
  if (withdrawals30 > 0 && ((settings.maxMonthlyWithdrawals !== null && withdrawals30 > settings.maxMonthlyWithdrawals) || withdrawals30 > Math.max(0, cur.netProfit)))
    add({
      key: "cash.withdrawals_high",
      category: "cash",
      severity: "medium",
      title: "Owner withdrawals are above profit",
      description: `You took out ${fmt(withdrawals30)} in the last 30 days; net profit for the same days was ${fmt(cur.netProfit)}${settings.maxMonthlyWithdrawals !== null ? ` and your limit is ${fmt(settings.maxMonthlyWithdrawals)}` : ""}.`,
      impact: Math.max(0, cur.netProfit) - withdrawals30,
      recommendation: "Keep withdrawals within profit so the business doesn't run on its capital.",
      actionHref: "/admin/finance/intelligence/capital",
      data: { withdrawals30, netProfit: cur.netProfit },
    });

  // Profitability
  if (cur.metrics.contributionPerOrder !== null && cur.metrics.contributionPerOrder < 0)
    add({
      key: "profit.negative_contribution",
      category: "profitability",
      severity: "critical",
      title: "Each order is losing money",
      description: `Contribution per delivered order was ${fmt(cur.metrics.contributionPerOrder)} over the last 30 days, after product cost, packaging, courier and payment fees.`,
      impact: cur.metrics.contributionPerOrder * cur.deliveredOrders,
      recommendation: "Review prices, discounts and delivery charges before spending more on ads.",
      actionHref: "/admin/finance/profit-loss",
      data: {},
    });
  if (cur.metrics.grossMargin !== null && prev.metrics.grossMargin !== null && prev.metrics.grossMargin - cur.metrics.grossMargin >= 5)
    add({
      key: "profit.gross_margin_down",
      category: "profitability",
      severity: "medium",
      title: "Gross margin is falling",
      description: `Gross margin moved from ${pctS(prev.metrics.grossMargin)} to ${pctS(cur.metrics.grossMargin)} (last 30 days vs the 30 before).`,
      impact: null,
      recommendation: "Check discounts, product mix and recent landed costs.",
      actionHref: "/admin/finance/profit-loss",
      data: {},
    });
  if (prev.opex > 0 && cur.opex > prev.opex * 1.2 && cur.netSales <= prev.netSales * 1.2)
    add({
      key: "profit.opex_up",
      category: "profitability",
      severity: "medium",
      title: "Operating expenses grew faster than sales",
      description: `Operating expenses rose from ${fmt(prev.opex)} to ${fmt(cur.opex)} while net sales went from ${fmt(prev.netSales)} to ${fmt(cur.netSales)}.`,
      impact: prev.opex - cur.opex,
      recommendation: "Find which categories grew in Expenses and cut what isn't paying back.",
      actionHref: "/admin/finance/expenses",
      data: {},
    });
  if (settings.marketingCapPct !== null && cur.metrics.marketingPct !== null && cur.metrics.marketingPct > settings.marketingCapPct)
    add({
      key: "profit.marketing_over",
      category: "profitability",
      severity: "medium",
      title: "Marketing spend is above your limit",
      description: `Marketing was ${pctS(cur.metrics.marketingPct)} of net sales in the last 30 days; your limit is ${settings.marketingCapPct}%.`,
      impact: null,
      recommendation: "Pause the weakest ads and compare campaign profitability.",
      actionHref: "/admin/finance/intelligence/campaigns",
      data: {},
    });
  if (cur.netSales > prev.netSales * 1.1 && prev.netSales > 0 && cur.netProfit < prev.netProfit)
    add({
      key: "profit.growth_without_profit",
      category: "profitability",
      severity: "medium",
      title: "Sales grew but profit didn't",
      description: `Net sales went from ${fmt(prev.netSales)} to ${fmt(cur.netSales)} while net profit went from ${fmt(prev.netProfit)} to ${fmt(cur.netProfit)}.`,
      impact: cur.netProfit - prev.netProfit,
      recommendation: "Check whether growth came from discounts or paid ads that cost more than they earn.",
      actionHref: "/admin/finance/profit-loss",
      data: {},
    });
  if (settings.minProductMarginPct !== null) {
    const low = inv.rows.filter((r) => r.marginNow !== null && r.marginNow < settings.minProductMarginPct!);
    if (low.length)
      add({
        key: "profit.low_margin_products",
        category: "profitability",
        severity: "low",
        title: `${low.length} product${low.length === 1 ? "" : "s"} below your margin target`,
        description: `${low.slice(0, 3).map((r) => `${r.product} (${pctS(r.marginNow!)})`).join(", ")}${low.length > 3 ? "…" : ""} earned under ${settings.minProductMarginPct}% gross margin in the last 30 days.`,
        impact: null,
        recommendation: "Raise prices, renegotiate cost or stop discounting these.",
        actionHref: "/admin/finance/intelligence/inventory",
        data: { variants: low.map((r) => r.variantId) },
      });
  }

  // Inventory
  const flagged = (f: InventoryRiskRow["flags"][number]) => inv.rows.filter((r) => r.flags.includes(f));
  const dead = flagged("dead");
  if (dead.length)
    add({
      key: "inventory.dead_stock",
      category: "inventory",
      severity: "high",
      title: `${fmt(dead.reduce((s, r) => s + r.availableValue, 0))} in dead stock`,
      description: `${dead.length} item${dead.length === 1 ? " hasn't" : "s haven't"} sold in ${settings.deadStockDays}+ days.`,
      impact: dead.reduce((s, r) => s + r.availableValue, 0),
      recommendation: "Bundle, discount or return these to free up cash.",
      actionHref: "/admin/finance/intelligence/inventory",
      data: { variants: dead.map((r) => r.variantId) },
    });
  const slow = flagged("slow");
  if (slow.length)
    add({
      key: "inventory.slow_moving",
      category: "inventory",
      severity: "medium",
      title: `${fmt(slow.reduce((s, r) => s + r.availableValue, 0))} tied up in slow-moving stock`,
      description: `${slow.length} item${slow.length === 1 ? " hasn't" : "s haven't"} sold in ${settings.slowMovingDays}+ days.`,
      impact: slow.reduce((s, r) => s + r.availableValue, 0),
      recommendation: "Promote these before reordering anything similar.",
      actionHref: "/admin/finance/intelligence/inventory",
      data: { variants: slow.map((r) => r.variantId) },
    });
  const over = flagged("overstock");
  if (over.length)
    add({
      key: "inventory.overstock",
      category: "inventory",
      severity: "medium",
      title: "Overstocked items",
      description: `${over.length} item${over.length === 1 ? " has" : "s have"} more than ${settings.deadStockDays} days of stock at the recent sales rate.`,
      impact: over.reduce((s, r) => s + r.availableValue, 0),
      recommendation: "Hold reorders for these.",
      actionHref: "/admin/finance/intelligence/inventory",
      data: {},
    });
  const short = flagged("shortage");
  if (short.length)
    add({
      key: "inventory.shortage",
      category: "inventory",
      severity: "medium",
      title: `${short.length} selling item${short.length === 1 ? " is" : "s are"} low on stock`,
      description: short.slice(0, 4).map((r) => `${r.product} (${r.availableQty} left)`).join(", "),
      impact: null,
      recommendation: "Reorder before they run out; check the cash forecast first.",
      actionHref: "/admin/inventory?stock=low",
      data: {},
    });
  const costUp = flagged("cost_up");
  if (costUp.length)
    add({
      key: "inventory.cost_up",
      category: "inventory",
      severity: "low",
      title: "Procurement costs went up",
      description: costUp.slice(0, 4).map((r) => `${r.product} +${pctS(r.costChangePct!)}`).join(", "),
      impact: null,
      recommendation: "Check selling prices still cover the new landed cost.",
      actionHref: "/admin/finance/intelligence/inventory",
      data: {},
    });
  const marginDown = flagged("margin_down");
  if (marginDown.length)
    add({
      key: "inventory.margin_down",
      category: "inventory",
      severity: "low",
      title: "Products with falling margins",
      description: marginDown.slice(0, 4).map((r) => `${r.product}: ${pctS(r.marginBefore!)} → ${pctS(r.marginNow!)}`).join(", "),
      impact: null,
      recommendation: "Look at discounts and cost changes on these.",
      actionHref: "/admin/finance/intelligence/inventory",
      data: {},
    });
  if (settings.maxInventoryInvestment !== null && wc.tied.inventory > settings.maxInventoryInvestment)
    add({
      key: "inventory.capital_locked",
      category: "inventory",
      severity: "medium",
      title: "Too much capital in stock",
      description: `Inventory is worth ${fmt(wc.tied.inventory)} at cost; your limit is ${fmt(settings.maxInventoryInvestment)}.`,
      impact: settings.maxInventoryInvestment - wc.tied.inventory,
      recommendation: "Sell down slow items before buying more.",
      actionHref: "/admin/finance/intelligence/working-capital",
      data: {},
    });

  // Sales and customers
  const c = sales.current;
  const p = sales.previous;
  if (settings.maxCancellationRatePct !== null && c.cancellationRate !== null && c.cancellationRate > settings.maxCancellationRatePct)
    add({
      key: "sales.cancellations",
      category: "sales",
      severity: "medium",
      title: "Cancellation rate is above target",
      description: `${pctS(c.cancellationRate)} of orders placed in the last 30 days were cancelled (${c.cancelled} of ${c.placed}); your limit is ${settings.maxCancellationRatePct}%.`,
      impact: null,
      recommendation: "Check cancel reasons on Orders; confirm orders by phone before shipping.",
      actionHref: "/admin/orders?tab=cancelled",
      data: {},
    });
  if (settings.maxReturnRatePct !== null && c.returnRate !== null && c.returnRate > settings.maxReturnRatePct)
    add({
      key: "sales.returns",
      category: "sales",
      severity: "medium",
      title: "Return rate is above target",
      description: `${pctS(c.returnRate)} of shipped orders came back in the last 30 days; your limit is ${settings.maxReturnRatePct}%.`,
      impact: null,
      recommendation: "Read return reasons and fix product photos or descriptions that mislead.",
      actionHref: "/admin/orders?tab=returned",
      data: {},
    });
  if (settings.maxCodRejectionRatePct !== null && c.codRejectionRate !== null && c.codRejectionRate > settings.maxCodRejectionRatePct)
    add({
      key: "sales.cod_rejections",
      category: "sales",
      severity: "medium",
      title: "Too many COD parcels refused",
      description: `${pctS(c.codRejectionRate)} of COD orders that went out came back in the last 30 days; your limit is ${settings.maxCodRejectionRatePct}%.`,
      impact: null,
      recommendation: "Ask for a small advance on COD orders to new customers.",
      actionHref: "/admin/orders",
      data: {},
    });
  if (c.aov !== null && p.aov !== null && c.aov < p.aov * 0.9)
    add({
      key: "sales.aov_down",
      category: "sales",
      severity: "low",
      title: "Average order value is falling",
      description: `From ${fmt(p.aov)} to ${fmt(c.aov)} (last 30 days vs the 30 before).`,
      impact: null,
      recommendation: "Try bundles or a free-delivery threshold.",
      actionHref: "/admin/finance/profit-loss",
      data: {},
    });
  if (c.cac !== null && c.contributionPerOrder !== null && c.cac > c.contributionPerOrder)
    add({
      key: "sales.cac_over_contribution",
      category: "sales",
      severity: "high",
      title: "New customers cost more than a first order earns",
      description: `Marketing per new customer was ${fmt(c.cac)} (${fmt(c.marketing)} ÷ ${c.newCustomers}) against ${fmt(c.contributionPerOrder)} contribution per order.`,
      impact: (c.contributionPerOrder - c.cac) * c.newCustomers,
      recommendation: "Only worth it if customers come back; check repeat orders before scaling ads.",
      actionHref: "/admin/finance/intelligence/campaigns",
      data: {},
    });

  // Financial and compliance
  const oldPay = ageing.payables.filter((x) => x.ageDays > settings.supplierTermsDays);
  if (oldPay.length)
    add({
      key: "compliance.unpaid_suppliers",
      category: "compliance",
      severity: "medium",
      title: "Supplier bills past your payment terms",
      description: `${fmt(oldPay.reduce((s, x) => s + x.amount, 0))} for stock received more than ${settings.supplierTermsDays} days ago isn't recorded as paid.`,
      impact: -oldPay.reduce((s, x) => s + x.amount, 0),
      recommendation: "Pay or record the payment if it's already been made.",
      actionHref: "/admin/finance/transactions/new?kind=supplier_payment",
      data: {},
    });
  if (settings.missingReceiptAbove !== null) {
    const { data: noReceipt } = await db
      .from("fin_entries")
      .select("id, amount")
      .eq("status", "posted")
      .eq("source_type", "manual")
      .in("kind", ["expense", "supplier_payment", "tax_payment"])
      .is("attachment_url", null)
      .gte("amount", settings.missingReceiptAbove);
    if (noReceipt?.length)
      add({
        key: "compliance.missing_receipts",
        category: "compliance",
        severity: "low",
        title: `${noReceipt.length} payment${noReceipt.length === 1 ? "" : "s"} without a receipt`,
        description: `Payments of ${fmt(settings.missingReceiptAbove)} or more have no receipt or invoice attached.`,
        impact: null,
        recommendation: "Upload receipts so your accountant can support these expenses.",
        actionHref: "/admin/finance/transactions",
        data: {},
      });
  }
  {
    const { data: recent } = await db
      .from("fin_entries")
      .select("id, entry_no, kind, amount, counterparty, entry_date, reverses_entry_id")
      .eq("status", "posted")
      .eq("source_type", "manual")
      .gte("entry_date", addDays(today, -90))
      .in("kind", ["expense", "supplier_payment", "tax_payment", "owner_withdrawal"]);
    const { data: revs } = await db.from("fin_entries").select("reverses_entry_id").not("reverses_entry_id", "is", null);
    const reversed = new Set((revs ?? []).map((r) => r.reverses_entry_id));
    const live = (recent ?? []).filter((e) => !reversed.has(e.id));
    const dups: string[] = [];
    for (let i = 0; i < live.length; i++)
      for (let j = i + 1; j < live.length; j++) {
        const a = live[i];
        const b = live[j];
        if (a.kind === b.kind && Number(a.amount) === Number(b.amount) && (a.counterparty ?? "") === (b.counterparty ?? "") && Math.abs(daysBetween(a.entry_date, b.entry_date)) <= 3)
          dups.push(`TXN-${a.entry_no} / TXN-${b.entry_no}`);
      }
    if (dups.length)
      add({
        key: "compliance.duplicate_payments",
        category: "compliance",
        severity: "high",
        title: "Possible duplicate payments",
        description: `Same type, amount and payee within 3 days: ${dups.slice(0, 4).join(", ")}${dups.length > 4 ? "…" : ""}.`,
        impact: null,
        recommendation: "Check each pair; reverse the duplicate if it was entered twice.",
        actionHref: "/admin/finance/transactions",
        data: { pairs: dups },
      });
  }
  for (const item of compliance) {
    const d = daysBetween(today, item.due_date);
    if (d < 0)
      add({
        key: `compliance.overdue.${item.id}`,
        category: "compliance",
        severity: "high",
        title: `Overdue: ${item.title}`,
        description: `Was due ${item.due_date}, ${-d} days ago.`,
        impact: null,
        recommendation: "Handle it or speak to your accountant, then mark it done in the calendar.",
        actionHref: "/admin/finance/tax/calendar",
        data: {},
      });
    else if (d <= item.remind_days)
      add({
        key: `compliance.due.${item.id}`,
        category: "compliance",
        severity: d <= 7 ? "medium" : "low",
        title: `${item.title} due in ${d} days`,
        description: `Due ${item.due_date}.`,
        impact: null,
        recommendation: "Prepare documents and payment in time.",
        actionHref: "/admin/finance/tax/calendar",
        data: {},
      });
  }
  if (tax.remaining !== null && tax.remaining > 0 && tax.estimatedTax !== null)
    add({
      key: `compliance.tax_estimate.${tax.taxYear}`,
      category: "compliance",
      severity: "low",
      title: `Estimated income tax still to pay for ${tax.taxYear}`,
      description: `About ${fmt(tax.remaining)} after advance tax and TDS, based on your tax rules. It's an estimate, not a confirmed liability.`,
      impact: -tax.remaining,
      recommendation: "Set cash aside for it and confirm with your accountant.",
      actionHref: "/admin/finance/tax/income",
      data: {},
    });

  return out;
}

/** Runs detection and syncs the risk register: new risks open, cleared ones auto-resolve, recurring ones reopen. */
export async function syncRiskRegister() {
  const db = await createClient();
  const detected = await detectRisks();
  const now = new Date().toISOString();
  const { data: existing } = await db.from("fin_risk_alerts").select("id, key, status, auto_resolved");
  const byKey = new Map((existing ?? []).map((e) => [e.key, e]));
  for (const r of detected) {
    const e = byKey.get(r.key);
    const row = {
      category: r.category,
      severity: r.severity,
      title: r.title.slice(0, 200),
      description: r.description.slice(0, 1000),
      impact: r.impact === null ? null : round2(r.impact),
      recommendation: r.recommendation.slice(0, 500),
      action_href: r.actionHref,
      data: r.data as never,
      last_detected_at: now,
    };
    if (!e) await db.from("fin_risk_alerts").insert({ key: r.key, ...row });
    else if (e.status === "resolved" && e.auto_resolved) await db.from("fin_risk_alerts").update({ ...row, status: "open", auto_resolved: false, resolved_at: null, resolution_note: null }).eq("id", e.id);
    else await db.from("fin_risk_alerts").update(row).eq("id", e.id);
  }
  const live = new Set(detected.map((r) => r.key));
  for (const e of existing ?? []) {
    if (live.has(e.key)) continue;
    if (e.status !== "resolved")
      await db.from("fin_risk_alerts").update({ status: "resolved", auto_resolved: true, resolved_at: now, resolution_note: "Condition no longer detected" }).eq("id", e.id);
    else if (!e.auto_resolved)
      // Owner resolved it and the condition has now cleared: if it comes back, it should reopen.
      await db.from("fin_risk_alerts").update({ auto_resolved: true }).eq("id", e.id);
  }
  await db.from("app_settings").upsert({ key: "finance_risk_scan", value: { at: now, detected: detected.length } as never, updated_at: now });
  return detected.length;
}

import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  computePnl,
  getAccountBalances,
  getAccounts,
  getCashFlow,
  getExpenseBreakdown,
  getFinanceSettings,
  getInventoryValuation,
  getLedgerLines,
  getPnl,
  getProfitSeries,
  type Pnl,
} from "@/lib/finance/queries";
import { getAgeing, getCampaignResults, getWorkingCapital } from "@/lib/finance/bi";
import { getTaxReport } from "@/lib/finance/tax-report";
import { addDays, defaultGranularity, fmtDate, resolvePeriod, type Period } from "@/lib/finance/period";
import { EXPENSE_GROUP_LABEL, PNL_BASIS, fromPaisa, isMoneyAccount, type FinanceSettings } from "@/lib/finance/types";
import { taxYearLabel, taxYearOf, taxYearRange } from "@/lib/finance/tax";
import { PAYMENT_METHOD_LABEL, CHANNEL_LABEL } from "@/lib/orders/types";

// ───────────────────────── Report model ─────────────────────────

export type CellFormat = "money" | "pct" | "number" | "text" | "date";
export interface Column {
  key: string;
  label: string;
  format?: CellFormat;
}
export type Row = Record<string, string | number | null | undefined> & { _level?: "item" | "subtotal" | "total"; _href?: string; _format?: CellFormat };
export interface Section {
  title: string;
  note?: string;
  columns: Column[];
  rows: Row[];
  empty?: string;
}
export interface Report {
  title: string;
  subtitle: string;
  basis?: string;
  sections: Section[];
  notes?: string[];
  unavailable?: string;
}

export type FilterKind = "period" | "account" | "expenseGroup" | "category" | "asOf";
export interface ReportDef {
  slug: string;
  title: string;
  description: string;
  filters: FilterKind[];
  group: "Statements" | "Sales and costs" | "Assets and obligations" | "Performance";
}

export const REPORTS: ReportDef[] = [
  { slug: "profit-loss", title: "Profit & loss statement", description: "Sales, costs and profit for a period, against the previous period.", filters: ["period"], group: "Statements" },
  { slug: "cash-flow", title: "Cash flow statement", description: "Money in and out of your accounts, by category or for one account.", filters: ["period", "account"], group: "Statements" },
  { slug: "balance-sheet", title: "Balance sheet", description: "What the business owns, owes and the owner's stake on a date.", filters: ["asOf"], group: "Statements" },
  { slug: "revenue", title: "Revenue report", description: "Delivered sales by period, product category, payment method and channel.", filters: ["period", "category"], group: "Sales and costs" },
  { slug: "expenses", title: "Expense report", description: "Costs by category with every transaction behind them.", filters: ["period", "expenseGroup"], group: "Sales and costs" },
  { slug: "campaigns", title: "Campaign profitability", description: "Net profit and margin for each campaign.", filters: [], group: "Sales and costs" },
  { slug: "tax-summary", title: "Tax summary", description: "Tax position for the tax year that contains the end of the period.", filters: ["period"], group: "Statements" },
  { slug: "inventory-valuation", title: "Inventory valuation", description: "Stock at landed cost by product, with expected revenue.", filters: [], group: "Assets and obligations" },
  { slug: "working-capital", title: "Working capital", description: "Capital tied up in stock, COD and receivables against what's owed.", filters: [], group: "Assets and obligations" },
  { slug: "supplier-payments", title: "Supplier payment report", description: "Stock received, payments made and balance owed per supplier.", filters: ["period"], group: "Assets and obligations" },
  { slug: "receivables", title: "Customer receivables", description: "Unpaid delivered orders and COD still with couriers, by age.", filters: [], group: "Assets and obligations" },
  { slug: "bank-reconciliation", title: "Bank reconciliation", description: "Ledger against bank statements: matched, unmatched and duplicates.", filters: ["period", "account"], group: "Assets and obligations" },
  { slug: "monthly-performance", title: "Monthly business performance", description: "Twelve months of sales, profit, margins, orders and cash.", filters: ["asOf"], group: "Performance" },
  { slug: "annual-summary", title: "Annual financial summary", description: "The fiscal year in one page: results, cash and position.", filters: ["asOf"], group: "Performance" },
];

export interface ReportParams {
  period?: string;
  from?: string;
  to?: string;
  account?: string;
  group?: string;
  category?: string;
  asOf?: string;
}

const money = (n: number) => Math.round(n * 100) / 100;
const pctOf = (a: number, b: number) => (b ? (a / b) * 100 : null);
const one = <T,>(x: T | T[] | null | undefined): T | null => (Array.isArray(x) ? (x[0] ?? null) : (x ?? null));

function pnlRows(cur: Pnl, prev?: Pnl): Row[] {
  const r = (label: string, a: number, b: number | undefined, level?: Row["_level"]): Row => ({ label, current: money(a), previous: b === undefined ? null : money(b), _level: level });
  const prevRow = (code: string, rows: { code: string; amount: number }[] | undefined) => rows?.find((x) => x.code === code)?.amount ?? (prev ? 0 : undefined);
  const out: Row[] = [];
  cur.salesRows.forEach((x) => out.push(r(x.name, x.amount, prevRow(x.code, prev?.salesRows))));
  out.push(r("Gross sales", cur.grossSales, prev?.grossSales, "subtotal"));
  out.push(r("Discounts", -cur.discounts, prev ? -prev.discounts : undefined));
  out.push(r("Sales returns and refunds", -cur.returns, prev ? -prev.returns : undefined));
  out.push(r("Net sales", cur.netSales, prev?.netSales, "subtotal"));
  cur.cogsRows.forEach((x) => out.push(r(x.name, -x.amount, prev ? -(prevRow(x.code, prev.cogsRows) ?? 0) : undefined)));
  out.push(r("Gross profit", cur.grossProfit, prev?.grossProfit, "subtotal"));
  for (const g of cur.opexGroups) {
    const pg = prev?.opexGroups.find((x) => x.group === g.group);
    g.rows.forEach((x) => out.push(r(x.name, -x.amount, prev ? -(prevRow(x.code, pg?.rows) ?? 0) : undefined)));
  }
  out.push(r("Total operating expenses", -cur.opex, prev ? -prev.opex : undefined, "subtotal"));
  out.push(r("Operating profit", cur.operatingProfit, prev?.operatingProfit, "subtotal"));
  cur.otherRows.forEach((x) => out.push(r(x.name, x.amount, prev ? (prev.otherRows.find((y) => y.code === x.code)?.amount ?? 0) : undefined)));
  out.push(r("Profit before tax", cur.profitBeforeTax, prev?.profitBeforeTax, "subtotal"));
  out.push(r("Income tax (confirmed)", -cur.incomeTax, prev ? -prev.incomeTax : undefined));
  out.push(r("Net profit", cur.netProfit, prev?.netProfit, "total"));
  return out;
}

const metricRows = (p: Pnl): Row[] => [
  { label: "Gross margin", value: p.metrics.grossMargin },
  { label: "Net margin", value: p.metrics.netMargin },
  { label: "Operating expense ratio", value: p.metrics.opexRatio },
  { label: "COGS % of net sales", value: p.metrics.cogsPct },
  { label: "Marketing % of net sales", value: p.metrics.marketingPct },
];

// ───────────────────────── Builders ─────────────────────────

export async function buildReport(slug: string, params: ReportParams): Promise<{ def: ReportDef; report: Report; period: Period; asOf: string; settings: FinanceSettings }> {
  const def = REPORTS.find((r) => r.slug === slug);
  if (!def) throw new Error("Unknown report");
  const settings = await getFinanceSettings();
  const period = resolvePeriod(params, settings.fiscalYearStartMonth);
  const asOf = params.asOf && /^\d{4}-\d{2}-\d{2}$/.test(params.asOf) ? params.asOf : resolvePeriod({}, settings.fiscalYearStartMonth, "today").to;
  const span = `${fmtDate(period.from)} – ${fmtDate(period.to)}`;
  let report: Report;

  switch (slug) {
    case "profit-loss": {
      const [cur, prev] = await Promise.all([getPnl(period.from, period.to), getPnl(period.prevFrom, period.prevTo)]);
      report = {
        title: def.title,
        subtitle: `${span} · compared with ${period.prevLabel}`,
        basis: PNL_BASIS,
        sections: [
          { title: "Statement", columns: [{ key: "label", label: "" }, { key: "current", label: "This period", format: "money" }, { key: "previous", label: "Previous period", format: "money" }], rows: pnlRows(cur, prev) },
          {
            title: "Metrics",
            columns: [{ key: "label", label: "Metric" }, { key: "value", label: "Value", format: "pct" }],
            rows: [
              ...metricRows(cur),
            ],
          },
          {
            title: "Orders",
            columns: [{ key: "label", label: "" }, { key: "value", label: "Value", format: "money" }],
            rows: [
              { label: "Delivered orders", value: cur.deliveredOrders, _format: "number" },
              { label: "Average order value", value: cur.metrics.aov === null ? null : money(cur.metrics.aov) },
              { label: "Contribution per order", value: cur.metrics.contributionPerOrder === null ? null : money(cur.metrics.contributionPerOrder) },
            ],
          },
        ],
      };
      break;
    }

    case "cash-flow": {
      if (params.account && params.account !== "all") {
        const db = await createClient();
        const accounts = await getAccounts(db);
        const acc = accounts.find((a) => a.id === params.account);
        if (!acc) throw new Error("Unknown account");
        const [{ lines }, openingBal] = await Promise.all([getLedgerLines({ from: period.from, to: period.to }), getAccountBalances(addDays(period.from, -1), db)]);
        const ids = [...new Set(lines.filter((l) => l.accountId === acc.id).map((l) => l.entryId))];
        const { data: entries } = ids.length ? await db.from("fin_entries").select("id, entry_no, title, entry_date").in("id", ids) : { data: [] };
        const byId = new Map((entries ?? []).map((e) => [e.id, e]));
        let bal = openingBal.find((a) => a.id === acc.id)?.balance ?? 0;
        const rows: Row[] = [{ date: period.from, label: "Opening balance", in: null, out: null, balance: money(bal), _level: "subtotal" }];
        const mine = lines.filter((l) => l.accountId === acc.id).sort((a, b) => a.date.localeCompare(b.date));
        for (const l of mine) {
          const v = fromPaisa(l.net);
          bal += v;
          const e = byId.get(l.entryId);
          rows.push({ date: l.date, label: e ? `TXN-${e.entry_no} · ${e.title}` : "Entry", in: v > 0 ? v : null, out: v < 0 ? -v : null, balance: money(bal), _href: `/admin/finance/transactions/${l.entryId}` });
        }
        rows.push({ date: period.to, label: "Closing balance", in: money(mine.filter((l) => l.net > 0).reduce((s, l) => s + fromPaisa(l.net), 0)), out: money(-mine.filter((l) => l.net < 0).reduce((s, l) => s + fromPaisa(l.net), 0)), balance: money(bal), _level: "total" });
        report = {
          title: `${def.title} · ${acc.name}`,
          subtitle: span,
          sections: [
            {
              title: "Account statement",
              columns: [{ key: "date", label: "Date", format: "date" }, { key: "label", label: "Transaction" }, { key: "in", label: "Money in", format: "money" }, { key: "out", label: "Money out", format: "money" }, { key: "balance", label: "Balance", format: "money" }],
              rows,
            },
          ],
        };
      } else {
        const cf = await getCashFlow(period.from, period.to, defaultGranularity(period.from, period.to));
        report = {
          title: def.title,
          subtitle: span,
          basis: "Money in and out of bank, cash, bKash, Nagad and gateway accounts. Transfers between your own accounts are excluded.",
          sections: [
            {
              title: "Statement",
              columns: [{ key: "label", label: "" }, { key: "amount", label: "Amount", format: "money" }],
              rows: [
                { label: "Opening balance", amount: cf.opening, _level: "subtotal" },
                ...cf.inflows.map((x) => ({ label: x.category, amount: x.amount })),
                { label: "Total cash in", amount: cf.totalIn, _level: "subtotal" },
                ...cf.outflows.map((x) => ({ label: x.category, amount: -x.amount })),
                { label: "Total cash out", amount: -cf.totalOut, _level: "subtotal" },
                { label: "Net cash movement", amount: money(cf.totalIn - cf.totalOut), _level: "subtotal" },
                { label: "Closing balance", amount: cf.closing, _level: "total" },
              ],
            },
            {
              title: "By account",
              columns: [{ key: "label", label: "Account" }, { key: "opening", label: "Opening", format: "money" }, { key: "closing", label: "Closing", format: "money" }],
              rows: cf.accounts.map((a) => ({ label: a.name, opening: a.opening, closing: a.closing })),
            },
            {
              title: "By period",
              columns: [{ key: "label", label: "Period" }, { key: "inflow", label: "In", format: "money" }, { key: "outflow", label: "Out", format: "money" }, { key: "net", label: "Net", format: "money" }, { key: "closing", label: "Closing", format: "money" }],
              rows: cf.series.map((s) => ({ label: s.label, inflow: s.inflow, outflow: s.outflow, net: s.net, closing: s.closing })),
            },
          ],
        };
      }
      break;
    }

    case "balance-sheet": {
      const [bal, { lines, accounts }] = await Promise.all([getAccountBalances(asOf), getLedgerLines({ to: asOf })]);
      const earnings = computePnl(lines, accounts).netProfit;
      const section = (type: string) => bal.filter((a) => a.type === type && a.balance !== 0).map((a) => ({ label: a.name, amount: a.balance }));
      const total = (type: string) => bal.filter((a) => a.type === type).reduce((s, a) => s + a.balance, 0);
      const assets = total("asset");
      const liabilities = total("liability");
      const equity = total("equity");
      report = {
        title: def.title,
        subtitle: `As of ${fmtDate(asOf)}`,
        basis: "From the ledger, accrual basis. Profit to date is all income less all expenses posted up to this date.",
        sections: [
          { title: "Assets", columns: [{ key: "label", label: "" }, { key: "amount", label: "Amount", format: "money" }], rows: [...section("asset"), { label: "Total assets", amount: money(assets), _level: "total" }] },
          { title: "Liabilities", columns: [{ key: "label", label: "" }, { key: "amount", label: "Amount", format: "money" }], rows: [...section("liability"), { label: "Total liabilities", amount: money(liabilities), _level: "total" }] },
          {
            title: "Owner's equity",
            columns: [{ key: "label", label: "" }, { key: "amount", label: "Amount", format: "money" }],
            rows: [...section("equity"), { label: "Profit to date", amount: money(earnings) }, { label: "Total equity", amount: money(equity + earnings), _level: "total" }],
          },
          {
            title: "Check",
            columns: [{ key: "label", label: "" }, { key: "amount", label: "Amount", format: "money" }],
            rows: [
              { label: "Liabilities + equity", amount: money(liabilities + equity + earnings), _level: "subtotal" },
              { label: "Difference from total assets", amount: money(assets - (liabilities + equity + earnings)) },
            ],
          },
        ],
      };
      break;
    }

    case "revenue": {
      const db = await createClient();
      const series = await getProfitSeries(period.from, period.to, defaultGranularity(period.from, period.to));
      const { data: sales } = await db
        .from("fin_entries")
        .select("source_id, payment_method, fin_entry_lines(debit, credit, fin_accounts(code))")
        .eq("kind", "order_sync")
        .eq("status", "posted")
        .gte("entry_date", period.from)
        .lte("entry_date", period.to);
      type S = { source_id: string; payment_method: string | null; fin_entry_lines: { debit: number; credit: number; fin_accounts: { code: string } | { code: string }[] | null }[] };
      const net = new Map<string, number>();
      const method = new Map<string, string>();
      for (const e of (sales ?? []) as unknown as S[]) {
        for (const l of e.fin_entry_lines) {
          const code = one(l.fin_accounts)?.code ?? "";
          if (["4000", "4010", "4100", "4110", "4120"].includes(code)) net.set(e.source_id, (net.get(e.source_id) ?? 0) + Number(l.credit) - Number(l.debit));
        }
        if (e.payment_method) method.set(e.source_id, e.payment_method);
      }
      const ids = [...net.keys()];
      const [{ data: items }, { data: orders }, { data: cats }] = await Promise.all([
        ids.length ? db.from("order_items").select("order_id, quantity, unit_price, product_variants(products(category_id))").in("order_id", ids) : Promise.resolve({ data: [] }),
        ids.length ? db.from("orders").select("id, channel").in("id", ids) : Promise.resolve({ data: [] }),
        db.from("categories").select("id, name"),
      ]);
      const catName = new Map((cats ?? []).map((c) => [c.id, c.name]));
      const byCat = new Map<string, number>();
      type I = { order_id: string; quantity: number; unit_price: number; product_variants: unknown };
      const itemsBy = new Map<string, { cat: string; v: number }[]>();
      for (const it of (items ?? []) as unknown as I[]) {
        const pv = one(it.product_variants as { products: unknown } | null);
        const p = one(pv?.products as { category_id: string | null } | null);
        const arr = itemsBy.get(it.order_id) ?? [];
        arr.push({ cat: p?.category_id ?? "none", v: it.quantity * Number(it.unit_price) });
        itemsBy.set(it.order_id, arr);
      }
      for (const [oid, n] of net) {
        const arr = itemsBy.get(oid) ?? [{ cat: "none", v: 1 }];
        const g = arr.reduce((s, x) => s + x.v, 0) || 1;
        for (const x of arr) byCat.set(x.cat, (byCat.get(x.cat) ?? 0) + (x.v / g) * n);
      }
      const channelOf = new Map((orders ?? []).map((o) => [o.id, o.channel as string]));
      const byMethod = new Map<string, number>();
      const byChannel = new Map<string, number>();
      for (const [oid, n] of net) {
        const m = method.get(oid) ?? "other";
        byMethod.set(m, (byMethod.get(m) ?? 0) + n);
        const c = channelOf.get(oid) ?? "other";
        byChannel.set(c, (byChannel.get(c) ?? 0) + n);
      }
      const total = [...net.values()].reduce((s, v) => s + v, 0);
      const share = (m: Map<string, number>, label: (k: string) => string) =>
        [...m]
          .sort((a, b) => b[1] - a[1])
          .map(([k, v]) => ({ label: label(k), amount: money(v), share: pctOf(v, total) }));
      const cols = (first: string): Column[] => [{ key: "label", label: first }, { key: "amount", label: "Net sales", format: "money" }, { key: "share", label: "Share", format: "pct" }];
      report = {
        title: def.title,
        subtitle: span,
        basis: "Net of discounts, returns and output VAT. A sale counts when its order is delivered; mixed orders are split across categories by item value.",
        sections: [
          {
            title: "By product category",
            columns: cols("Category"),
            rows: share(byCat, (k) => catName.get(k) ?? "Uncategorised").filter((r) => !params.category || params.category === "all" || r.label === catName.get(params.category)),
            empty: "No delivered sales in this period.",
          },
          { title: "By payment method", columns: cols("Method"), rows: share(byMethod, (k) => PAYMENT_METHOD_LABEL[k] ?? k) },
          { title: "By channel", columns: cols("Channel"), rows: share(byChannel, (k) => CHANNEL_LABEL[k as keyof typeof CHANNEL_LABEL] ?? k) },
          {
            title: "Over time",
            columns: [{ key: "label", label: "Period" }, { key: "revenue", label: "Revenue", format: "money" }, { key: "grossProfit", label: "Gross profit", format: "money" }, { key: "netProfit", label: "Net profit", format: "money" }],
            rows: series.map((s) => ({ label: s.label, revenue: money(s.revenue), grossProfit: money(s.grossProfit), netProfit: money(s.netProfit) })),
          },
        ],
        notes: [`Total net sales ${money(total).toLocaleString("en-IN")} across ${net.size} order${net.size === 1 ? "" : "s"}.`],
      };
      break;
    }

    case "expenses": {
      const db = await createClient();
      const breakdown = (await getExpenseBreakdown(period.from, period.to)).filter((b) => !params.group || params.group === "all" || b.group === params.group);
      const accounts = await getAccounts(db);
      const ids = accounts.filter((a) => a.type === "expense" && (!params.group || params.group === "all" || a.fin_group === params.group)).map((a) => a.id);
      const { data: lines } = await db
        .from("fin_entry_lines")
        .select("debit, credit, account_id, fin_entries!inner(id, entry_no, title, entry_date, status, counterparty)")
        .in("account_id", ids)
        .eq("fin_entries.status", "posted")
        .gte("fin_entries.entry_date", period.from)
        .lte("fin_entries.entry_date", period.to)
        .limit(2000);
      const name = new Map(accounts.map((a) => [a.id, a.name]));
      type L = { debit: number; credit: number; account_id: string; fin_entries: { id: string; entry_no: number; title: string; entry_date: string; counterparty: string | null } | { id: string; entry_no: number; title: string; entry_date: string; counterparty: string | null }[] };
      const detail = ((lines ?? []) as unknown as L[])
        .map((l) => ({ l, e: one(l.fin_entries)! }))
        .sort((a, b) => a.e.entry_date.localeCompare(b.e.entry_date))
        .map(({ l, e }) => ({ date: e.entry_date, label: `TXN-${e.entry_no} · ${e.title}`, category: name.get(l.account_id) ?? "", payee: e.counterparty ?? "", amount: money(Number(l.debit) - Number(l.credit)), _href: `/admin/finance/transactions/${e.id}` }));
      const total = breakdown.reduce((s, b) => s + b.amount, 0);
      const groups = new Map<string, number>();
      for (const b of breakdown) groups.set(b.group ?? "other", (groups.get(b.group ?? "other") ?? 0) + b.amount);
      report = {
        title: def.title,
        subtitle: `${span}${params.group && params.group !== "all" ? ` · ${EXPENSE_GROUP_LABEL[params.group as keyof typeof EXPENSE_GROUP_LABEL]}` : ""}`,
        sections: [
          {
            title: "By group",
            columns: [{ key: "label", label: "Group" }, { key: "amount", label: "Amount", format: "money" }, { key: "share", label: "Share", format: "pct" }],
            rows: [...[...groups].map(([g, v]) => ({ label: EXPENSE_GROUP_LABEL[g as keyof typeof EXPENSE_GROUP_LABEL] ?? g, amount: money(v), share: pctOf(v, total) })), { label: "Total", amount: money(total), share: 100, _level: "total" as const }],
            empty: "No expenses in this period.",
          },
          {
            title: "By category",
            columns: [{ key: "label", label: "Category" }, { key: "amount", label: "Amount", format: "money" }, { key: "share", label: "Share", format: "pct" }],
            rows: breakdown.map((b) => ({ label: b.name, amount: b.amount, share: pctOf(b.amount, total) })),
          },
          {
            title: "Transactions",
            columns: [{ key: "date", label: "Date", format: "date" }, { key: "label", label: "Transaction" }, { key: "category", label: "Category" }, { key: "payee", label: "Paid to" }, { key: "amount", label: "Amount", format: "money" }],
            rows: detail,
          },
        ],
      };
      break;
    }

    case "campaigns": {
      const results = await getCampaignResults();
      report = {
        title: def.title,
        subtitle: "All campaigns",
        basis: "Delivered orders placed in each campaign's dates that include its products, less product cost and costs tagged to the campaign.",
        sections: [
          {
            title: "Campaigns",
            columns: [
              { key: "label", label: "Campaign" },
              { key: "dates", label: "Dates" },
              { key: "orders", label: "Delivered / total", },
              { key: "gross", label: "Gross sales", format: "money" },
              { key: "discounts", label: "Discounts", format: "money" },
              { key: "cost", label: "Product cost", format: "money" },
              { key: "marketing", label: "Marketing", format: "money" },
              { key: "delivery", label: "Delivery", format: "money" },
              { key: "packaging", label: "Packaging", format: "money" },
              { key: "other", label: "Other", format: "money" },
              { key: "net", label: "Net profit", format: "money" },
              { key: "margin", label: "Margin", format: "pct" },
            ],
            rows: results.map((r) => ({
              label: `${r.code} · ${r.name}`,
              dates: `${fmtDate(r.start)} – ${fmtDate(r.end)}`,
              orders: `${r.delivered}/${r.totalOrders}`,
              gross: r.grossSales,
              discounts: r.discounts,
              cost: r.productCost,
              marketing: r.marketing,
              delivery: r.delivery,
              packaging: r.packaging,
              other: r.other,
              net: r.netProfit,
              margin: r.margin,
            })),
            empty: "No campaigns yet. Add them in Business intelligence → Campaigns.",
          },
        ],
      };
      break;
    }

    case "tax-summary": {
      const year = taxYearOf(period.to, settings.fiscalYearStartMonth);
      const t = await getTaxReport({ year, scope: "year" });
      const range = taxYearRange(year, settings.fiscalYearStartMonth);
      report = {
        title: def.title,
        subtitle: `Income year ${taxYearLabel(year)} · ${fmtDate(range.from)} – ${fmtDate(range.to)}`,
        basis: "Estimates use the tax rules you entered and are not confirmed liabilities. MIROON doesn't file returns.",
        sections: [
          {
            title: "Summary",
            columns: [{ key: "label", label: "" }, { key: "amount", label: "Amount", format: "money" }],
            rows: [
              { label: "Net sales", amount: t.pnl.netSales },
              { label: "Accounting profit before tax", amount: t.pnl.profitBeforeTax, _level: "subtotal" },
              { label: "Output VAT (filed)", amount: t.vat.output },
              { label: "Input VAT (filed)", amount: -t.vat.input },
              { label: "VAT payable on returns", amount: t.vat.payable, _level: "subtotal" },
              { label: "Advance income tax paid", amount: t.paid.advanceIncomeTax },
              { label: "Tax deducted at source", amount: t.tdsTotal },
              { label: "VAT paid", amount: t.paid.vat },
              { label: "Trade license and fees", amount: t.paid.fees },
              { label: "Estimated income tax", amount: t.income.estimatedTax },
              { label: "Estimated still to pay", amount: t.income.remaining, _level: "total" },
            ],
          },
          {
            title: "Tax payments",
            columns: [{ key: "date", label: "Date", format: "date" }, { key: "label", label: "Payment" }, { key: "for", label: "For" }, { key: "amount", label: "Amount", format: "money" }],
            rows: t.payments.map((p) => ({ date: p.entry_date, label: `TXN-${p.entry_no} · ${p.title}${p.reversed ? " (reversed)" : ""}`, for: p.kind === "tax_assessment" ? "Confirmed assessment" : p.targetName, amount: p.amount, _href: `/admin/finance/transactions/${p.id}` })),
            empty: "No tax payments this year.",
          },
        ],
      };
      break;
    }

    case "inventory-valuation": {
      const { rows, totals } = await getInventoryValuation();
      report = {
        title: def.title,
        subtitle: `As of ${fmtDate(asOf)}`,
        basis: "Landed cost, first in first out. Expected revenue = units on hand × current selling price.",
        sections: [
          {
            title: "Products",
            columns: [
              { key: "label", label: "Product" },
              { key: "sku", label: "SKU" },
              { key: "onHand", label: "On hand", format: "number" },
              { key: "reserved", label: "Reserved", format: "number" },
              { key: "cost", label: "Avg landed cost", format: "money" },
              { key: "value", label: "Stock value", format: "money" },
              { key: "investment", label: "Total investment", format: "money" },
              { key: "expected", label: "Expected revenue", format: "money" },
              { key: "realised", label: "Realised gross profit", format: "money" },
            ],
            rows: [
              ...rows.map((r) => ({
                label: r.product + (r.label ? ` · ${r.label}` : ""),
                sku: r.sku,
                onHand: r.availableQty,
                reserved: r.reservedQty,
                cost: money(r.avgLandedCost),
                value: money(r.availableValue + r.reservedValue),
                investment: money(r.stockInvestment),
                expected: money(r.expectedRevenue),
                realised: money(r.realizedGrossProfit),
              })),
              { label: "Total", sku: "", onHand: null, reserved: null, cost: null, value: money(totals.unsold), investment: money(totals.investment), expected: money(totals.expectedRevenue), realised: null, _level: "total" as const },
            ],
            empty: "No stock received yet.",
          },
        ],
      };
      break;
    }

    case "working-capital": {
      const wc = await getWorkingCapital();
      report = {
        title: def.title,
        subtitle: `As of ${fmtDate(asOf)}`,
        sections: [
          {
            title: "Working capital",
            columns: [{ key: "label", label: "" }, { key: "amount", label: "Amount", format: "money" }],
            rows: [
              { label: "Inventory at cost", amount: wc.tied.inventory },
              { label: "Supplier advances", amount: wc.tied.supplierAdvances },
              { label: "COD with couriers", amount: wc.tied.pendingCod },
              { label: "Customer receivables", amount: wc.tied.receivables },
              { label: "Advance income tax", amount: wc.tied.advanceTax },
              { label: "Available cash", amount: wc.cash },
              { label: "Current assets", amount: money(wc.tiedUp + wc.cash), _level: "subtotal" },
              { label: "Supplier payables", amount: -wc.owed.supplierPayables },
              { label: "Other payables", amount: -wc.owed.otherPayables },
              { label: "Tax payable", amount: -wc.owed.taxPayable },
              { label: "Customer prepayments", amount: -wc.owed.customerPrepayments },
              { label: "Net working capital", amount: money(wc.workingCapital), _level: "total" },
            ],
          },
          {
            title: "Indicators",
            columns: [{ key: "label", label: "" }, { key: "value", label: "Value", format: "number" }],
            rows: [
              { label: "Current ratio", value: wc.currentRatio === null ? null : Math.round(wc.currentRatio * 100) / 100 },
              { label: "Inventory days (last 90 days' COGS)", value: wc.inventoryDays === null ? null : Math.round(wc.inventoryDays) },
            ],
          },
        ],
      };
      break;
    }

    case "supplier-payments": {
      const db = await createClient();
      const [{ data: suppliers }, { data: entries }] = await Promise.all([
        db.from("suppliers").select("id, name"),
        db
          .from("fin_entries")
          .select("id, entry_no, title, entry_date, kind, supplier_id, counterparty, status, fin_entry_lines(debit, credit, fin_accounts(code))")
          .in("kind", ["stock_sync", "supplier_payment", "reversal"])
          .eq("status", "posted")
          .lte("entry_date", period.to),
      ]);
      const sName = new Map((suppliers ?? []).map((s) => [s.id, s.name]));
      type E = { id: string; entry_no: number; title: string; entry_date: string; kind: string; supplier_id: string | null; counterparty: string | null; fin_entry_lines: { debit: number; credit: number; fin_accounts: { code: string } | { code: string }[] | null }[] };
      const agg = new Map<string, { received: number; paid: number; owed: number }>();
      const detail: Row[] = [];
      for (const e of (entries ?? []) as unknown as E[]) {
        const ap = e.fin_entry_lines.filter((l) => one(l.fin_accounts)?.code === "2000").reduce((s, l) => s + Number(l.credit) - Number(l.debit), 0);
        if (!ap) continue;
        const key = e.supplier_id ? sName.get(e.supplier_id) ?? "Unknown supplier" : e.counterparty || "Not linked to a supplier";
        const a = agg.get(key) ?? { received: 0, paid: 0, owed: 0 };
        a.owed += ap;
        if (e.entry_date >= period.from) {
          if (ap > 0) a.received += ap;
          else a.paid += -ap;
          detail.push({ date: e.entry_date, label: `TXN-${e.entry_no} · ${e.title}`, supplier: key, received: ap > 0 ? money(ap) : null, paid: ap < 0 ? money(-ap) : null, _href: `/admin/finance/transactions/${e.id}` });
        }
        agg.set(key, a);
      }
      report = {
        title: def.title,
        subtitle: span,
        basis: "Stock received adds to what you owe a supplier; supplier payments reduce it. The balance is as of the end of the period.",
        sections: [
          {
            title: "By supplier",
            columns: [{ key: "label", label: "Supplier" }, { key: "received", label: "Stock received", format: "money" }, { key: "paid", label: "Paid", format: "money" }, { key: "owed", label: "Balance owed", format: "money" }],
            rows: [...agg].map(([k, a]) => ({ label: k, received: money(a.received), paid: money(a.paid), owed: money(a.owed) })),
            empty: "No supplier activity.",
          },
          {
            title: "Transactions in the period",
            columns: [{ key: "date", label: "Date", format: "date" }, { key: "label", label: "Transaction" }, { key: "supplier", label: "Supplier" }, { key: "received", label: "Received", format: "money" }, { key: "paid", label: "Paid", format: "money" }],
            rows: detail.sort((a, b) => String(a.date).localeCompare(String(b.date))),
          },
        ],
        notes: ["Payments recorded without choosing a supplier appear under “Not linked to a supplier”."],
      };
      break;
    }

    case "receivables": {
      const db = await createClient();
      const age = await getAgeing();
      const orderIds = [...new Set([...age.receivables, ...age.cod].map((x) => x.sourceId).filter((x): x is string => !!x))];
      const { data: orders } = orderIds.length ? await db.from("orders").select("id, order_no, customers(full_name)").in("id", orderIds) : { data: [] };
      type O = { id: string; order_no: number; customers: { full_name: string } | { full_name: string }[] | null };
      const info = new Map(((orders ?? []) as unknown as O[]).map((o) => [o.id, { no: o.order_no, customer: one(o.customers)?.full_name ?? "Guest" }]));
      const bucket = (d: number) => (d <= 7 ? "0–7 days" : d <= 30 ? "8–30 days" : d <= 60 ? "31–60 days" : "Over 60 days");
      const rows = (items: typeof age.cod, type: string) =>
        items.map((i) => {
          const o = i.sourceId ? info.get(i.sourceId) : undefined;
          return { label: o ? `Order #${o.no}` : "Order", customer: o?.customer ?? "", type, since: i.date, age: i.ageDays, bucket: bucket(i.ageDays), amount: i.amount, _href: i.sourceId ? `/admin/orders/${i.sourceId}` : undefined };
        });
      const all = [...rows(age.receivables, "Unpaid"), ...rows(age.cod, "COD with courier")];
      const buckets = ["0–7 days", "8–30 days", "31–60 days", "Over 60 days"].map((b) => ({ label: b, amount: money(all.filter((r) => r.bucket === b).reduce((s, r) => s + r.amount, 0)) }));
      report = {
        title: def.title,
        subtitle: `As of ${fmtDate(age.today)}`,
        basis: "Oldest balances are matched with payments first. COD with couriers is cash customers paid that hasn't reached you yet.",
        sections: [
          { title: "Ageing", columns: [{ key: "label", label: "Age" }, { key: "amount", label: "Amount", format: "money" }], rows: [...buckets, { label: "Total", amount: money(all.reduce((s, r) => s + r.amount, 0)), _level: "total" }] },
          {
            title: "Open items",
            columns: [{ key: "label", label: "Order" }, { key: "customer", label: "Customer" }, { key: "type", label: "Status" }, { key: "since", label: "Since", format: "date" }, { key: "age", label: "Days", format: "number" }, { key: "amount", label: "Amount", format: "money" }],
            rows: all.sort((a, b) => b.age - a.age),
            empty: "Nothing outstanding.",
          },
        ],
      };
      break;
    }

    case "bank-reconciliation": {
      report = {
        title: def.title,
        subtitle: span,
        sections: [],
        unavailable:
          "Bank reconciliation needs bank statements imported into MIROON (manual entry or CSV), which is part of Phase 4. Until then, use the Cash flow statement for one account to compare your ledger with a bank statement by hand.",
      };
      break;
    }

    case "monthly-performance": {
      const end = asOf.slice(0, 7);
      const months = Array.from({ length: 12 }, (_, i) => {
        const d = new Date(`${end}-01T00:00:00Z`);
        d.setUTCMonth(d.getUTCMonth() - (11 - i));
        return d.toISOString().slice(0, 7);
      });
      const last = (m: string) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).toISOString().slice(0, 10);
      const [pnls, balances] = await Promise.all([Promise.all(months.map((m) => getPnl(`${m}-01`, last(m)))), Promise.all(months.map((m) => getAccountBalances(last(m))))]);
      report = {
        title: def.title,
        subtitle: `${fmtDate(`${months[0]}-01`, { month: "long", year: "numeric" })} – ${fmtDate(`${months[11]}-01`, { month: "long", year: "numeric" })}`,
        basis: PNL_BASIS,
        sections: [
          {
            title: "Month by month",
            columns: [
              { key: "label", label: "Month" },
              { key: "orders", label: "Delivered orders", format: "number" },
              { key: "revenue", label: "Net sales", format: "money" },
              { key: "gross", label: "Gross profit", format: "money" },
              { key: "gm", label: "Gross margin", format: "pct" },
              { key: "opex", label: "Operating expenses", format: "money" },
              { key: "net", label: "Net profit", format: "money" },
              { key: "nm", label: "Net margin", format: "pct" },
              { key: "aov", label: "Avg order value", format: "money" },
              { key: "cash", label: "Cash at month end", format: "money" },
            ],
            rows: months.map((m, i) => {
              const p = pnls[i];
              return {
                label: fmtDate(`${m}-01`, { month: "short", year: "numeric" }),
                orders: p.deliveredOrders,
                revenue: money(p.netSales),
                gross: money(p.grossProfit),
                gm: p.metrics.grossMargin,
                opex: money(p.opex),
                net: money(p.netProfit),
                nm: p.metrics.netMargin,
                aov: p.metrics.aov === null ? null : money(p.metrics.aov),
                cash: money(balances[i].filter(isMoneyAccount).reduce((s, a) => s + a.balance, 0)),
              };
            }),
          },
        ],
      };
      break;
    }

    case "annual-summary": {
      const year = taxYearOf(asOf, settings.fiscalYearStartMonth);
      const { from, to } = taxYearRange(year, settings.fiscalYearStartMonth);
      const end = to < asOf ? to : asOf;
      const prevYear = taxYearOf(addDays(from, -1), settings.fiscalYearStartMonth);
      const pr = taxYearRange(prevYear, settings.fiscalYearStartMonth);
      const [cur, prev, cf, bal, { lines, accounts }] = await Promise.all([getPnl(from, end), getPnl(pr.from, pr.to), getCashFlow(from, end), getAccountBalances(end), getLedgerLines({ to: end })]);
      const sum = (t: string) => bal.filter((a) => a.type === t).reduce((s, a) => s + a.balance, 0);
      const earnings = computePnl(lines, accounts).netProfit;
      report = {
        title: def.title,
        subtitle: `Fiscal year ${taxYearLabel(year)} · ${fmtDate(from)} – ${fmtDate(end)}${end < to ? " (year to date)" : ""}`,
        basis: PNL_BASIS,
        sections: [
          { title: "Results", columns: [{ key: "label", label: "" }, { key: "current", label: taxYearLabel(year), format: "money" }, { key: "previous", label: taxYearLabel(prevYear), format: "money" }], rows: pnlRows(cur, prev) },
          {
            title: "Cash",
            columns: [{ key: "label", label: "" }, { key: "amount", label: "Amount", format: "money" }],
            rows: [
              { label: "Opening cash", amount: cf.opening },
              { label: "Cash in", amount: cf.totalIn },
              { label: "Cash out", amount: -cf.totalOut },
              { label: "Closing cash", amount: cf.closing, _level: "total" },
            ],
          },
          {
            title: "Position at year end",
            columns: [{ key: "label", label: "" }, { key: "amount", label: "Amount", format: "money" }],
            rows: [
              { label: "Total assets", amount: money(sum("asset")) },
              { label: "Total liabilities", amount: money(sum("liability")) },
              { label: "Owner's equity incl. profit to date", amount: money(sum("equity") + earnings), _level: "total" },
            ],
          },
          { title: "Key ratios", columns: [{ key: "label", label: "" }, { key: "value", label: "Value", format: "pct" }], rows: metricRows(cur) },
          {
            title: "Orders",
            columns: [{ key: "label", label: "" }, { key: "value", label: "Value", format: "money" }],
            rows: [
              { label: "Delivered orders", value: cur.deliveredOrders, _format: "number" },
              { label: "Average order value", value: cur.metrics.aov === null ? null : money(cur.metrics.aov) },
            ],
          },
        ],
      };
      break;
    }

    default:
      throw new Error("Unknown report");
  }

  return { def, report, period, asOf, settings };
}

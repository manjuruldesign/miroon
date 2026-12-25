import Link from "next/link";
import { cn } from "@/lib/cn";
import { KpiCard } from "@/components/admin/dashboard/kpi-card";
import { LinkButton } from "@/components/ui/button";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { PeriodFilter } from "@/components/admin/finance/period-filter";
import { PairBarChart, ShareBars } from "@/components/admin/finance/charts";
import { CardTitle, FCARD, TextLink } from "@/components/admin/finance/ui";
import { SectionCards, type SectionCard } from "@/components/admin/finance/section-cards";
import { RouteDrawer } from "@/components/admin/route-drawer";
import ProfitLossPage from "./profit-loss/page";
import CashFlowPage from "./cash-flow/page";
import AccountsPage from "./accounts/page";
import InventoryValuePage from "./inventory/page";
import FinanceSettingsPage from "./settings/page";
import {
  countDrafts,
  countPartialOrders,
  getCashFlow,
  getExpenseBreakdown,
  getFinanceSettings,
  getInventoryValuation,
  getPositions,
  getProfitAndLoss,
  getProfitSeries,
} from "@/lib/finance/queries";
import { buildAlerts, healthFrom, type Severity } from "@/lib/finance/alerts";
import { complianceDue, getIncomeTaxSummary } from "@/lib/finance/tax-queries";
import { taxYearLabel } from "@/lib/finance/tax";
import { changePct, formatTaka } from "@/lib/finance/types";
import { categorise } from "@/lib/finance/expense-categories";
import { REPORTS } from "@/lib/finance/reports";
import { getSupplierBalances } from "@/lib/finance/suppliers";
import { defaultGranularity, dhakaToday, resolvePeriod, type Granularity } from "@/lib/finance/period";
import {
  Add,
  Bank,
  Box1,
  Building,
  Card,
  Chart,
  MoneyRecive,
  Receipt21,
  ReceiptText,
  ShieldTick,
  Truck,
  DocumentText,
  DollarCircle,
  MoneySend,
  PercentageCircle,
  Setting2,
  TrendUp,
  Wallet,
} from "@/lib/iconsax";

const SEVERITY_TONE: Record<Severity, BadgeTone> = { critical: "error", high: "error", medium: "warning", low: "neutral" };
const GROUPS: { value: Granularity; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
];

export default async function FinanceOverviewPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; from?: string; to?: string; group?: string; view?: string }>;
}) {
  const params = await searchParams;
  const settings = await getFinanceSettings();
  const period = resolvePeriod(params, settings.fiscalYearStartMonth);
  const today = dhakaToday();
  const asOf = period.to > today ? today : period.to;
  const group = (GROUPS.some((g) => g.value === params.group) ? params.group : defaultGranularity(period.from, period.to)) as Granularity;

  const [pnl, positions, todayPositions, series, breakdown, cash, prevCash, stock, drafts, partial, tax, due, supplierRows] = await Promise.all([
    getProfitAndLoss(period.from, period.to, period.prevFrom, period.prevTo),
    getPositions(asOf, period.prevTo),
    asOf === today ? null : getPositions(today, today),
    getProfitSeries(period.from, period.to, group),
    getExpenseBreakdown(period.from, period.to),
    getCashFlow(period.from, period.to, group),
    getCashFlow(period.prevFrom, period.prevTo, group),
    getInventoryValuation(),
    countDrafts(),
    countPartialOrders(),
    getIncomeTaxSummary(),
    complianceDue(),
    getSupplierBalances(),
  ]);
  const cur = pnl.current;
  const prev = pnl.previous;
  const pos = positions.current;
  const ppos = positions.previous;
  const now = (todayPositions ?? positions).current;

  const alerts = buildAlerts({
    today: now,
    current: cur,
    previous: prev,
    periodLabel: period.label,
    prevLabel: period.prevLabel,
    settings,
    stockValuation: stock.totals.unsold,
    drafts,
    partialOrders: partial,
    compliance: due,
  });
  const health = healthFrom(alerts);

  const vs = `vs ${period.prevLabel}`;
  const at = asOf === today ? "Today" : `As of ${asOf}`;
  const pq = new URLSearchParams({ period: period.key, ...(period.key === "custom" ? { from: period.from, to: period.to } : {}) }).toString();
  const keepParams = Object.fromEntries(Object.entries({ period: params.period, from: params.from, to: params.to, group: params.group }).filter(([, v]) => v)) as Record<string, string>;
  const view = (key: string) => `/admin/finance?${new URLSearchParams({ ...keepParams, view: key })}`;
  const closeHref = `/admin/finance${Object.keys(keepParams).length ? `?${new URLSearchParams(keepParams)}` : ""}`;

  // Suppliers paid ahead of deliveries sit as a debit inside supplier payables; show them as advances
  // (and gross payables up by the same amount) when the position is for today.
  const derivedAdvance = asOf === today ? supplierRows.reduce((s2, r) => s2 + r.advance, 0) : 0;

  // Financial position: balances at the end of the period (or today). COD with couriers is not cash.
  const position = [
    { label: "Total assets", icon: Building, value: pos.totalAssets + derivedAdvance, prev: ppos.totalAssets, href: `/admin/finance/reports/balance-sheet?asOf=${asOf}` },
    { label: "Available cash", icon: Wallet, value: pos.availableCash, prev: ppos.availableCash, href: `/admin/finance/accounts` },
    { label: "Bank balance", icon: Bank, value: pos.bankBalance, prev: ppos.bankBalance, href: `/admin/finance/accounts` },
    { label: "Gateway and wallets", icon: Card, value: pos.gatewayBalance, prev: ppos.gatewayBalance, href: `/admin/finance/accounts` },
    { label: "COD with couriers", icon: Truck, value: pos.pendingCod, prev: ppos.pendingCod, href: `/admin/finance/cod` },
    { label: "Inventory value", icon: Box1, value: pos.inventory, prev: ppos.inventory, href: `/admin/finance/inventory` },
    { label: "Supplier advances", icon: MoneySend, value: pos.supplierAdvances + derivedAdvance, prev: ppos.supplierAdvances, href: `/admin/finance/suppliers` },
    { label: "Customer receivables", icon: MoneyRecive, value: pos.receivables, prev: ppos.receivables, href: `/admin/finance/reports/receivables` },
    { label: "Payables", icon: Receipt21, value: pos.payables + derivedAdvance, prev: ppos.payables, href: `/admin/finance/suppliers`, down: true },
    { label: "Tax liability", icon: ShieldTick, value: pos.taxLiability, prev: ppos.taxLiability, href: `/admin/finance/tax`, down: true },
    { label: "Net worth", icon: TrendUp, value: pos.netWorth, prev: ppos.netWorth, href: `/admin/finance/reports/balance-sheet?asOf=${asOf}` },
  ];


  const netCash = cash.totalIn - cash.totalOut;
  const prevNetCash = prevCash.totalIn - prevCash.totalOut;
  const performance = [
    { label: "Revenue", icon: DollarCircle, value: cur.netSales + cur.otherIncome, prev: prev.netSales + prev.otherIncome, href: `/admin/finance/reports/revenue?${pq}` },
    { label: "Cost of goods sold", icon: Box1, value: cur.cogs, prev: prev.cogs, href: `/admin/finance/expenses?${pq}&category=purchasing`, down: true },
    { label: "Gross profit", icon: TrendUp, value: cur.grossProfit, prev: prev.grossProfit, href: view("profit-loss") },
    { label: "Operating expenses", icon: MoneySend, value: cur.opex + cur.otherExpenses, prev: prev.opex + prev.otherExpenses, href: `/admin/finance/expenses?${pq}`, down: true },
    { label: "Net profit", icon: PercentageCircle, value: cur.netProfit, prev: prev.netProfit, href: view("profit-loss") },
    { label: "Net cash flow", icon: Wallet, value: netCash, prev: prevNetCash, href: view("cash-flow") },
  ];

  const categories = categorise(breakdown);
  // Pages that are a single screen open in a drawer over the overview; the rest are full pages.
  const sp = Promise.resolve(params);
  const VIEWS: Record<string, { title: string; description: string; node: React.ReactNode }> = {
    "profit-loss": { title: "Profit & loss", description: period.label, node: <ProfitLossPage searchParams={sp} /> },
    "cash-flow": { title: "Cash flow", description: period.label, node: <CashFlowPage searchParams={sp} /> },
    accounts: { title: "Accounts", description: "Bank, cash, wallets, capital and transfers", node: <AccountsPage /> },
    inventory: { title: "Inventory value", description: "Stock at landed cost", node: <InventoryValuePage /> },
    settings: { title: "Finance settings", description: "Reporting year and alert thresholds", node: <FinanceSettingsPage /> },
  };
  const openView = params.view ? VIEWS[params.view] : undefined;

  const sectionCards: SectionCard[] = [
    { href: view("profit-loss"), title: "Profit & loss", description: "Revenue, costs and profit.", icon: TrendUp, stat: `${formatTaka(cur.netProfit)} net profit`, alert: cur.netProfit < 0 },
    { href: view("cash-flow"), title: "Cash flow", description: "Money in and out.", icon: Wallet, stat: `${formatTaka(netCash)} net cash`, alert: netCash < 0 },
    {
      href: "/admin/finance/intelligence",
      title: "Business intelligence",
      description: "Risks, forecasts and targets.",
      icon: Chart,
      stat: alerts.length ? `${alerts.length} alert${alerts.length === 1 ? "" : "s"}` : "No alerts",
      alert: alerts.length > 0,
    },
    { href: "/admin/finance/reports", title: "Reports & statements", description: "Statements to export.", icon: DocumentText, stat: `${REPORTS.length} reports` },
    { href: view("accounts"), title: "Accounts", description: "Bank, cash and wallets.", icon: Bank, stat: `${formatTaka(pos.availableCash)} available` },
    { href: view("inventory"), title: "Inventory value", description: "Stock at landed cost.", icon: Box1, stat: formatTaka(pos.inventory) },
  ];
  const reportLinks = [
    ...REPORTS.filter((r) => ["profit-loss", "balance-sheet", "cash-flow", "inventory-valuation", "expenses", "supplier-payments", "receivables", "revenue"].includes(r.slug)).map((r) => ({
      title: r.title,
      description: r.description,
      href: `/admin/finance/reports/${r.slug}${r.filters.includes("period") ? `?${pq}` : r.filters.includes("asOf") ? `?asOf=${asOf}` : ""}`,
    })),
    { title: "Product profitability", description: "Margin per product.", href: "/admin/finance/costing/products" },
    { title: "VAT summary", description: "VAT payable by period.", href: "/admin/finance/tax/vat" },
    { title: "Tax reports", description: "Purchase-wise and sales-wise tax, with Excel export.", href: "/admin/finance/tax/reports" },
  ];

  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)] text-[var(--color-text-primary)]">Overview</h1>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{period.label}</p>
        </div>
        <div className="flex flex-wrap items-center gap-[var(--spacing-md)]">
          <PeriodFilter period={period.key} from={period.from} to={period.to} extra={{ name: "group", value: group, label: "Group by", options: GROUPS }} />
          <LinkButton href={view("settings")} scroll={false} size="small" variant="secondary" iconOnly aria-label="Finance settings">
            <Setting2 size={18} color="currentColor" />
          </LinkButton>
          <LinkButton href="/admin/finance/transactions/new" size="small">
            <Add size={18} color="currentColor" />
            Record transaction
          </LinkButton>
        </div>
      </div>

      <SectionCards label="Finance pages" cards={sectionCards} />

      <section className={FCARD} aria-labelledby="health-title">
        <div className="flex flex-wrap items-center justify-between gap-[var(--spacing-md)]">
          <div className="flex items-center gap-[var(--spacing-md)]">
            <h2 id="health-title" className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">
              Business health
            </h2>
            <Badge tone={health.status === "healthy" ? "success" : health.status === "attention" ? "warning" : "error"}>{health.label}</Badge>
          </div>
          <TextLink href="/admin/finance/intelligence">Risk register</TextLink>
        </div>
        {alerts.length === 0 ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">No financial alerts right now.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)]">
            {alerts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)] py-[var(--spacing-lg)] first:pt-0 last:pb-0">
                <div className="flex min-w-0 flex-1 flex-col gap-[var(--spacing-xxs)]">
                  <div className="flex flex-wrap items-center gap-[var(--spacing-md)]">
                    <Badge tone={SEVERITY_TONE[a.severity]} className="capitalize">
                      {a.severity}
                    </Badge>
                    <span className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{a.title}</span>
                  </div>
                  <p className="text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--color-text-secondary)]">{a.description}</p>
                </div>
                {a.action ? <TextLink href={a.action.href}>{a.action.label}</TextLink> : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-[var(--spacing-md)]" aria-labelledby="position-title">
        <div className="flex items-baseline justify-between gap-[var(--spacing-md)]">
          <h2 id="position-title" className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">
            Financial position
          </h2>
          <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{at}</span>
        </div>
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2 xl:grid-cols-4">
          {position.map((k) => (
            <Link key={k.label} href={k.href} className="flex rounded-[var(--radius-3xl)] outline-none transition-shadow hover:shadow-[var(--shadow-sm)] focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]">
              <KpiCard label={k.label} icon={k.icon} state="success" value={formatTaka(k.value)} deltaPct={changePct(k.value, k.prev)} deltaLabel={vs} goodWhenDown={k.down} />
            </Link>
          ))}
          <Link href="/admin/finance/tax/income" className="flex rounded-[var(--radius-3xl)] outline-none transition-shadow hover:shadow-[var(--shadow-sm)] focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]">
            <KpiCard
              label="Estimated income tax"
              icon={ReceiptText}
              state="success"
              value={tax.remaining === null ? "Add tax rules" : formatTaka(Math.max(0, tax.remaining))}
              deltaPct={null}
              deltaLabel={tax.remaining === null ? "No income tax rule yet" : `Estimate, ${taxYearLabel(tax.taxYear)}`}
            />
          </Link>
        </div>
      </section>

      <section className="flex flex-col gap-[var(--spacing-md)]" aria-labelledby="performance-title">
        <h2 id="performance-title" className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">
          Business performance
        </h2>
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2 xl:grid-cols-3">
          {performance.map((k) => (
            <Link key={k.label} href={k.href} className="flex rounded-[var(--radius-3xl)] outline-none transition-shadow hover:shadow-[var(--shadow-sm)] focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]">
              <KpiCard label={k.label} icon={k.icon} state="success" value={formatTaka(k.value)} deltaPct={changePct(k.value, k.prev)} deltaLabel={vs} goodWhenDown={k.down} />
            </Link>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-2">
        <section className={FCARD}>
          <CardTitle action={<TextLink href={`/admin/finance/profit-loss?${pq}`}>Profit & loss</TextLink>}>Revenue vs expenses</CardTitle>
          <PairBarChart
            aLabel="Revenue"
            bLabel="Expenses"
            emptyText="No revenue or expenses in this period."
            points={series.map((p) => ({ label: p.label, a: p.revenue, b: p.expenses, extra: [{ label: "Net profit", value: p.netProfit }] }))}
          />
        </section>
        <section className={FCARD}>
          <CardTitle>Profit trend</CardTitle>
          <PairBarChart
            aLabel="Gross profit"
            bLabel="Net profit"
            emptyText="No profit or loss recorded in this period."
            points={series.map((p) => ({
              label: p.label,
              a: p.grossProfit,
              b: p.netProfit,
              extra: p.revenue > 0 ? [{ label: "Net margin", value: (p.netProfit / p.revenue) * 100, pct: true }] : [],
            }))}
          />
          <div className="flex flex-wrap gap-[var(--spacing-xl)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            <span>Gross margin {cur.metrics.grossMargin === null ? "—" : `${cur.metrics.grossMargin.toFixed(1)}%`}</span>
            <span>Net margin {cur.metrics.netMargin === null ? "—" : `${cur.metrics.netMargin.toFixed(1)}%`}</span>
          </div>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-2">
        <section className={FCARD}>
          <CardTitle action={<TextLink href={`/admin/finance/cash-flow?${pq}`}>Cash flow</TextLink>}>Cash movement</CardTitle>
          <dl className="grid grid-cols-2 gap-[var(--spacing-lg)] sm:grid-cols-4">
            {[
              ["Opening", cash.opening],
              ["Money in", cash.totalIn],
              ["Money out", -cash.totalOut],
              ["Closing", cash.closing],
            ].map(([l, v]) => (
              <div key={l as string}>
                <dt className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{l}</dt>
                <dd className="text-[length:var(--text-md)] font-medium tabular-nums text-[var(--color-text-primary)]">{formatTaka(v as number)}</dd>
              </div>
            ))}
          </dl>
          <PairBarChart
            aLabel="Money in"
            bLabel="Money out"
            emptyText="No money moved in this period."
            points={cash.series.map((p) => ({ label: p.label, a: p.inflow, b: p.outflow, extra: [{ label: "Closing balance", value: p.closing }] }))}
          />
        </section>
        <section className={FCARD}>
          <CardTitle action={<TextLink href={`/admin/finance/expenses?${pq}`}>All expenses</TextLink>}>Expense breakdown</CardTitle>
          <ShareBars
            emptyText="No expenses in this period."
            rows={categories.filter((c) => c.amount !== 0).map((c) => ({ label: c.label, amount: c.amount, href: `/admin/finance/expenses?${pq}&category=${c.key}` }))}
          />
        </section>
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] lg:grid-cols-3">
        <section className={cn(FCARD, "lg:col-span-2")}>
          <CardTitle action={<TextLink href="/admin/finance/accounts">Manage accounts</TextLink>}>Money accounts</CardTitle>
          <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)]">
            {cash.accounts.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-[var(--spacing-md)] text-[length:var(--text-sm)]">
                <Link href={`/admin/finance/transactions?account=${a.id}`} className="text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                  {a.name}
                </Link>
                <span className={cn("tabular-nums", a.closing < 0 ? "text-[var(--color-status-error-text)]" : "text-[var(--color-text-secondary)]")}>
                  {formatTaka(a.closing)}
                </span>
              </li>
            ))}
            <li className="flex items-center justify-between py-[var(--spacing-md)] text-[length:var(--text-sm)]">
              <span className="text-[var(--color-text-secondary)]">COD with couriers (not yet available)</span>
              <span className="tabular-nums text-[var(--color-text-secondary)]">{formatTaka(cash.pendingCod)}</span>
            </li>
          </ul>
        </section>
        <section className={FCARD}>
          <CardTitle action={<TextLink href="/admin/finance/inventory">Details</TextLink>}>Inventory value</CardTitle>
          <dl className="flex flex-col gap-[var(--spacing-md)] text-[length:var(--text-sm)]">
            {[
              ["Available stock", stock.totals.available],
              ["Reserved for orders", stock.totals.reserved],
              ["Low-stock items", stock.totals.lowStock],
              ["Damaged (written off)", stock.totals.damaged],
            ].map(([l, v]) => (
              <div key={l as string} className="flex justify-between gap-[var(--spacing-md)]">
                <dt className="text-[var(--color-text-secondary)]">{l}</dt>
                <dd className="tabular-nums text-[var(--color-text-primary)]">{formatTaka(v as number)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-[var(--spacing-md)] border-t border-[var(--color-border-subtle)] pt-[var(--spacing-md)] font-medium">
              <dt className="text-[var(--color-text-primary)]">Capital in stock</dt>
              <dd className="tabular-nums text-[var(--color-text-primary)]">{formatTaka(stock.totals.unsold)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section className={FCARD} aria-labelledby="reports-title">
        <CardTitle action={<TextLink href="/admin/finance/reports">All reports</TextLink>}>
          <span id="reports-title">Reports and statements</span>
        </CardTitle>
        <div className="grid grid-cols-1 gap-[var(--spacing-md)] md:grid-cols-2 xl:grid-cols-3">
          {reportLinks.map((r) => (
            <Link
              key={r.title}
              href={r.href}
              className="group flex items-start gap-[var(--spacing-lg)] rounded-[var(--radius-2xl)] border border-[var(--color-border-subtle)] p-[var(--spacing-lg)] transition-shadow hover:shadow-[var(--shadow-sm)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
            >
              <DocumentText variant="Bulk" size={20} color="currentColor" className="mt-0.5 shrink-0 text-[var(--color-brand-text)]" />
              <span className="flex min-w-0 flex-col gap-[var(--spacing-xxs)]">
                <span className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-text)]">{r.title}</span>
                <span className="text-[length:var(--text-xs)] leading-[var(--leading-xs)] text-[var(--color-text-secondary)]">{r.description}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {openView ? (
        <RouteDrawer title={openView.title} description={openView.description} closeHref={closeHref} size="wide">
          {openView.node}
        </RouteDrawer>
      ) : null}
    </div>
  );
}

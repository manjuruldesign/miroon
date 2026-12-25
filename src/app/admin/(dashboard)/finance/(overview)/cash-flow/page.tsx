import Link from "next/link";
import { Add } from "@/lib/iconsax";
import { LinkButton } from "@/components/ui/button";
import { PeriodFilter } from "@/components/admin/finance/period-filter";
import { PairBarChart } from "@/components/admin/finance/charts";
import { CardTitle, FCARD, PageHeader, StatementLine, TextLink } from "@/components/admin/finance/ui";
import { getCashFlow, getFinanceSettings } from "@/lib/finance/queries";
import { formatTaka } from "@/lib/finance/types";
import { defaultGranularity, resolvePeriod, type Granularity } from "@/lib/finance/period";

const GROUPS: { value: Granularity; label: string }[] = [
  { value: "day", label: "Daily" },
  { value: "week", label: "Weekly" },
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
];

export default async function CashFlowPage({ searchParams }: { searchParams: Promise<{ period?: string; from?: string; to?: string; group?: string }> }) {
  const params = await searchParams;
  const settings = await getFinanceSettings();
  const period = resolvePeriod(params, settings.fiscalYearStartMonth);
  const group = (GROUPS.some((g) => g.value === params.group) ? params.group : defaultGranularity(period.from, period.to)) as Granularity;
  const cf = await getCashFlow(period.from, period.to, group);

  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader
        title="Cash flow"
        description={period.label}
        actions={
          <LinkButton href="/admin/finance/cod" size="small">
            <Add size={18} color="currentColor" />
            Record COD settlement
          </LinkButton>
        }
      />
      <PeriodFilter period={period.key} from={period.from} to={period.to} extra={{ name: "group", value: group, label: "Group by", options: GROUPS }} />

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-5">
        <section className={`${FCARD} xl:col-span-2`}>
          <CardTitle>Cash flow statement</CardTitle>
          <div className="flex flex-col">
            <StatementLine label="Opening balance" amount={cf.opening} level="subtotal" />
            {cf.inflows.length === 0 ? <StatementLine label="No money in" amount={0} /> : cf.inflows.map((r) => <StatementLine key={r.category} label={r.category} amount={r.amount} />)}
            <StatementLine label="Total cash in" amount={cf.totalIn} level="subtotal" />
            {cf.outflows.length === 0 ? <StatementLine label="No money out" amount={0} /> : cf.outflows.map((r) => <StatementLine key={r.category} label={r.category} amount={r.amount} deduct />)}
            <StatementLine label="Total cash out" amount={cf.totalOut} deduct level="subtotal" />
            <StatementLine label="Net cash movement" amount={cf.totalIn - cf.totalOut} level="subtotal" />
            <StatementLine label="Closing balance" amount={cf.closing} level="total" />
          </div>
        </section>
        <section className={`${FCARD} xl:col-span-3`}>
          <CardTitle>Money in and out</CardTitle>
          <PairBarChart
            aLabel="Money in"
            bLabel="Money out"
            emptyText="No money moved in this period."
            points={cf.series.map((p) => ({ label: p.label, a: p.inflow, b: p.outflow, extra: [{ label: "Net", value: p.net }, { label: "Closing balance", value: p.closing }] }))}
          />
        </section>
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] lg:grid-cols-2">
        <section className={FCARD}>
          <CardTitle action={<TextLink href="/admin/finance/accounts">Manage accounts</TextLink>}>Balances by account</CardTitle>
          <div className="grid grid-cols-[1fr_auto_auto] gap-x-[var(--spacing-xl)] gap-y-[var(--spacing-md)] text-[length:var(--text-sm)]">
            <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Account</span>
            <span className="text-right text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Opening</span>
            <span className="text-right text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Closing</span>
            {cf.accounts.map((a) => (
              <div key={a.id} className="contents">
                <Link href={`/admin/finance/transactions?account=${a.id}&from=${period.from}&to=${period.to}`} className="text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                  {a.name}
                </Link>
                <span className="text-right tabular-nums text-[var(--color-text-secondary)]">{formatTaka(a.opening)}</span>
                <span className="text-right tabular-nums text-[var(--color-text-primary)]">{formatTaka(a.closing)}</span>
              </div>
            ))}
          </div>
        </section>
        <section className={FCARD}>
          <CardTitle>Expected next</CardTitle>
          <dl className="flex flex-col gap-[var(--spacing-md)] text-[length:var(--text-sm)]">
            <div className="flex justify-between">
              <dt className="text-[var(--color-text-secondary)]">COD held by couriers</dt>
              <dd className="tabular-nums text-[var(--color-text-primary)]">+{formatTaka(cf.pendingCod)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-text-secondary)]">Delivered orders not yet paid</dt>
              <dd className="tabular-nums text-[var(--color-text-primary)]">+{formatTaka(Math.max(0, cf.receivables))}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-text-secondary)]">Owed to suppliers and others</dt>
              <dd className="tabular-nums text-[var(--color-text-primary)]">−{formatTaka(cf.payables)}</dd>
            </div>
            <div className="flex justify-between border-t border-[var(--color-border-subtle)] pt-[var(--spacing-md)] font-medium">
              <dt className="text-[var(--color-text-primary)]">Cash after these settle</dt>
              <dd className="tabular-nums text-[var(--color-text-primary)]">{formatTaka(cf.closing + cf.pendingCod + Math.max(0, cf.receivables) - cf.payables)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}

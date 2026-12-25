import { DocumentDownload, Printer } from "@/lib/iconsax";
import { LinkButton, buttonVariants } from "@/components/ui/button";
import { PeriodFilter } from "@/components/admin/finance/period-filter";
import { PnlStatement } from "@/components/admin/finance/pnl-statement";
import { CardTitle, FCARD, MetricTile, PageHeader } from "@/components/admin/finance/ui";
import { getFinanceSettings, getProfitAndLoss } from "@/lib/finance/queries";
import { estimateProvision } from "@/lib/finance/tax-queries";
import { formatTaka, pct } from "@/lib/finance/types";
import { resolvePeriod } from "@/lib/finance/period";

export default async function ProfitLossPage({ searchParams }: { searchParams: Promise<{ period?: string; from?: string; to?: string }> }) {
  const params = await searchParams;
  const settings = await getFinanceSettings();
  const period = resolvePeriod(params, settings.fiscalYearStartMonth);
  const { current: cur, previous: prev } = await getProfitAndLoss(period.from, period.to, period.prevFrom, period.prevTo);
  const [pc, pp] = await Promise.all([
    estimateProvision(period.to, cur.profitBeforeTax, cur.incomeTax),
    estimateProvision(period.prevTo, prev.profitBeforeTax, prev.incomeTax),
  ]);
  const provision = { current: pc.amount, previous: pp.amount, note: pc.note };
  const q = new URLSearchParams({ period: period.key, from: period.from, to: period.to }).toString();
  const m = cur.metrics;

  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader
        title="Profit & loss"
        description={period.label}
        actions={
          <>
            <a href={`/admin/finance/profit-loss/export?${q}`} download className={buttonVariants({ size: "small", variant: "secondary" })}>
              <DocumentDownload size={18} color="currentColor" />
              Excel
            </a>
            <LinkButton href={`/admin/finance/profit-loss/print?${q}`} size="small" variant="secondary" >
              <Printer size={18} color="currentColor" />
              PDF
            </LinkButton>
          </>
        }
      />
      <PeriodFilter period={period.key} from={period.from} to={period.to} />

      <div className="grid grid-cols-2 gap-[var(--spacing-md)] md:grid-cols-4 xl:grid-cols-7">
        <MetricTile label="Gross margin" value={pct(m.grossMargin)} hint={`Prev ${pct(prev.metrics.grossMargin)}`} />
        <MetricTile label="Net margin" value={pct(m.netMargin)} hint={`Prev ${pct(prev.metrics.netMargin)}`} />
        <MetricTile label="Operating expense ratio" value={pct(m.opexRatio)} hint="Opex ÷ net sales" />
        <MetricTile label="COGS %" value={pct(m.cogsPct)} hint="COGS ÷ net sales" />
        <MetricTile label="Marketing %" value={pct(m.marketingPct)} hint="Marketing ÷ net sales" />
        <MetricTile label="Average order value" value={m.aov === null ? "—" : formatTaka(Math.round(m.aov))} hint={`${cur.deliveredOrders} delivered order${cur.deliveredOrders === 1 ? "" : "s"}`} />
        <MetricTile
          label="Contribution per order"
          value={m.contributionPerOrder === null ? "—" : formatTaka(Math.round(m.contributionPerOrder))}
          hint="After COGS, packaging, courier and payment fees"
        />
      </div>

      <section className={FCARD}>
        <CardTitle>Statement</CardTitle>
        <PnlStatement cur={cur} prev={prev} curLabel="This period" prevLabel={period.prevLabel} provision={provision} />
      </section>
    </div>
  );
}

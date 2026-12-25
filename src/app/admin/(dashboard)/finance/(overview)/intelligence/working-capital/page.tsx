import { cn } from "@/lib/cn";
import { CardTitle, FCARD, MetricTile, StatementLine, TableShell, TD, TH, TR } from "@/components/admin/finance/ui";
import { getAgeing, getWorkingCapital } from "@/lib/finance/bi";
import { formatTaka } from "@/lib/finance/types";
import { fmtDate } from "@/lib/finance/period";

export default async function WorkingCapitalPage() {
  const [wc, age] = await Promise.all([getWorkingCapital(), getAgeing()]);
  const ageTable = (title: string, items: typeof age.cod, limit: number, limitLabel: string) => (
    <section className="flex flex-col gap-[var(--spacing-md)]">
      <CardTitle>{title}</CardTitle>
      {items.length === 0 ? (
        <p className={cn(FCARD, "text-[length:var(--text-sm)] text-[var(--color-text-secondary)]")}>Nothing outstanding.</p>
      ) : (
        <TableShell>
          <thead>
            <tr className="border-b border-[var(--color-border-default)]">
              <th className={TH}>Since</th>
              <th className={`${TH} text-right`}>Age</th>
              <th className={`${TH} text-right`}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.entryId} className={TR}>
                <td className={TD}>
                  <a href={`/admin/finance/transactions/${i.entryId}`} className="text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                    {fmtDate(i.date)}
                  </a>
                </td>
                <td className={cn(TD, "text-right tabular-nums", i.ageDays > limit && "text-[var(--color-status-error-text)]")}>
                  {i.ageDays} days{i.ageDays > limit ? ` · over ${limitLabel}` : ""}
                </td>
                <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(i.amount)}</td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}
    </section>
  );

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <div className="grid grid-cols-2 gap-[var(--spacing-md)] md:grid-cols-4">
        <MetricTile label="Available cash" value={formatTaka(wc.cash)} hint="Spendable now" />
        <MetricTile label="Capital tied up" value={formatTaka(wc.tiedUp)} hint="Stock, COD, receivables, advances" />
        <MetricTile label="Net working capital" value={formatTaka(wc.workingCapital)} hint="Current assets − current liabilities" />
        <MetricTile
          label="Inventory days"
          value={wc.inventoryDays === null ? "—" : `${Math.round(wc.inventoryDays)} days`}
          hint="Stock at cost ÷ daily product cost (last 90 days)"
        />
      </div>
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-2">
        <section className={FCARD}>
          <CardTitle>Where capital is tied up</CardTitle>
          <div className="flex flex-col">
            <StatementLine label="Inventory at cost" amount={wc.tied.inventory} />
            <StatementLine label="Supplier advances" amount={wc.tied.supplierAdvances} />
            <StatementLine label="COD with couriers" amount={wc.tied.pendingCod} />
            <StatementLine label="Customer receivables" amount={wc.tied.receivables} />
            <StatementLine label="Advance income tax" amount={wc.tied.advanceTax} />
            <StatementLine label="Total tied up" amount={wc.tiedUp} level="subtotal" />
            <StatementLine label="Available cash" amount={wc.cash} />
          </div>
        </section>
        <section className={FCARD}>
          <CardTitle>What the business owes</CardTitle>
          <div className="flex flex-col">
            <StatementLine label="Supplier payables" amount={wc.owed.supplierPayables} />
            <StatementLine label="Other payables" amount={wc.owed.otherPayables} />
            <StatementLine label="Tax payable (VAT and income tax)" amount={wc.owed.taxPayable} />
            <StatementLine label="Customer prepayments" amount={wc.owed.customerPrepayments} />
            <StatementLine label="Net working capital" amount={wc.workingCapital} level="total" />
          </div>
          <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
            Current ratio {wc.currentRatio === null ? "—" : wc.currentRatio.toFixed(2)}
          </p>
        </section>
      </div>
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-3">
        {ageTable("COD with couriers, by age", age.cod, age.settings.codSettlementDays, "settlement days")}
        {ageTable("Unpaid delivered orders", age.receivables, age.settings.codSettlementDays, "expected")}
        {ageTable("Unpaid supplier bills", age.payables, age.settings.supplierTermsDays, "terms")}
      </div>
    </div>
  );
}

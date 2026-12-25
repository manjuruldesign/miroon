import { StatementLine } from "@/components/admin/finance/ui";
import { EXPENSE_GROUP_LABEL } from "@/lib/finance/types";
import type { Pnl } from "@/lib/finance/queries";

/** The P&L in the structure the owner asked for. Shared by the page and the print view. */
export interface Provision {
  current: number | null;
  previous: number | null;
  note: string;
}

export function PnlStatement({ cur, prev, curLabel, prevLabel, provision }: { cur: Pnl; prev: Pnl; curLabel: string; prevLabel: string; provision?: Provision }) {
  const prevRow = (code: string, rows: { code: string; amount: number }[]) => rows.find((r) => r.code === code)?.amount ?? 0;
  const prevGroup = (g: string) => prev.opexGroups.find((x) => x.group === g);

  return (
    <div className="flex flex-col">
      <div className="hidden grid-cols-[1fr_140px_140px] gap-[var(--spacing-lg)] pb-[var(--spacing-md)] text-[length:var(--text-xs)] font-medium text-[var(--color-text-tertiary)] sm:grid">
        <span />
        <span className="text-right">{curLabel}</span>
        <span className="text-right">{prevLabel}</span>
      </div>

      {cur.salesRows.map((r) => (
        <StatementLine key={r.code} label={r.name} amount={r.amount} previous={prevRow(r.code, prev.salesRows)} />
      ))}
      <StatementLine label="Gross sales" amount={cur.grossSales} previous={prev.grossSales} level="subtotal" />
      <StatementLine label="Discounts" amount={cur.discounts} previous={prev.discounts} deduct />
      <StatementLine label="Sales returns and refunds" amount={cur.returns} previous={prev.returns} deduct />
      <StatementLine label="Net sales" amount={cur.netSales} previous={prev.netSales} level="subtotal" />

      {cur.cogsRows.map((r) => (
        <StatementLine key={r.code} label={r.name} amount={r.amount} previous={prevRow(r.code, prev.cogsRows)} deduct />
      ))}
      <StatementLine label="Cost of goods sold" amount={cur.cogs} previous={prev.cogs} deduct level="subtotal" note="Landed cost of delivered items, FIFO" />
      <StatementLine label="Gross profit" amount={cur.grossProfit} previous={prev.grossProfit} level="subtotal" />

      {cur.opexGroups.map((g) =>
        g.total === 0 && (prevGroup(g.group)?.total ?? 0) === 0 ? null : (
          <div key={g.group}>
            {g.rows.map((r) => (
              <StatementLine key={r.code} label={r.name} amount={r.amount} previous={prevRow(r.code, prevGroup(g.group)?.rows ?? [])} deduct />
            ))}
            <StatementLine label={EXPENSE_GROUP_LABEL[g.group]} amount={g.total} previous={prevGroup(g.group)?.total ?? 0} deduct level="subtotal" />
          </div>
        )
      )}
      <StatementLine label="Total operating expenses" amount={cur.opex} previous={prev.opex} deduct level="subtotal" />
      <StatementLine label="Operating profit" amount={cur.operatingProfit} previous={prev.operatingProfit} level="subtotal" />

      {cur.otherRows.map((r) => (
        <StatementLine key={r.code} label={r.name} amount={r.amount} previous={prev.otherRows.find((x) => x.code === r.code)?.amount ?? 0} />
      ))}
      <StatementLine label="Other income and expenses" amount={cur.otherIncome - cur.otherExpenses} previous={prev.otherIncome - prev.otherExpenses} level="subtotal" />
      <StatementLine label="Profit before tax" amount={cur.profitBeforeTax} previous={prev.profitBeforeTax} level="subtotal" />
      <StatementLine label="Income tax (confirmed)" amount={cur.incomeTax} previous={prev.incomeTax} deduct note="Final tax recorded from a filed return or assessment" />
      <StatementLine label="Net profit after confirmed tax" amount={cur.netProfit} previous={prev.netProfit} level="subtotal" />
      {provision && provision.current !== null ? (
        <>
          <StatementLine label="Estimated income tax provision" amount={provision.current} previous={provision.previous ?? 0} deduct note={provision.note} />
          <StatementLine
            label="Estimated net profit after tax"
            amount={cur.netProfit - provision.current}
            previous={prev.netProfit - (provision.previous ?? 0)}
            level="total"
          />
        </>
      ) : (
        <StatementLine label="Net profit after tax" amount={cur.netProfit} previous={prev.netProfit} level="total" note={provision ? provision.note : undefined} />
      )}
    </div>
  );
}

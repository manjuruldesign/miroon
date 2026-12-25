import { KeepView } from "@/components/admin/finance/keep-view";
import Link from "next/link";
import { DocumentDownload } from "@/lib/iconsax";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import { buttonVariants } from "@/components/ui/button";
import { CardTitle, FCARD, StatementLine, TableShell, TD, TH, TR } from "@/components/admin/finance/ui";
import { getTaxReport } from "@/lib/finance/tax-report";
import { DOC_TYPE_LABEL, taxYearLabel } from "@/lib/finance/tax";
import { entryNumber, formatTaka } from "@/lib/finance/types";
import { fmtDate } from "@/lib/finance/period";

export default async function TaxReportsPage({ searchParams }: { searchParams: Promise<{ year?: string; scope?: string }> }) {
  const r = await getTaxReport(await searchParams);
  const q = new URLSearchParams({ year: r.year, scope: r.scope.value }).toString();
  const i = r.income;

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <form method="get" className="flex flex-wrap items-center gap-[var(--spacing-md)]">
          <KeepView />
        <Select name="year" aria-label="Tax year" defaultValue={r.year} containerClassName="w-[160px]" options={r.years.map((y) => ({ value: y, label: taxYearLabel(y) }))} />
        <Select name="scope" aria-label="Period" defaultValue={r.scope.value} containerClassName="w-[300px]" options={r.scopes.map((s) => ({ value: s.value, label: s.label }))} />
        <button type="submit" className="h-12 whitespace-nowrap rounded-[var(--radius-full)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] px-[var(--spacing-xl)] text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)] hover:bg-[var(--color-bg-secondary)]">
          Apply
        </button>
        <a href={`/admin/finance/tax/reports/export?${q}`} download className={`${buttonVariants({ size: "small", variant: "secondary" })} ml-auto`}>
          <DocumentDownload size={18} color="currentColor" />
          Excel
        </a>
      </form>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-2">
        <section className={FCARD}>
          <CardTitle>Tax summary · {r.scope.label}</CardTitle>
          <div className="flex flex-col">
            <StatementLine label="Net sales" amount={r.pnl.netSales} />
            <StatementLine label="Other income" amount={r.pnl.otherIncome} />
            <StatementLine label="Cost of goods sold" amount={r.pnl.cogs} deduct />
            <StatementLine label="Business expenses" amount={r.pnl.opex + r.pnl.otherExpenses} deduct />
            <StatementLine label="Accounting profit before tax" amount={r.pnl.profitBeforeTax} level="subtotal" />
            <StatementLine label="Output VAT (filed returns)" amount={r.vat.output} />
            <StatementLine label="Input VAT (filed returns)" amount={r.vat.input} deduct />
            <StatementLine label="VAT adjustments" amount={r.vat.adjustments} />
            <StatementLine label="VAT payable on returns" amount={r.vat.payable} level="subtotal" />
            <StatementLine label="Advance income tax paid" amount={r.paid.advanceIncomeTax} />
            <StatementLine label="Income tax paid after assessment" amount={r.paid.incomeTaxDue} />
            <StatementLine label="VAT paid" amount={r.paid.vat} />
            <StatementLine label="Trade license and government fees" amount={r.paid.fees} />
            <StatementLine label="Tax deducted at source" amount={r.tdsTotal} />
          </div>
        </section>

        <div className="flex flex-col gap-[var(--spacing-lg)]">
          <section className={FCARD}>
            <CardTitle>Estimated liability · {taxYearLabel(r.year)}</CardTitle>
            {i.rule ? (
              <div className="flex flex-col">
                <StatementLine label="Taxable income (estimate, year to date)" amount={i.taxableIncome} />
                <StatementLine label="Estimated income tax" amount={i.estimatedTax ?? 0} />
                <StatementLine label="Advance tax and TDS" amount={i.credits} deduct />
                <StatementLine label={i.remaining !== null && i.remaining < 0 ? "Paid above the estimate" : "Estimated still to pay"} amount={Math.abs(i.remaining ?? 0)} level="total" />
              </div>
            ) : (
              <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
                No income tax rule for this year. <Link href="/admin/finance/tax/rules" className="font-medium text-[var(--color-brand-text)] hover:underline">Add one</Link>.
              </p>
            )}
            {i.confirmedTax !== null ? <Badge tone="success">Confirmed tax: {formatTaka(i.confirmedTax)}</Badge> : <Badge tone="neutral">Estimate, not a confirmed liability</Badge>}
          </section>
          <section className={FCARD}>
            <CardTitle>Document checklist · {taxYearLabel(r.year)}</CardTitle>
            <ul className="flex flex-col gap-[var(--spacing-xs)] text-[length:var(--text-sm)]">
              {r.checklist.map((c) => (
                <li key={c.type} className="flex items-center justify-between">
                  <span>{DOC_TYPE_LABEL[c.type]}</span>
                  <Badge tone={c.present ? "success" : "neutral"}>{c.present ? "On file" : "Missing"}</Badge>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <section className="flex flex-col gap-[var(--spacing-md)]">
        <CardTitle>Tax payment history · {r.scope.label}</CardTitle>
        {r.payments.length === 0 ? (
          <p className={`${FCARD} text-[length:var(--text-sm)] text-[var(--color-text-secondary)]`}>No tax payments in this period.</p>
        ) : (
          <TableShell>
            <thead>
              <tr className="border-b border-[var(--color-border-default)]">
                <th className={TH}>Payment</th>
                <th className={TH}>Date</th>
                <th className={TH}>For</th>
                <th className={TH}>Tax year</th>
                <th className={`${TH} text-right`}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {r.payments.map((p) => (
                <tr key={p.id} className={TR}>
                  <td className={TD}>
                    <Link href={`/admin/finance/transactions/${p.id}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                      {p.title}
                    </Link>
                    <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                      {entryNumber(p.entry_no)}
                      {p.reference ? ` · ${p.reference}` : ""}
                      {p.reversed ? " · reversed" : ""}
                    </span>
                  </td>
                  <td className={`${TD} whitespace-nowrap`}>{fmtDate(p.entry_date)}</td>
                  <td className={TD}>{p.kind === "tax_assessment" ? "Confirmed assessment" : p.targetName}</td>
                  <td className={TD}>{p.tax_year ? taxYearLabel(p.tax_year) : "—"}</td>
                  <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </section>
    </div>
  );
}

import Link from "next/link";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { AdjustmentForm, AssessmentForm, DeleteRow, TdsForm } from "@/components/admin/finance/tax-forms";
import { CardTitle, FCARD, StatementLine } from "@/components/admin/finance/ui";
import { getIncomeTaxSummary, listTaxPayments, listTds } from "@/lib/finance/tax-queries";
import { getFinanceSettings } from "@/lib/finance/queries";
import { recentTaxYears, taxYearLabel } from "@/lib/finance/tax";
import { entryNumber, formatTaka } from "@/lib/finance/types";
import { dhakaToday, fmtDate } from "@/lib/finance/period";

export default async function IncomeTaxPage({ searchParams }: { searchParams: Promise<{ year?: string }> }) {
  const { year } = await searchParams;
  const settings = await getFinanceSettings();
  const today = dhakaToday();
  const years = recentTaxYears(today, settings.fiscalYearStartMonth);
  const s = await getIncomeTaxSummary(years.includes(year ?? "") ? year : years[0]);
  const [tds, payments] = await Promise.all([listTds(s.taxYear), listTaxPayments()]);
  const yearPayments = payments.filter((p) => p.tax_year === s.taxYear);

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <div className="flex flex-wrap items-center justify-between gap-[var(--spacing-md)]">
        <nav aria-label="Tax year" className="flex flex-wrap gap-[var(--spacing-xs)]">
          {years.map((y) => (
            <Link
              key={y}
              href={`/admin/finance/tax/income?year=${y}`}
              aria-current={y === s.taxYear ? "page" : undefined}
              className={cn(
                "rounded-[var(--radius-full)] px-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-sm)] font-medium",
                y === s.taxYear ? "bg-[var(--color-brand-50)] text-[var(--color-brand-text)]" : "bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]"
              )}
            >
              {taxYearLabel(y)}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap gap-[var(--spacing-md)]">
          <LinkButton href={`/admin/finance/transactions/new?kind=tax_payment&back=${encodeURIComponent(`/admin/finance/tax/income?year=${s.taxYear}`)}`} size="small" variant="secondary">
            Record tax payment
          </LinkButton>
          {s.confirmedTax === null ? <AssessmentForm taxYear={s.taxYear} today={today} estimate={s.estimatedTax} advance={s.advancePaid} /> : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-5">
        <section className={cn(FCARD, "xl:col-span-3")}>
          <CardTitle>Estimate for {taxYearLabel(s.taxYear)}</CardTitle>
          <p className="-mt-[var(--spacing-md)] text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
            {fmtDate(s.from)} – {fmtDate(s.asOf)}
            {s.asOf < s.to ? " (year to date)" : ""}. From the ledger, accrual basis.
          </p>
          <div className="flex flex-col">
            <StatementLine label="Revenue (net sales and other income)" amount={s.revenue} />
            <StatementLine label="Cost of goods sold" amount={s.cogs} deduct />
            <StatementLine label="Business expenses" amount={s.expenses} deduct />
            <StatementLine label="Accounting profit" amount={s.accountingProfit} level="subtotal" />
            {s.adjustments.map((a) => (
              <StatementLine key={a.id} label={a.description} amount={a.amount} note={a.reviewed_by_accountant ? "Reviewed by accountant" : "Not reviewed"} />
            ))}
            <StatementLine label="Taxable income (estimate)" amount={s.taxableIncome} level="subtotal" />
            {s.rule ? (
              <>
                {s.breakdown.map((r) => (
                  <StatementLine key={r.label} label={`${r.label} at ${r.rate}%`} amount={r.tax} note={`on ${formatTaka(r.base)}`} />
                ))}
                {s.minimumApplied ? <StatementLine label="Minimum tax applies" amount={s.estimatedTax ?? 0} note="Worked-out tax was lower than the minimum in your rule" /> : null}
                <StatementLine label="Estimated income tax" amount={s.estimatedTax ?? 0} level="subtotal" />
                <StatementLine label="Advance tax paid" amount={s.advancePaid} deduct />
                <StatementLine label="Tax deducted at source" amount={s.tds} deduct />
                <StatementLine
                  label={s.remaining !== null && s.remaining < 0 ? "Paid above the estimate" : "Estimated tax still to pay"}
                  amount={Math.abs(s.remaining ?? 0)}
                  level="total"
                />
              </>
            ) : (
              <p className="py-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
                No income tax rule covers this year.{" "}
                <Link href="/admin/finance/tax/rules" className="font-medium text-[var(--color-brand-text)] hover:underline">
                  Add one
                </Link>{" "}
                to see an estimate.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-[var(--spacing-md)]">
            {s.rule ? (
              <Badge tone={s.rule.reviewed_by_accountant ? "success" : "warning"}>
                Rule: {s.rule.name}
                {s.rule.reviewed_by_accountant ? " · reviewed" : " · not reviewed"}
              </Badge>
            ) : null}
            {s.confirmedTax !== null ? <Badge tone="success">Confirmed tax for the year: {formatTaka(s.confirmedTax)}</Badge> : <Badge tone="neutral">Estimate only</Badge>}
            {s.effectiveRate !== null ? <Badge tone="neutral">Effective rate {s.effectiveRate.toFixed(1)}%</Badge> : null}
          </div>
          <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Covers MIROON profit only, not your other income.</p>
        </section>

        <div className="flex flex-col gap-[var(--spacing-lg)] xl:col-span-2">
          <section className={FCARD}>
            <CardTitle>Adjustments to taxable income</CardTitle>
            {s.adjustments.length ? (
              <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)] text-[length:var(--text-sm)]">
                {s.adjustments.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-[var(--spacing-md)] py-[var(--spacing-md)]">
                    <span className="min-w-0 truncate">{a.description}</span>
                    <span className="flex shrink-0 items-center gap-[var(--spacing-md)] tabular-nums">
                      {formatTaka(a.amount, { sign: true })}
                      <DeleteRow kind="adjustment" id={a.id} label={a.description} />
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
            <AdjustmentForm taxYear={s.taxYear} />
          </section>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-2">
        <section className={FCARD}>
          <CardTitle>Tax deducted at source (TDS / AIT)</CardTitle>
          {tds.length ? (
            <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)] text-[length:var(--text-sm)]">
              {tds.map((t) => (
                <li key={t.id} className="flex items-center justify-between gap-[var(--spacing-md)] py-[var(--spacing-md)]">
                  <div className="min-w-0">
                    <p className="truncate text-[var(--color-text-primary)]">{t.deducted_by}</p>
                    <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                      {fmtDate(t.deducted_on)}
                      {t.description ? ` · ${t.description}` : ""} · {t.certificate_received ? "Certificate on file" : "No certificate"}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-[var(--spacing-md)] tabular-nums">
                    {formatTaka(Number(t.amount))}
                    <DeleteRow kind="tds" id={t.id} label={`TDS from ${t.deducted_by}`} />
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">None recorded for {taxYearLabel(s.taxYear)}.</p>
          )}
          <TdsForm taxYear={s.taxYear} today={today} />
        </section>

        <section className={FCARD}>
          <CardTitle>Tax payments for {taxYearLabel(s.taxYear)}</CardTitle>
          {yearPayments.length ? (
            <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)] text-[length:var(--text-sm)]">
              {yearPayments.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-[var(--spacing-md)] py-[var(--spacing-md)]">
                  <div className="min-w-0">
                    <Link href={`/admin/finance/transactions/${p.id}`} className="truncate text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                      {p.title}
                    </Link>
                    <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                      {entryNumber(p.entry_no)} · {fmtDate(p.entry_date)} · {p.kind === "tax_assessment" ? "Confirmed assessment" : p.targetName}
                    </p>
                  </div>
                  <span className="flex shrink-0 items-center gap-[var(--spacing-md)] tabular-nums">
                    {p.reversed ? <Badge tone="warning">Reversed</Badge> : null}
                    {formatTaka(p.amount)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">No income tax payments recorded for this year.</p>
          )}
        </section>
      </div>
    </div>
  );
}

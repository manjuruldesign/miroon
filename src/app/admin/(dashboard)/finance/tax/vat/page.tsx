import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { VatReturnDialog } from "@/components/admin/finance/tax-forms";
import { CardTitle, FCARD, TableShell, TD, TH, TR, TextLink } from "@/components/admin/finance/ui";
import { getTaxProfile, listVatReturns, listVatRules, suggestOutputVat } from "@/lib/finance/tax-queries";
import { getAccountBalances, getFinanceSettings } from "@/lib/finance/queries";
import { getVatPosition, inputVatForMonth } from "@/lib/finance/vat";
import { VAT_STATUS_LABEL } from "@/lib/finance/tax";
import { formatTaka } from "@/lib/finance/types";
import { dhakaToday, fmtDate, resolvePeriod } from "@/lib/finance/period";

export default async function VatPage() {
  const today = dhakaToday();
  const [profile, returns, rules, balances] = await Promise.all([getTaxProfile(), listVatReturns(), listVatRules(), getAccountBalances(today)]);

  if (profile.vatStatus !== "vat_registered") {
    return (
      <section className={FCARD}>
        <CardTitle>VAT returns are off</CardTitle>
        <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
          Your business is “{VAT_STATUS_LABEL[profile.vatStatus]}”. VAT you pay on purchases is a cost.
        </p>
        <TextLink href="/admin/finance/tax/profile">Update tax profile</TextLink>
      </section>
    );
  }

  // Suggest the most recent month without a return.
  const lastMonth = (() => {
    const d = new Date(`${today.slice(0, 7)}-01T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - 1);
    return d.toISOString().slice(0, 7);
  })();
  const nextMonth = returns.some((r) => r.period_month.startsWith(lastMonth)) ? today.slice(0, 7) : lastMonth;
  const settings = await getFinanceSettings();
  const fy = resolvePeriod({}, settings.fiscalYearStartMonth, "fiscal_year");
  const [suggestion, inputSuggestion, position] = await Promise.all([
    suggestOutputVat(`${nextMonth}-01`),
    inputVatForMonth(`${nextMonth}-01`),
    getVatPosition(fy.from, fy.to > today ? today : fy.to, today),
  ]);
  const vatPayable = balances.find((a) => a.code === "2200")?.balance ?? 0;
  const totals = returns.reduce(
    (s, r) => ({ out: s.out + (r.status === "draft" ? 0 : r.output_vat), inp: s.inp + (r.status === "draft" ? 0 : r.input_vat), pay: s.pay + (r.status === "draft" ? 0 : r.payable) }),
    { out: 0, inp: 0, pay: 0 }
  );

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      {rules.length === 0 ? (
        <section className={FCARD}>
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            Add a VAT rule to get a suggestion. <Link href="/admin/finance/tax/rules" className="font-medium text-[var(--color-brand-text)] hover:underline">Add your VAT rate</Link>.
          </p>
        </section>
      ) : null}

      <section className={FCARD} aria-labelledby="vat-position">
        <CardTitle action={<span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{fy.label} to date</span>}>
          <span id="vat-position">VAT position</span>
        </CardTitle>
        <div className="grid grid-cols-2 gap-[var(--spacing-md)] md:grid-cols-4">
          {(
            [
              ["Output VAT", position.output, "/admin/finance/tax/sales", "On delivered sales"],
              ["Eligible input VAT", position.eligibleInput, "/admin/finance/tax/purchases?status=verified", "Verified invoices"],
              ["Non-creditable tax", position.nonCreditable, "/admin/finance/tax/purchases", "A cost, not a credit"],
              ["Adjustments", position.adjustments, "/admin/finance/tax/vat", "On filed returns"],
              ["Net VAT payable", position.netPayable, "/admin/finance/tax/vat", "Output − eligible input + adjustments"],
              ["VAT paid", position.paid, "/admin/finance/transactions?kind=tax_payment", "Payments to VAT payable"],
              ["Outstanding", position.outstanding, "/admin/finance/transactions?kind=tax_payment", "VAT payable in the ledger now"],
              ["Awaiting verification", position.pendingInput, "/admin/finance/tax/purchases?status=pending", "Not claimable yet"],
            ] as const
          ).map(([k, v, href, hint]) => (
            <Link key={k} href={href} className="flex flex-col gap-[var(--spacing-xxs)] rounded-[var(--radius-2xl)] border border-[var(--color-border-subtle)] p-[var(--spacing-lg)] hover:shadow-[var(--shadow-sm)]">
              <span className="text-[length:var(--text-xs)] font-medium text-[var(--color-text-secondary)]">{k}</span>
              <span className="text-[length:var(--text-lg)] font-medium tabular-nums text-[var(--color-text-primary)]">{formatTaka(v)}</span>
              <span className="text-[length:var(--text-xxs)] text-[var(--color-text-tertiary)]">{hint}</span>
            </Link>
          ))}
        </div>
        {position.uncovered > 0 ? (
          <p className="text-[length:var(--text-xs)] text-[var(--color-status-warning-text,var(--color-text-secondary))]">
            {position.uncovered} delivered order{position.uncovered === 1 ? " has" : "s have"} no VAT rule, so their VAT isn&apos;t counted. <Link href="/admin/finance/tax/rules" className="font-medium text-[var(--color-brand-text)] hover:underline">Add a rule</Link>.
          </p>
        ) : null}
      </section>

      <div className="grid grid-cols-2 gap-[var(--spacing-md)] md:grid-cols-4">
        {[
          ["Output VAT (filed)", totals.out],
          ["Input VAT (filed)", totals.inp],
          ["VAT on filed returns", totals.pay],
          ["VAT payable now (ledger)", vatPayable],
        ].map(([k, v]) => (
          <div key={k as string} className="flex flex-col gap-[var(--spacing-xxs)] rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-lg)]">
            <span className="text-[length:var(--text-xs)] font-medium text-[var(--color-text-secondary)]">{k}</span>
            <span className="text-[length:var(--text-lg)] font-medium tabular-nums text-[var(--color-text-primary)]">{formatTaka(v as number)}</span>
          </div>
        ))}
      </div>

      <section className="flex flex-col gap-[var(--spacing-md)]">
        <CardTitle
          action={
            <div className="flex gap-[var(--spacing-md)]">
              <LinkButton href={`/admin/finance/transactions/new?kind=tax_payment&back=${encodeURIComponent("/admin/finance/tax/vat")}`} size="small" variant="secondary">
                Record VAT payment
              </LinkButton>
              <VatReturnDialog
                label="New return"
                initial={{ month: nextMonth, outputVat: "", inputVat: "", adjustments: "", status: "draft", filedOn: "", reference: "", notes: "", suggestion, inputSuggestion }}
              />
            </div>
          }
        >
          VAT returns
        </CardTitle>
        {returns.length === 0 ? (
          <p className={`${FCARD} text-[length:var(--text-sm)] text-[var(--color-text-secondary)]`}>No returns recorded yet.</p>
        ) : (
          <TableShell>
            <thead>
              <tr className="border-b border-[var(--color-border-default)]">
                <th className={TH}>Month</th>
                <th className={`${TH} text-right`}>Output VAT</th>
                <th className={`${TH} text-right`}>Input VAT</th>
                <th className={`${TH} text-right`}>Adjustments</th>
                <th className={`${TH} text-right`}>Payable</th>
                <th className={TH}>Status</th>
                <th className={TH} />
              </tr>
            </thead>
            <tbody>
              {returns.map((r) => (
                <tr key={r.id} className={TR}>
                  <td className={`${TD} text-[var(--color-text-primary)]`}>
                    {fmtDate(r.period_month, { month: "long", year: "numeric" })}
                    {r.reference ? <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{r.reference}</span> : null}
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.output_vat)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.input_vat)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.adjustments)}</td>
                  <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(r.payable)}</td>
                  <td className={TD}>
                    <Badge tone={r.status === "paid" ? "success" : r.status === "filed" ? "warning" : "neutral"} className="capitalize">
                      {r.status}
                    </Badge>
                    {r.filed_on ? <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Filed {fmtDate(r.filed_on)}</span> : null}
                  </td>
                  <td className={TD}>
                    <VatReturnDialog
                      label="Edit"
                      variant="tertiary"
                      initial={{
                        id: r.id,
                        month: r.period_month.slice(0, 7),
                        outputVat: String(r.output_vat),
                        inputVat: String(r.input_vat),
                        adjustments: String(r.adjustments),
                        status: r.status as "draft" | "filed" | "paid",
                        filedOn: r.filed_on ?? "",
                        reference: r.reference ?? "",
                        notes: r.notes ?? "",
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </section>
    </div>
  );
}

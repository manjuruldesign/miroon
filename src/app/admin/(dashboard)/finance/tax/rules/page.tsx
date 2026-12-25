import { Badge } from "@/components/ui/badge";
import { DeleteRow, IncomeRuleForm, VatRuleForm } from "@/components/admin/finance/tax-forms";
import { CardTitle, FCARD } from "@/components/admin/finance/ui";
import { getTaxProfile, listIncomeRules, listVatRules } from "@/lib/finance/tax-queries";
import { getFinanceSettings } from "@/lib/finance/queries";
import { listCategories } from "@/lib/catalog/queries";
import { taxYearOf, taxYearRange } from "@/lib/finance/tax";
import { formatTaka } from "@/lib/finance/types";
import { dhakaToday, fmtDate } from "@/lib/finance/period";

export default async function TaxRulesPage() {
  const settings = await getFinanceSettings();
  const today = dhakaToday();
  const [income, vat, profile, { rows: categories }] = await Promise.all([listIncomeRules(), listVatRules(), getTaxProfile(), listCategories()]);
  const yearStart = taxYearRange(taxYearOf(today, settings.fiscalYearStartMonth), settings.fiscalYearStartMonth).from;
  const range = (f: string, t: string | null) => `${fmtDate(f)} – ${t ? fmtDate(t) : "no end date"}`;

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <section className={FCARD}>
        <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
          Enter rates from your accountant. When rates change, add a new rule.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-2">
        <section className={FCARD}>
          <CardTitle>Income tax rules</CardTitle>
          {income.length === 0 ? <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">None yet.</p> : null}
          <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)]">
            {income.map((r) => (
              <li key={r.id} className="flex flex-col gap-[var(--spacing-xs)] py-[var(--spacing-lg)]">
                <div className="flex items-start justify-between gap-[var(--spacing-md)]">
                  <div>
                    <p className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{r.name}</p>
                    <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{range(r.effective_from, r.effective_to)} · {r.source}</p>
                  </div>
                  <div className="flex items-center gap-[var(--spacing-md)]">
                    <Badge tone={r.reviewed_by_accountant ? "success" : "warning"}>{r.reviewed_by_accountant ? "Reviewed" : "Not reviewed"}</Badge>
                    <DeleteRow kind="rule" id={r.id} label={r.name} />
                  </div>
                </div>
                <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
                  {r.method === "flat"
                    ? `Flat ${r.flat_rate}% on taxable income`
                    : r.slabs.map((s, i) => `${s.upto === null ? "rest" : `${i === 0 ? "first " : "to "}${formatTaka(s.upto)}`}: ${s.rate}%`).join(" · ")}
                  {r.minimum_tax ? ` · minimum ${formatTaka(r.minimum_tax)}` : ""}
                </p>
              </li>
            ))}
          </ul>
          <div className="border-t border-[var(--color-border-subtle)] pt-[var(--spacing-xl)]">
            <IncomeRuleForm defaultFrom={yearStart} />
          </div>
        </section>

        <section className={FCARD}>
          <CardTitle>VAT rules</CardTitle>
          {profile.vatStatus !== "vat_registered" ? (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Only used when the tax profile says VAT registered.</p>
          ) : null}
          {vat.length === 0 ? <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">None yet.</p> : null}
          <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)]">
            {vat.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-[var(--spacing-md)] py-[var(--spacing-lg)]">
                <div>
                  <p className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">
                    {r.name} · {r.vat_rate}% · {r.categoryName ? `only ${r.categoryName}` : "all products"}
                  </p>
                  <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                    {range(r.effective_from, r.effective_to)} · prices {r.prices_include_vat ? "include" : "exclude"} VAT · {r.source}
                  </p>
                </div>
                <div className="flex items-center gap-[var(--spacing-md)]">
                  <Badge tone={r.reviewed_by_accountant ? "success" : "warning"}>{r.reviewed_by_accountant ? "Reviewed" : "Not reviewed"}</Badge>
                  <DeleteRow kind="rule" id={r.id} label={r.name} />
                </div>
              </li>
            ))}
          </ul>
          <div className="border-t border-[var(--color-border-subtle)] pt-[var(--spacing-xl)]">
            <VatRuleForm defaultFrom={yearStart} categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
          </div>
        </section>
      </div>
    </div>
  );
}

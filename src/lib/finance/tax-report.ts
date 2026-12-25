import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getFinanceSettings, getPnl } from "@/lib/finance/queries";
import { documentChecklist, getIncomeTaxSummary, listTaxPayments, listVatReturns } from "@/lib/finance/tax-queries";
import { recentTaxYears, taxYearLabel, taxYearRange } from "@/lib/finance/tax";
import { dhakaToday, fmtDate } from "@/lib/finance/period";

export interface ScopeOption {
  value: string;
  label: string;
  from: string;
  to: string;
}

/** Full year, its quarters and its months, for a tax year. */
export function scopesFor(taxYear: string, startMonth: number): ScopeOption[] {
  const { from, to } = taxYearRange(taxYear, startMonth);
  const start = new Date(`${from}T00:00:00Z`);
  const month = (i: number) => {
    const a = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1));
    const b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0));
    return { from: a.toISOString().slice(0, 10), to: b.toISOString().slice(0, 10) };
  };
  const out: ScopeOption[] = [{ value: "year", label: `Full year ${taxYearLabel(taxYear)}`, from, to }];
  for (let q = 0; q < 4; q++) {
    const a = month(q * 3);
    const b = month(q * 3 + 2);
    out.push({ value: `Q${q + 1}`, label: `Quarter ${q + 1} · ${fmtDate(a.from, { month: "short" })}–${fmtDate(b.to, { month: "short", year: "numeric" })}`, from: a.from, to: b.to });
  }
  for (let i = 0; i < 12; i++) {
    const m = month(i);
    out.push({ value: m.from.slice(0, 7), label: fmtDate(m.from, { month: "long", year: "numeric" }), from: m.from, to: m.to });
  }
  return out;
}

export async function getTaxReport(params: { year?: string; scope?: string }) {
  const settings = await getFinanceSettings();
  const today = dhakaToday();
  const years = recentTaxYears(today, settings.fiscalYearStartMonth);
  const year = years.includes(params.year ?? "") ? params.year! : years[0];
  const scopes = scopesFor(year, settings.fiscalYearStartMonth);
  const scope = scopes.find((s) => s.value === params.scope) ?? scopes[0];

  const db = await createClient();
  const [pnl, income, payments, vat, { data: tds }, checklist] = await Promise.all([
    getPnl(scope.from, scope.to),
    getIncomeTaxSummary(year),
    listTaxPayments(scope.from, scope.to),
    listVatReturns(scope.from, scope.to),
    db.from("fin_tds_records").select("*").gte("deducted_on", scope.from).lte("deducted_on", scope.to).order("deducted_on"),
    documentChecklist(year),
  ]);

  const filed = vat.filter((v) => v.status !== "draft");
  const live = payments.filter((p) => !p.reversed && p.kind === "tax_payment");
  const paidBy = (code: string) => live.filter((p) => p.targetCode === code).reduce((s, p) => s + p.amount, 0);

  return {
    years,
    year,
    scopes,
    scope,
    pnl,
    income,
    payments,
    vat: {
      output: filed.reduce((s, v) => s + v.output_vat, 0),
      input: filed.reduce((s, v) => s + v.input_vat, 0),
      adjustments: filed.reduce((s, v) => s + v.adjustments, 0),
      payable: filed.reduce((s, v) => s + v.payable, 0),
      returns: vat,
    },
    paid: {
      advanceIncomeTax: paidBy("1400"),
      incomeTaxDue: paidBy("2100"),
      vat: paidBy("2200") + paidBy("7520"),
      fees: paidBy("7500"),
    },
    tds: (tds ?? []).map((t) => ({ ...t, amount: Number(t.amount) })),
    tdsTotal: (tds ?? []).reduce((s, t) => s + Number(t.amount), 0),
    checklist,
  };
}

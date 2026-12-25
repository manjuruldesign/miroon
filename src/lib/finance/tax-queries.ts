import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getFinanceSettings, getPnl } from "@/lib/finance/queries";
import { dhakaToday, addDays } from "@/lib/finance/period";
import { toPaisa, fromPaisa } from "@/lib/finance/types";
import {
  EMPTY_TAX_PROFILE,
  PERMANENT_DOCS,
  checklistTypes,
  computeIncomeTax,
  pickRule,
  taxYearOf,
  taxYearRange,
  vatIn,
  type IncomeTaxRule,
  type Slab,
  type TaxProfile,
  type VatRule,
} from "@/lib/finance/tax";

type DB = Awaited<ReturnType<typeof createClient>>;

export async function getTaxProfile(db?: DB): Promise<TaxProfile> {
  const supabase = db ?? (await createClient());
  const { data } = await supabase.from("app_settings").select("value").eq("key", "tax_profile").maybeSingle();
  return { ...EMPTY_TAX_PROFILE, ...((data?.value ?? {}) as Partial<TaxProfile>) };
}

export async function listIncomeRules(db?: DB): Promise<IncomeTaxRule[]> {
  const supabase = db ?? (await createClient());
  const { data } = await supabase.from("fin_tax_rules").select("*").eq("kind", "income").order("effective_from", { ascending: false });
  return (data ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    effective_from: r.effective_from,
    effective_to: r.effective_to,
    method: (r.method ?? "slabs") as "slabs" | "flat",
    slabs: (Array.isArray(r.slabs) ? r.slabs : []) as unknown as Slab[],
    flat_rate: r.flat_rate === null ? null : Number(r.flat_rate),
    minimum_tax: r.minimum_tax === null ? null : Number(r.minimum_tax),
    source: r.source,
    reviewed_by_accountant: r.reviewed_by_accountant,
  }));
}

export async function listVatRules(db?: DB): Promise<(VatRule & { categoryName: string | null })[]> {
  const supabase = db ?? (await createClient());
  const { data } = await supabase.from("fin_tax_rules").select("*, categories(name)").eq("kind", "vat").order("effective_from", { ascending: false });
  return (data ?? []).map((r) => {
    const c = r.categories as { name: string } | { name: string }[] | null;
    return {
      id: r.id,
      name: r.name,
      effective_from: r.effective_from,
      effective_to: r.effective_to,
      vat_rate: Number(r.vat_rate ?? 0),
      category_id: r.category_id,
      prices_include_vat: r.prices_include_vat,
      source: r.source,
      reviewed_by_accountant: r.reviewed_by_accountant,
      categoryName: (Array.isArray(c) ? c[0]?.name : c?.name) ?? null,
    };
  });
}

export interface IncomeTaxSummary {
  taxYear: string;
  from: string;
  to: string;
  asOf: string;
  revenue: number;
  cogs: number;
  expenses: number;
  accountingProfit: number;
  adjustments: { id: string; description: string; amount: number; reviewed_by_accountant: boolean; notes: string | null }[];
  adjustmentTotal: number;
  taxableIncome: number;
  rule: IncomeTaxRule | null;
  estimatedTax: number | null;
  breakdown: ReturnType<typeof computeIncomeTax>["rows"];
  minimumApplied: boolean;
  advancePaid: number;
  tds: number;
  credits: number;
  remaining: number | null;
  confirmedTax: number | null;
  effectiveRate: number | null;
}

/** Year-to-date income tax estimate for a tax year. Estimates are never posted to the ledger. */
export async function getIncomeTaxSummary(taxYear?: string): Promise<IncomeTaxSummary> {
  const db = await createClient();
  const settings = await getFinanceSettings(db);
  const today = dhakaToday();
  const year = taxYear && /^\d{4}-\d{2}$/.test(taxYear) ? taxYear : taxYearOf(today, settings.fiscalYearStartMonth);
  const { from, to } = taxYearRange(year, settings.fiscalYearStartMonth);
  const asOf = to < today ? to : today;

  const [pnl, rules, { data: adj }, { data: tds }, { data: entries }] = await Promise.all([
    getPnl(from, asOf),
    listIncomeRules(db),
    db.from("fin_tax_adjustments").select("id, description, amount, reviewed_by_accountant, notes").eq("tax_year", year).order("created_at"),
    db.from("fin_tds_records").select("amount").eq("tax_year", year),
    db.from("fin_entries").select("id, kind, reverses_entry_id, fin_entry_lines(debit, credit, fin_accounts(code))").eq("tax_year", year).eq("status", "posted"),
  ]);

  // Advance tax: movements on 1400 from tax payments (and their reversals). Assessment: 8500 movements.
  type E = { id: string; kind: string; reverses_entry_id: string | null; fin_entry_lines: { debit: number; credit: number; fin_accounts: { code: string } | { code: string }[] | null }[] };
  const list = (entries ?? []) as unknown as E[];
  const kindOf = new Map(list.map((e) => [e.id, e.kind]));
  let advance = 0;
  let assessed = 0;
  let hasAssessment = false;
  for (const e of list) {
    const baseKind = e.kind === "reversal" && e.reverses_entry_id ? kindOf.get(e.reverses_entry_id) ?? "reversal" : e.kind;
    for (const l of e.fin_entry_lines) {
      const code = (Array.isArray(l.fin_accounts) ? l.fin_accounts[0]?.code : l.fin_accounts?.code) ?? "";
      const net = toPaisa(l.debit) - toPaisa(l.credit);
      if (code === "1400" && baseKind === "tax_payment") advance += net;
      if (code === "8500") {
        assessed += net;
        if (baseKind === "tax_assessment") hasAssessment = true;
      }
    }
  }

  const adjustments = (adj ?? []).map((a) => ({ ...a, amount: Number(a.amount) }));
  const adjustmentTotal = adjustments.reduce((s, a) => s + a.amount, 0);
  const accountingProfit = pnl.profitBeforeTax;
  const taxableIncome = accountingProfit + adjustmentTotal;
  const rule = pickRule(rules, from, to);
  const result = rule ? computeIncomeTax(taxableIncome, rule) : null;
  const tdsTotal = (tds ?? []).reduce((s, t) => s + Number(t.amount), 0);
  const advancePaid = fromPaisa(advance);
  const credits = advancePaid + tdsTotal;

  return {
    taxYear: year,
    from,
    to,
    asOf,
    revenue: pnl.netSales + pnl.otherIncome,
    cogs: pnl.cogs,
    expenses: pnl.opex + pnl.otherExpenses,
    accountingProfit,
    adjustments,
    adjustmentTotal,
    taxableIncome,
    rule,
    estimatedTax: result ? result.tax : null,
    breakdown: result?.rows ?? [],
    minimumApplied: result?.minimumApplied ?? false,
    advancePaid,
    tds: tdsTotal,
    credits,
    remaining: result ? Math.round((result.tax - credits) * 100) / 100 : null,
    confirmedTax: hasAssessment && assessed !== 0 ? fromPaisa(assessed) : null,
    effectiveRate: result && taxableIncome > 0 ? (result.tax / taxableIncome) * 100 : null,
  };
}

export async function listTds(taxYear: string) {
  const db = await createClient();
  const { data } = await db.from("fin_tds_records").select("*").eq("tax_year", taxYear).order("deducted_on", { ascending: false });
  return data ?? [];
}

export async function listTaxPayments(from?: string, to?: string) {
  const db = await createClient();
  let q = db
    .from("fin_entries")
    .select("id, entry_no, title, entry_date, amount, tax_year, kind, reverses_entry_id, counterparty, reference, fin_entry_lines(debit, fin_accounts(code, name))")
    .in("kind", ["tax_payment", "tax_assessment"])
    .eq("status", "posted")
    .order("entry_date", { ascending: false });
  if (from) q = q.gte("entry_date", from);
  if (to) q = q.lte("entry_date", to);
  const [{ data }, { data: revs }] = await Promise.all([q, db.from("fin_entries").select("reverses_entry_id").not("reverses_entry_id", "is", null)]);
  const reversed = new Set((revs ?? []).map((r) => r.reverses_entry_id));
  type R = { id: string; entry_no: number; title: string; entry_date: string; amount: number; tax_year: string | null; kind: string; counterparty: string | null; reference: string | null; fin_entry_lines: { debit: number; fin_accounts: { code: string; name: string } | { code: string; name: string }[] | null }[] };
  return ((data ?? []) as unknown as R[]).map((e) => {
    const target = e.fin_entry_lines
      .filter((l) => Number(l.debit) > 0)
      .map((l) => (Array.isArray(l.fin_accounts) ? l.fin_accounts[0] : l.fin_accounts))
      .find(Boolean);
    return { ...e, amount: Number(e.amount), targetCode: target?.code ?? "", targetName: target?.name ?? "", reversed: reversed.has(e.id) };
  });
}

// ───────────────────────── VAT ─────────────────────────

export interface OrderVatRow {
  orderId: string;
  /** Net sales recognised for the order in the range (sales, delivery, discounts and returns). */
  sales: number;
  vat: number;
  /** Rate used, or "mixed" when lines carry different rates. Null when no VAT rule covers the order. */
  rate: number | "mixed" | null;
  inclusive: boolean | null;
  covered: boolean;
  date: string;
}

/** Output VAT inside delivered sales recognised in a date range, order by order, per the VAT rule for each product's category. */
export async function outputVatByOrder(from: string, to: string): Promise<OrderVatRow[]> {
  const db = await createClient();
  const rules = await listVatRules(db);

  const { data: sales } = await db
    .from("fin_entries")
    .select("source_id, entry_date, fin_entry_lines(debit, credit, fin_accounts(code))")
    .eq("kind", "order_sync")
    .eq("status", "posted")
    .gte("entry_date", from)
    .lte("entry_date", to);
  type S = { source_id: string; entry_date: string; fin_entry_lines: { debit: number; credit: number; fin_accounts: { code: string } | { code: string }[] | null }[] };
  const netByOrder = new Map<string, { net: number; date: string }>();
  for (const e of (sales ?? []) as unknown as S[]) {
    for (const l of e.fin_entry_lines) {
      const code = (Array.isArray(l.fin_accounts) ? l.fin_accounts[0]?.code : l.fin_accounts?.code) ?? "";
      if (["4000", "4010", "4100", "4110"].includes(code)) {
        const cur = netByOrder.get(e.source_id) ?? { net: 0, date: e.entry_date };
        cur.net += Number(l.credit) - Number(l.debit);
        if (e.entry_date > cur.date) cur.date = e.entry_date;
        netByOrder.set(e.source_id, cur);
      }
    }
  }
  const orderIds = [...netByOrder.keys()];
  if (orderIds.length === 0) return [];

  const { data: items } = await db
    .from("order_items")
    .select("order_id, quantity, unit_price, product_variants(products(category_id))")
    .in("order_id", orderIds);
  type I = { order_id: string; quantity: number; unit_price: number; product_variants: { products: { category_id: string | null } | { category_id: string | null }[] | null } | { products: unknown }[] | null };
  const byOrder = new Map<string, { cat: string | null; value: number }[]>();
  for (const it of (items ?? []) as unknown as I[]) {
    const pv = (Array.isArray(it.product_variants) ? it.product_variants[0] : it.product_variants) as { products: { category_id: string | null } | { category_id: string | null }[] | null } | null;
    const p = Array.isArray(pv?.products) ? pv?.products[0] : pv?.products;
    const arr = byOrder.get(it.order_id) ?? [];
    arr.push({ cat: p?.category_id ?? null, value: it.quantity * Number(it.unit_price) });
    byOrder.set(it.order_id, arr);
  }

  const out: OrderVatRow[] = [];
  for (const [orderId, { net, date }] of netByOrder) {
    const lines = byOrder.get(orderId) ?? [];
    const gross = lines.reduce((s, l) => s + l.value, 0);
    let vat = 0;
    let covered = true;
    const rates = new Set<number>();
    let inclusive: boolean | null = null;
    // Spread the order's net recognised sales across its lines by value (discounts, delivery, returns included).
    for (const l of lines.length ? lines : [{ cat: null, value: 1 }]) {
      const share = gross > 0 ? (l.value / gross) * net : net;
      const rule = pickRule(rules.filter((r) => r.category_id === l.cat), date, date) ?? pickRule(rules.filter((r) => r.category_id === null), date, date);
      if (!rule) {
        covered = false;
        continue;
      }
      rates.add(rule.vat_rate);
      inclusive = rule.prices_include_vat;
      vat += vatIn(share, rule.vat_rate, rule.prices_include_vat);
    }
    out.push({
      orderId,
      sales: Math.round(net * 100) / 100,
      vat: Math.round(vat * 100) / 100,
      rate: rates.size === 0 ? null : rates.size === 1 ? [...rates][0] : "mixed",
      inclusive,
      covered,
      date,
    });
  }
  return out.sort((x, y) => y.date.localeCompare(x.date));
}

/** Suggested output VAT for a month: VAT inside delivered sales recognised that month. */
export async function suggestOutputVat(monthStart: string): Promise<{ amount: number; sales: number; covered: boolean }> {
  const d = new Date(`${monthStart}T00:00:00Z`);
  const monthEnd = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
  const rows = await outputVatByOrder(monthStart, monthEnd);
  return {
    amount: Math.round(rows.reduce((s, r) => s + r.vat, 0) * 100) / 100,
    sales: Math.round(rows.reduce((s, r) => s + r.sales, 0) * 100) / 100,
    covered: rows.every((r) => r.covered),
  };
}

export async function listVatReturns(from?: string, to?: string) {
  const db = await createClient();
  let q = db.from("fin_vat_returns").select("*").order("period_month", { ascending: false });
  if (from) q = q.gte("period_month", from);
  if (to) q = q.lte("period_month", to);
  const { data } = await q;
  return (data ?? []).map((r) => ({ ...r, output_vat: Number(r.output_vat), input_vat: Number(r.input_vat), adjustments: Number(r.adjustments), payable: Number(r.payable) }));
}

// ───────────────────────── Compliance and documents ─────────────────────────

export async function listCompliance(opts: { status?: "open" | "done" | "all" } = {}) {
  const db = await createClient();
  let q = db.from("fin_compliance_items").select("*").order("due_date", { ascending: true });
  if (opts.status && opts.status !== "all") q = q.eq("status", opts.status);
  const { data } = await q;
  return data ?? [];
}

export interface ComplianceAlertItem {
  id: string;
  title: string;
  due_date: string;
  overdue: boolean;
  daysLeft: number;
}

export async function complianceDue(): Promise<ComplianceAlertItem[]> {
  const today = dhakaToday();
  const items = await listCompliance({ status: "open" });
  return items
    .map((i) => {
      const daysLeft = Math.round((new Date(`${i.due_date}T00:00:00Z`).getTime() - new Date(`${today}T00:00:00Z`).getTime()) / 86400000);
      return { id: i.id, title: i.title, due_date: i.due_date, overdue: daysLeft < 0, daysLeft, remind: i.remind_days };
    })
    .filter((i) => i.overdue || i.daysLeft <= i.remind)
    .map((i) => ({ id: i.id, title: i.title, due_date: i.due_date, overdue: i.overdue, daysLeft: i.daysLeft }));
}

export async function listTaxDocuments(f: { type?: string; taxYear?: string } = {}) {
  const db = await createClient();
  let q = db.from("fin_tax_documents").select("*").order("created_at", { ascending: false }).limit(200);
  if (f.type && f.type !== "all") q = q.eq("doc_type", f.type);
  if (f.taxYear && f.taxYear !== "all") q = q.eq("tax_year", f.taxYear);
  const { data } = await q;
  const rows = data ?? [];
  const paths = rows.map((r) => r.file_path);
  const signed = paths.length ? (await db.storage.from("finance-docs").createSignedUrls(paths, 60 * 10)).data ?? [] : [];
  const urlBy = new Map(signed.map((s) => [s.path, s.signedUrl]));
  return rows.map((r) => ({ ...r, url: urlBy.get(r.file_path) ?? null }));
}

export async function documentChecklist(taxYear: string) {
  const db = await createClient();
  const [profile, { data: docs }, { count: tdsCount }] = await Promise.all([
    getTaxProfile(db),
    db.from("fin_tax_documents").select("doc_type, tax_year"),
    db.from("fin_tds_records").select("id", { count: "exact", head: true }).eq("tax_year", taxYear),
  ]);
  const types = checklistTypes(profile, (tdsCount ?? 0) > 0);
  return types.map((t) => ({
    type: t,
    present: (docs ?? []).some((d) => d.doc_type === t && (PERMANENT_DOCS.includes(t) || d.tax_year === taxYear)),
  }));
}

export { addDays };

/**
 * Estimated income tax provision for any period: period profit × the tax year's estimated effective rate,
 * less tax already confirmed in the period. Shown in reports only, never posted.
 */
export async function estimateProvision(periodTo: string, profitBeforeTax: number, confirmedInPeriod: number): Promise<{ amount: number | null; note: string }> {
  const settings = await getFinanceSettings();
  const s = await getIncomeTaxSummary(taxYearOf(periodTo, settings.fiscalYearStartMonth));
  if (!s.rule) return { amount: null, note: "No income tax rule for this tax year, so no provision. Add one in Tax & compliance → Tax rules." };
  if (s.effectiveRate === null) return { amount: 0, note: `No taxable income so far in ${s.taxYear}.` };
  const amount = Math.max(0, Math.round(((Math.max(0, profitBeforeTax) * s.effectiveRate) / 100 - confirmedInPeriod) * 100) / 100);
  return { amount, note: `Estimate at ${s.effectiveRate.toFixed(1)}%, the ${s.taxYear} estimated effective rate. Not posted to the ledger.` };
}

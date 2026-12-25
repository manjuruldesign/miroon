// Client-safe tax definitions and pure calculations. No rates are defined here:
// every rate comes from a rule the owner entered with its effective dates and source.

export type VatStatus = "not_registered" | "turnover_tax" | "vat_registered";
export type BusinessStructure = "sole_proprietorship" | "partnership" | "private_limited" | "other";

export interface TaxProfile {
  businessName: string;
  structure: BusinessStructure;
  ownerName: string;
  tradeLicenseNo: string;
  tradeLicenseAuthority: string;
  businessAddress: string;
  tin: string;
  taxCircle: string;
  taxZone: string;
  vatStatus: VatStatus;
  bin: string;
  notes: string;
}

export const EMPTY_TAX_PROFILE: TaxProfile = {
  businessName: "",
  structure: "sole_proprietorship",
  ownerName: "",
  tradeLicenseNo: "",
  tradeLicenseAuthority: "",
  businessAddress: "",
  tin: "",
  taxCircle: "",
  taxZone: "",
  vatStatus: "not_registered",
  bin: "",
  notes: "",
};

export const STRUCTURE_LABEL: Record<BusinessStructure, string> = {
  sole_proprietorship: "Sole proprietorship",
  partnership: "Partnership",
  private_limited: "Private limited company",
  other: "Other",
};

export const VAT_STATUS_LABEL: Record<VatStatus, string> = {
  not_registered: "Not registered",
  turnover_tax: "Enlisted for turnover tax",
  vat_registered: "VAT registered",
};

/** A tax year is labelled by its start year and the last two digits of its end year, e.g. 2026-27. */
export function taxYearOf(date: string, startMonth: number): string {
  const [y, m] = date.split("-").map(Number);
  const start = m >= startMonth ? y : y - 1;
  const end = startMonth === 1 ? start : start + 1;
  return `${start}-${String(end).slice(2)}`;
}

export function taxYearRange(taxYear: string, startMonth: number): { from: string; to: string } {
  const start = Number(taxYear.slice(0, 4));
  const from = `${start}-${String(startMonth).padStart(2, "0")}-01`;
  const endDate = new Date(Date.UTC(start + 1, startMonth - 1, 0));
  return { from, to: endDate.toISOString().slice(0, 10) };
}

export function taxYearLabel(taxYear: string) {
  const [a, b] = taxYear.split("-");
  return a.slice(2) === b ? a : `${a}–${b}`;
}

/** The current and a few previous tax years, newest first. */
export function recentTaxYears(today: string, startMonth: number, count = 4): string[] {
  const cur = Number(taxYearOf(today, startMonth).slice(0, 4));
  return Array.from({ length: count }, (_, i) => {
    const s = cur - i;
    return `${s}-${String(startMonth === 1 ? s : s + 1).slice(2)}`;
  });
}

export interface Slab {
  /** Upper bound of taxable income for this band (cumulative). null = everything above. */
  upto: number | null;
  rate: number;
}

export interface IncomeTaxRule {
  id: string;
  name: string;
  effective_from: string;
  effective_to: string | null;
  method: "slabs" | "flat";
  slabs: Slab[];
  flat_rate: number | null;
  minimum_tax: number | null;
  source: string | null;
  reviewed_by_accountant: boolean;
}

export interface VatRule {
  id: string;
  name: string;
  effective_from: string;
  effective_to: string | null;
  vat_rate: number;
  category_id: string | null;
  prices_include_vat: boolean;
  source: string | null;
  reviewed_by_accountant: boolean;
}

/** Latest rule in force at some point in the range. */
export function pickRule<T extends { effective_from: string; effective_to: string | null }>(rules: T[], from: string, to: string): T | null {
  return (
    rules
      .filter((r) => r.effective_from <= to && (!r.effective_to || r.effective_to >= from))
      .sort((a, b) => b.effective_from.localeCompare(a.effective_from))[0] ?? null
  );
}

export interface TaxBreakdownRow {
  label: string;
  base: number;
  rate: number;
  tax: number;
}

/** Applies a rule to taxable income. Returns the steps so the owner can check the arithmetic. */
export function computeIncomeTax(taxable: number, rule: IncomeTaxRule): { tax: number; rows: TaxBreakdownRow[]; minimumApplied: boolean } {
  const rows: TaxBreakdownRow[] = [];
  let tax = 0;
  if (taxable > 0) {
    if (rule.method === "flat") {
      const t = (taxable * Number(rule.flat_rate ?? 0)) / 100;
      rows.push({ label: "Flat rate on taxable income", base: taxable, rate: Number(rule.flat_rate ?? 0), tax: t });
      tax = t;
    } else {
      let lower = 0;
      for (const s of rule.slabs) {
        if (taxable <= lower) break;
        const upper = s.upto === null ? taxable : Math.min(taxable, s.upto);
        const base = Math.max(0, upper - lower);
        const t = (base * s.rate) / 100;
        rows.push({
          label: s.upto === null ? `Above ৳${lower.toLocaleString("en-IN")}` : `৳${lower.toLocaleString("en-IN")} – ৳${s.upto.toLocaleString("en-IN")}`,
          base,
          rate: s.rate,
          tax: t,
        });
        tax += t;
        if (s.upto === null) break;
        lower = s.upto;
      }
    }
  }
  tax = Math.round(tax * 100) / 100;
  const min = Number(rule.minimum_tax ?? 0);
  const minimumApplied = min > 0 && tax > 0 && tax < min;
  return { tax: minimumApplied ? min : tax, rows, minimumApplied };
}

/** VAT contained in an amount at a rate, for prices that include VAT or not. */
export function vatIn(amount: number, rate: number, inclusive: boolean) {
  return inclusive ? (amount * rate) / (100 + rate) : (amount * rate) / 100;
}

export const COMPLIANCE_KIND_LABEL: Record<string, string> = {
  trade_license: "Trade license renewal",
  income_tax_return: "Income tax return",
  vat_return: "VAT return",
  tax_payment: "Tax payment",
  bin: "BIN",
  annual_documents: "Annual business documents",
  other: "Other",
};

export const DOC_TYPE_LABEL: Record<string, string> = {
  trade_license: "Trade license",
  tin_certificate: "TIN certificate",
  bin_certificate: "BIN certificate",
  tax_return: "Tax return",
  tax_payment_receipt: "Tax payment receipt",
  vat_return: "VAT return",
  bank_statement: "Bank statement",
  purchase_invoice: "Purchase invoices",
  sales_invoice: "Sales invoices",
  tds_certificate: "TDS / AIT certificate",
  other: "Other",
};

/** Documents that don't change every year. Any copy on file counts. */
export const PERMANENT_DOCS = ["tin_certificate", "bin_certificate"];

export function checklistTypes(profile: TaxProfile, hasTds: boolean): string[] {
  const t = ["trade_license", "tin_certificate", "bank_statement", "purchase_invoice", "sales_invoice", "tax_return", "tax_payment_receipt"];
  if (profile.vatStatus === "vat_registered") t.push("bin_certificate", "vat_return");
  if (hasTds) t.push("tds_certificate");
  return t;
}

/** Tax payment categories, by ledger account code. */
export const TAX_PAYMENT_TARGETS: { code: string; label: string; needsYear?: boolean; vatOnly?: boolean; nonVatOnly?: boolean }[] = [
  { code: "1400", label: "Income tax paid in advance (advance tax, AIT)", needsYear: true },
  { code: "2100", label: "Income tax due after assessment", needsYear: true },
  { code: "2200", label: "VAT on a filed return", vatOnly: true },
  { code: "7520", label: "VAT paid (not recoverable)", nonVatOnly: true },
  { code: "7500", label: "Trade license and government fees" },
];

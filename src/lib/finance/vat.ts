import "server-only";
import { productPhoto } from "@/lib/catalog/photo";
import { createClient } from "@/lib/supabase/server";
import { getAccountBalances } from "@/lib/finance/queries";
import { listTaxPayments, listVatReturns, listVatRules, outputVatByOrder } from "@/lib/finance/tax-queries";
import { pickRule } from "@/lib/finance/tax";

type Row = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0) || 0;
const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? (v[0] ?? null) : (v ?? null));
const r2 = (x: number) => Math.round(x * 100) / 100;

export type PurchaseVatStatus = "not_assessed" | "no_vat" | "pending" | "verified";

export const PURCHASE_VAT_STATUS: Record<PurchaseVatStatus, { label: string; tone: "neutral" | "warning" | "success" }> = {
  not_assessed: { label: "Not assessed", tone: "neutral" },
  no_vat: { label: "No VAT", tone: "neutral" },
  pending: { label: "Invoice not verified", tone: "warning" },
  verified: { label: "Verified", tone: "success" },
};

export interface PurchaseVatRow {
  batchId: string;
  /** Short purchase reference, from the batch id. */
  ref: string;
  date: string;
  supplierId: string | null;
  supplier: string | null;
  supplierBin: string | null;
  product: string;
  imageUrl: string | null;
  sku: string;
  categoryId: string | null;
  qty: number;
  purchaseAmount: number;
  taxableAmount: number;
  vatRate: number;
  vatAmount: number;
  /** Input VAT you can claim: only with a verified VAT invoice, an invoice number and the supplier's BIN. */
  eligibleInput: number;
  /** VAT you can't claim plus other taxes paid on the purchase (advance tax etc.): a cost. */
  nonCreditable: number;
  otherTax: number;
  invoiceNo: string | null;
  invoiceDate: string | null;
  verified: boolean;
  status: PurchaseVatStatus;
  /** Why eligible input VAT is what it is, in words. */
  basis: string;
  suggestedRate: number | null;
  notes: string | null;
}

export const purchaseRef = (batchId: string) => `PUR-${batchId.slice(0, 8).toUpperCase()}`;

export async function listPurchaseVat(from?: string, to?: string): Promise<PurchaseVatRow[]> {
  const db = await createClient();
  let bq = db
    .from("inventory_batches")
    .select("id, purchase_date, purchase_quantity, supplier_unit_cost, supplier_id, suppliers(name, bin), product_variants(sku_code, products(name, category_id, slug, product_images(url, sort_order)))")
    .order("purchase_date", { ascending: false });
  if (from) bq = bq.gte("purchase_date", from);
  if (to) bq = bq.lte("purchase_date", to);
  const [{ data: batches }, { data: tax }, rules] = await Promise.all([bq, db.from("fin_purchase_tax").select("*"), listVatRules(db)]);
  const byBatch = new Map(((tax ?? []) as Row[]).map((t) => [String(t.batch_id), t]));

  return ((batches ?? []) as Row[]).map((b) => {
    const id = String(b.id);
    const s = one(b.suppliers as Row | Row[]);
    const v = one(b.product_variants as Row | Row[]);
    const p = one(v?.products as Row | Row[]);
    const t = byBatch.get(id);
    const date = String(b.purchase_date);
    const purchaseAmount = r2(n(b.purchase_quantity) * n(b.supplier_unit_cost));
    const cat = (p?.category_id as string | null) ?? null;
    const rule = pickRule(rules.filter((r) => r.category_id === cat), date, date) ?? pickRule(rules.filter((r) => r.category_id === null), date, date);

    const vatAmount = t ? n(t.vat_amount) : 0;
    const otherTax = t ? n(t.other_tax) : 0;
    const invoiceNo = (t?.invoice_no as string | null) ?? null;
    const bin = ((t?.supplier_bin as string | null) ?? (s?.bin as string | null) ?? null) || null;
    const verified = !!t?.invoice_verified;
    const claimable = verified && !!invoiceNo && !!bin;
    const eligibleInput = claimable ? vatAmount : 0;
    const status: PurchaseVatStatus = !t ? "not_assessed" : vatAmount === 0 ? "no_vat" : claimable ? "verified" : "pending";
    const basis = !t
      ? "No VAT details recorded for this purchase yet, so no input VAT is claimed."
      : vatAmount === 0
        ? "No VAT was charged on this purchase."
        : claimable
          ? `VAT invoice ${invoiceNo} from BIN ${bin} is verified, so ${r2(vatAmount)} is creditable input VAT.`
          : `Not creditable yet: ${[!verified && "the invoice isn't verified", !invoiceNo && "there's no invoice number", !bin && "the supplier's BIN is missing"].filter(Boolean).join(", ")}.`;

    return {
      batchId: id,
      ref: purchaseRef(id),
      date,
      supplierId: (b.supplier_id as string | null) ?? null,
      supplier: (s?.name as string | null) ?? null,
      supplierBin: bin,
      product: String(p?.name ?? "Unknown product"),
      imageUrl: productPhoto(p as { slug: string; product_images: { url: string; sort_order: number }[] | null } | null),
      sku: String(v?.sku_code ?? "-"),
      categoryId: cat,
      qty: n(b.purchase_quantity),
      purchaseAmount,
      taxableAmount: t ? n(t.taxable_amount) : purchaseAmount,
      vatRate: t ? n(t.vat_rate) : (rule?.vat_rate ?? 0),
      vatAmount,
      eligibleInput: r2(eligibleInput),
      nonCreditable: r2(vatAmount - eligibleInput + otherTax),
      otherTax,
      invoiceNo,
      invoiceDate: (t?.invoice_date as string | null) ?? null,
      verified,
      status,
      basis,
      suggestedRate: rule?.vat_rate ?? null,
      notes: (t?.notes as string | null) ?? null,
    };
  });
}

/** VAT position for a range: what's due on sales, what's claimable on purchases, what's been paid and what's still owed. */
export async function getVatPosition(from: string, to: string, today: string) {
  const [sales, purchases, returns, payments, balances] = await Promise.all([
    outputVatByOrder(from, to),
    listPurchaseVat(from, to),
    listVatReturns(from, to),
    listTaxPayments(from, to),
    getAccountBalances(today),
  ]);
  const output = r2(sales.reduce((s, r) => s + r.vat, 0));
  const eligibleInput = r2(purchases.reduce((s, r) => s + r.eligibleInput, 0));
  const nonCreditable = r2(purchases.reduce((s, r) => s + r.nonCreditable, 0));
  const pendingInput = r2(purchases.filter((r) => r.status === "pending").reduce((s, r) => s + r.vatAmount, 0));
  const adjustments = r2(returns.filter((r) => r.status !== "draft").reduce((s, r) => s + r.adjustments, 0));
  const netPayable = r2(output - eligibleInput + adjustments);
  const paid = r2(payments.filter((p) => p.targetCode === "2200" && !p.reversed && p.kind === "tax_payment").reduce((s, p) => s + p.amount, 0));
  const outstanding = r2(balances.find((a) => a.code === "2200")?.balance ?? 0);
  return { output, eligibleInput, nonCreditable, pendingInput, adjustments, netPayable, paid, outstanding, uncovered: sales.filter((s) => !s.covered).length };
}

/** Eligible and still-unverified input VAT on purchases in a month, for the VAT return form. */
export async function inputVatForMonth(monthStart: string) {
  const d = new Date(`${monthStart}T00:00:00Z`);
  const end = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
  const rows = await listPurchaseVat(monthStart, end);
  return {
    eligible: r2(rows.reduce((s, r) => s + r.eligibleInput, 0)),
    unverified: r2(rows.filter((r) => r.status === "pending").reduce((s, r) => s + r.vatAmount, 0)),
  };
}

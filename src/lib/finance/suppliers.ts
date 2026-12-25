import "server-only";
import { createClient } from "@/lib/supabase/server";
import { listPurchaseVat, type PurchaseVatRow } from "@/lib/finance/vat";

const n = (v: unknown) => Number(v ?? 0) || 0;
const r2 = (x: number) => Math.round(x * 100) / 100;

export interface SupplierFinanceRow {
  id: string | null;
  name: string;
  bin: string | null;
  phone: string | null;
  /** Stock received on credit (landed cost posted to supplier payables). */
  purchases: number;
  paid: number;
  /** Purchases not yet paid. */
  outstanding: number;
  /** Paid ahead of purchases: money the supplier owes you in stock. */
  advance: number;
  batches: number;
  lastPurchase: string | null;
}

/**
 * Supplier balances from the ledger: each received batch credits Supplier payables (2000) with the
 * supplier on the entry; each supplier payment debits it. Reversed entries cancel themselves out
 * because the reversal posts the opposite lines.
 */
export async function getSupplierBalances(): Promise<SupplierFinanceRow[]> {
  const db = await createClient();
  const [{ data: suppliers }, { data: acct }, { data: batches }] = await Promise.all([
    db.from("suppliers").select("id, name, bin, phone").order("name"),
    db.from("fin_accounts").select("id").eq("code", "2000").maybeSingle(),
    db.from("inventory_batches").select("supplier_id, purchase_date"),
  ]);
  const { data: lines } = acct
    ? await db.from("fin_entry_lines").select("debit, credit, fin_entries!inner(status, supplier_id, reverses_entry_id, kind)").eq("account_id", acct.id).eq("fin_entries.status", "posted")
    : { data: [] };

  const agg = new Map<string, { purchases: number; paid: number }>();
  type L = { debit: number; credit: number; fin_entries: { supplier_id: string | null; kind: string } | { supplier_id: string | null; kind: string }[] };
  for (const l of (lines ?? []) as unknown as L[]) {
    const e = Array.isArray(l.fin_entries) ? l.fin_entries[0] : l.fin_entries;
    const k = e?.supplier_id ?? "none";
    const a = agg.get(k) ?? { purchases: 0, paid: 0 };
    a.purchases += n(l.credit);
    a.paid += n(l.debit);
    agg.set(k, a);
  }
  const counts = new Map<string, { n: number; last: string | null }>();
  for (const b of batches ?? []) {
    const k = b.supplier_id ?? "none";
    const c = counts.get(k) ?? { n: 0, last: null };
    c.n += 1;
    if (!c.last || b.purchase_date > c.last) c.last = b.purchase_date;
    counts.set(k, c);
  }

  const row = (id: string | null, name: string, bin: string | null, phone: string | null): SupplierFinanceRow => {
    const a = agg.get(id ?? "none") ?? { purchases: 0, paid: 0 };
    const c = counts.get(id ?? "none") ?? { n: 0, last: null };
    const bal = a.purchases - a.paid;
    return { id, name, bin, phone, purchases: r2(a.purchases), paid: r2(a.paid), outstanding: r2(Math.max(0, bal)), advance: r2(Math.max(0, -bal)), batches: c.n, lastPurchase: c.last };
  };
  const rows = (suppliers ?? []).map((s) => row(s.id, s.name, s.bin ?? null, s.phone ?? null));
  if (agg.has("none") || counts.has("none")) rows.push(row(null, "No supplier recorded", null, null));
  return rows.sort((x, y) => y.outstanding - x.outstanding || y.purchases - x.purchases);
}

export interface SupplierPayment {
  id: string;
  entryNo: number;
  date: string;
  title: string;
  amount: number;
  reference: string | null;
  reversed: boolean;
}

export async function getSupplierHistory(supplierId: string): Promise<{ purchases: PurchaseVatRow[]; payments: SupplierPayment[] }> {
  const db = await createClient();
  const [all, { data: pays }, { data: revs }] = await Promise.all([
    listPurchaseVat(),
    db.from("fin_entries").select("id, entry_no, entry_date, title, amount, reference").eq("supplier_id", supplierId).eq("kind", "supplier_payment").eq("status", "posted").order("entry_date", { ascending: false }),
    db.from("fin_entries").select("reverses_entry_id").not("reverses_entry_id", "is", null),
  ]);
  const reversed = new Set((revs ?? []).map((r) => r.reverses_entry_id));
  return {
    purchases: all.filter((p) => p.supplierId === supplierId),
    payments: (pays ?? []).map((p) => ({ id: p.id, entryNo: Number(p.entry_no), date: p.entry_date, title: p.title, amount: n(p.amount), reference: p.reference, reversed: reversed.has(p.id) })),
  };
}

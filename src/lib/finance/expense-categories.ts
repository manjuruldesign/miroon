/**
 * The ten expense categories the Financial overview reports on. Each maps to ledger account
 * codes; any expense account not listed falls back by its finance group, so a new account
 * the owner adds is never dropped from the breakdown.
 */
export const EXPENSE_CATEGORIES = [
  { key: "purchasing", label: "Product purchasing (cost of sales)", codes: ["5000", "5020"] },
  { key: "packaging", label: "Packaging", codes: ["6030"] },
  { key: "delivery", label: "Delivery and COD charges", codes: ["6040"] },
  { key: "marketing", label: "Marketing", codes: ["6000", "6010", "6020"] },
  { key: "gateway", label: "Payment gateway and wallet fees", codes: ["7010", "7020"] },
  { key: "returns", label: "Returns, damage and stock loss", codes: ["5010", "5030"] },
  { key: "operational", label: "Operational", codes: ["6050", "6060", "6070", "6080", "6090", "6100", "7500", "7510", "7520"] },
  { key: "bank", label: "Bank charges", codes: ["7000"] },
  { key: "other", label: "Other", codes: ["8000"] },
] as const;

export type ExpenseCategoryKey = (typeof EXPENSE_CATEGORIES)[number]["key"];

const FALLBACK: Record<string, ExpenseCategoryKey> = { cogs: "purchasing", operating: "operational", financial: "bank", government: "operational", other: "other" };

/** Category for an expense account, or null for accounts the breakdown leaves out (income tax, input VAT credit). */
export function categoryOf(code: string, group: string | null): ExpenseCategoryKey | null {
  if (code === "8500" || code === "7530" || group === "tax") return null;
  const hit = EXPENSE_CATEGORIES.find((c) => (c.codes as readonly string[]).includes(code));
  if (hit) return hit.key;
  return FALLBACK[group ?? ""] ?? "other";
}

export function categorise(rows: { code: string; group: string | null; amount: number }[]) {
  const totals = new Map<ExpenseCategoryKey, { amount: number; codes: Set<string> }>();
  for (const r of rows) {
    const k = categoryOf(r.code, r.group);
    if (!k) continue;
    const t = totals.get(k) ?? { amount: 0, codes: new Set<string>() };
    t.amount += r.amount;
    t.codes.add(r.code);
    totals.set(k, t);
  }
  return EXPENSE_CATEGORIES.map((c) => ({ key: c.key, label: c.label, amount: totals.get(c.key)?.amount ?? 0 }));
}

/** Account codes behind a category, including accounts that fall back to it. */
export function codesFor(key: string, accounts: { code: string; fin_group: string | null; type: string }[]) {
  return accounts.filter((a) => a.type === "expense" && categoryOf(a.code, a.fin_group) === key).map((a) => a.code);
}

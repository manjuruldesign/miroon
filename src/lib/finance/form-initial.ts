import "server-only";
import { OWNER_PAID, UNPAID, isMoneyAccount, MANUAL_KINDS, type FinAccount, type ManualKind } from "@/lib/finance/types";
import type { EntryFormInitial } from "@/components/admin/finance/entry-form";
import { dhakaToday } from "@/lib/finance/period";

export function blankInitial(kind?: string): EntryFormInitial {
  return {
    kind: (MANUAL_KINDS as readonly string[]).includes(kind ?? "") ? (kind as ManualKind) : "expense",
    title: "",
    date: dhakaToday(),
    amount: "",
    categoryId: "",
    fromAccountId: "",
    toAccountId: "",
    fee: "",
    supplierId: "",
    counterparty: "",
    reference: "",
    notes: "",
    attachmentPath: "",
    attachmentName: "",
    taxYear: "",
    campaignId: "",
  };
}

type Line = { account_id: string; debit: number; credit: number };

/** Rebuilds form fields from a manual draft's ledger lines (inverse of buildLines in actions). */
export function initialFromEntry(
  e: {
    id: string;
    kind: string;
    title: string;
    entry_date: string;
    supplier_id: string | null;
    counterparty: string | null;
    reference: string | null;
    notes: string | null;
    attachment_url: string | null;
    tax_year?: string | null;
    campaign_id?: string | null;
  },
  lines: Line[],
  accounts: FinAccount[]
): EntryFormInitial {
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const code = (id: string) => byId.get(id)?.code;
  const debits = lines.filter((l) => Number(l.debit) > 0);
  const credits = lines.filter((l) => Number(l.credit) > 0);
  const asSource = (id?: string) => (!id ? "" : code(id) === "2900" ? UNPAID : code(id) === "3000" ? OWNER_PAID : id);
  const money = (ls: Line[]) => ls.find((l) => byId.get(l.account_id) && isMoneyAccount(byId.get(l.account_id)!))?.account_id ?? "";
  const kind = e.kind as ManualKind;
  const base = { ...blankInitial(kind), id: e.id, title: e.title, date: e.entry_date, supplierId: e.supplier_id ?? "", counterparty: e.counterparty ?? "", reference: e.reference ?? "", notes: e.notes ?? "", attachmentPath: e.attachment_url ?? "", taxYear: e.tax_year ?? "", campaignId: e.campaign_id ?? "" };
  const total = debits.reduce((s, l) => s + Number(l.debit), 0);

  switch (kind) {
    case "expense":
    case "tax_payment":
      return { ...base, amount: String(total), categoryId: debits[0]?.account_id ?? "", fromAccountId: asSource(credits[0]?.account_id) };
    case "supplier_payment":
    case "owner_withdrawal":
      return { ...base, amount: String(total), fromAccountId: asSource(credits[0]?.account_id) };
    case "owner_capital":
    case "other_income":
      return { ...base, amount: String(total), toAccountId: money(debits) };
    case "transfer":
      return { ...base, amount: String(total), toAccountId: money(debits), fromAccountId: money(credits) };
    case "cod_settlement": {
      const fee = debits.find((l) => code(l.account_id) === "6040");
      return { ...base, amount: String(total), toAccountId: money(debits), fee: fee ? String(fee.debit) : "" };
    }
    default:
      return base;
  }
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAccounts } from "@/lib/finance/queries";
import { isMoneyAccount, toPaisa, fromPaisa, MANUAL_KINDS, KIND_LABEL, UNPAID, OWNER_PAID, normaliseSettings, type FinanceSettings, type ManualKind, type LedgerLineInput } from "@/lib/finance/types";
import type { Json } from "@/lib/supabase/database.types";
import { TAX_PAYMENT_TARGETS } from "@/lib/finance/tax";

type Result<T = undefined> = { success: true; data?: T } | { success: false; error: string; duplicateOf?: { id: string; entryNo: number; date: string; title: string } };

/**
 * A new manual entry that matches an existing one (same type and amount within 3 days, and the same
 * reference, or the same counterparty/title when there's no reference) is probably entered twice.
 */
async function findDuplicate(supabase: Awaited<ReturnType<typeof createClient>>, input: { kind: string; amount: number; date: string; reference?: string; counterparty?: string; title: string }) {
  const d = new Date(`${input.date}T00:00:00Z`);
  const lo = new Date(d.getTime() - 3 * 86400000).toISOString().slice(0, 10);
  const hi = new Date(d.getTime() + 3 * 86400000).toISOString().slice(0, 10);
  const { data } = await supabase
    .from("fin_entries")
    .select("id, entry_no, entry_date, title, reference, counterparty, status")
    .eq("kind", input.kind)
    .eq("amount", fromPaisa(toPaisa(input.amount)))
    .gte("entry_date", lo)
    .lte("entry_date", hi)
    .in("status", ["draft", "posted"])
    .limit(20);
  if (!data?.length) return null;
  const { data: revs } = await supabase.from("fin_entries").select("reverses_entry_id").in("reverses_entry_id", data.map((r) => r.id));
  const reversed = new Set((revs ?? []).map((r) => r.reverses_entry_id));
  const norm = (x?: string | null) => (x ?? "").trim().toLowerCase();
  const hit = data.find((r) => {
    if (reversed.has(r.id)) return false;
    if (norm(input.reference)) return norm(r.reference) === norm(input.reference);
    if (norm(input.counterparty)) return norm(r.counterparty) === norm(input.counterparty);
    return norm(r.title) === norm(input.title);
  });
  return hit ? { id: hit.id, entryNo: Number(hit.entry_no), date: hit.entry_date, title: hit.title } : null;
}

async function owner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, uid: null as string | null, error: "Your session expired. Sign in again." };
  const { data: ok } = await supabase.rpc("is_admin");
  if (!ok) return { supabase, uid: null, error: "Only the owner can manage finance." };
  return { supabase, uid: user.id, error: null as string | null };
}

function refresh() {
  revalidatePath("/admin/finance", "layout");
}

async function log(supabase: Awaited<ReturnType<typeof createClient>>, uid: string, action: string) {
  await supabase.from("admin_activity").insert({ area: "finance", action: action.slice(0, 200), sensitive: true, actor_id: uid });
}

export interface EntryFormInput {
  id?: string | null;
  kind: ManualKind;
  title: string;
  date: string;
  amount: number;
  /** expense or tax category, or income account */
  categoryId?: string;
  /** money leaves this account (expense, supplier payment, withdrawal, transfer source, tax) */
  fromAccountId?: string;
  /** money arrives here (capital, other income, transfer target, COD deposit) */
  toAccountId?: string;
  /** COD settlement: courier charge deducted from the payout */
  fee?: number;
  supplierId?: string;
  counterparty?: string;
  paymentMethod?: string;
  reference?: string;
  notes?: string;
  attachmentPath?: string;
  /** Income tax payments: the tax year they count towards, e.g. 2026-27. */
  taxYear?: string;
  /** Attribute the cost to a campaign. */
  campaignId?: string;
  post: boolean;
  /** Skip the duplicate check after the owner confirms it isn't one. */
  allowDuplicate?: boolean;
}


async function buildLines(input: EntryFormInput): Promise<{ lines: LedgerLineInput[] } | { error: string }> {
  const accounts = await getAccounts();
  const byId = new Map(accounts.map((a) => [a.id, a]));
  const code = (c: string) => accounts.find((a) => a.code === c)!.id;
  const money = (id: string | undefined) => (id && byId.get(id) && isMoneyAccount(byId.get(id)!) ? id : null);
  const amt = fromPaisa(toPaisa(input.amount));
  if (!(amt > 0)) return { error: "Enter an amount above zero." };

  const source = (id: string | undefined, allowUnpaid: boolean): string | { error: string } => {
    if (allowUnpaid && id === UNPAID) return code("2900");
    if (id === OWNER_PAID) return code("3000");
    const m = money(id);
    return m ?? { error: "Choose which account the money came from." };
  };

  switch (input.kind) {
    case "expense": {
      const cat = input.categoryId && byId.get(input.categoryId);
      if (!cat || cat.type !== "expense" || cat.fin_group === "tax" || (cat.subtype === "cogs" && cat.code !== "5020"))
        return { error: "Choose an expense category." };
      const from = source(input.fromAccountId, true);
      if (typeof from !== "string") return from;
      return { lines: [{ account_id: cat.id, debit: amt, credit: 0 }, { account_id: from, debit: 0, credit: amt }] };
    }
    case "tax_payment": {
      const cat = input.categoryId && byId.get(input.categoryId);
      const target = cat ? TAX_PAYMENT_TARGETS.find((t) => t.code === cat.code) : undefined;
      if (!cat || !target) return { error: "Choose what the payment was for." };
      if (target.needsYear && !/^\d{4}-\d{2}$/.test(input.taxYear ?? "")) return { error: "Choose the tax year this payment is for." };
      const from = source(input.fromAccountId, false);
      if (typeof from !== "string") return from;
      return { lines: [{ account_id: cat.id, debit: amt, credit: 0 }, { account_id: from, debit: 0, credit: amt }] };
    }
    case "supplier_payment": {
      const from = source(input.fromAccountId, false);
      if (typeof from !== "string") return from;
      return { lines: [{ account_id: code("2000"), debit: amt, credit: 0 }, { account_id: from, debit: 0, credit: amt }] };
    }
    case "owner_withdrawal": {
      const from = money(input.fromAccountId);
      if (!from) return { error: "Choose which account the money left." };
      return { lines: [{ account_id: code("3100"), debit: amt, credit: 0 }, { account_id: from, debit: 0, credit: amt }] };
    }
    case "owner_capital": {
      const to = money(input.toAccountId);
      if (!to) return { error: "Choose which account received the money." };
      return { lines: [{ account_id: to, debit: amt, credit: 0 }, { account_id: code("3000"), debit: 0, credit: amt }] };
    }
    case "other_income": {
      const to = money(input.toAccountId);
      if (!to) return { error: "Choose which account received the money." };
      return { lines: [{ account_id: to, debit: amt, credit: 0 }, { account_id: code("4500"), debit: 0, credit: amt }] };
    }
    case "transfer": {
      const from = money(input.fromAccountId);
      const to = money(input.toAccountId);
      if (!from || !to) return { error: "Choose both accounts." };
      if (from === to) return { error: "The two accounts must be different." };
      return { lines: [{ account_id: to, debit: amt, credit: 0 }, { account_id: from, debit: 0, credit: amt }] };
    }
    case "cod_settlement": {
      const to = money(input.toAccountId);
      if (!to) return { error: "Choose where the payout was deposited." };
      const fee = fromPaisa(toPaisa(input.fee ?? 0));
      if (fee < 0 || fee >= amt) return { error: "The courier charge must be less than the cash collected." };
      const lines: LedgerLineInput[] = [{ account_id: to, debit: fromPaisa(toPaisa(amt - fee)), credit: 0 }];
      if (fee > 0) lines.push({ account_id: code("6040"), debit: fee, credit: 0, memo: "Courier charge" });
      lines.push({ account_id: code("1050"), debit: 0, credit: amt });
      return { lines };
    }
  }
}

export async function saveEntry(input: EntryFormInput): Promise<Result<{ id: string }>> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!MANUAL_KINDS.includes(input.kind)) return { success: false, error: "Unknown transaction type." };
  const title = input.title.trim() || KIND_LABEL[input.kind];
  if (title.length > 160) return { success: false, error: "Keep the title under 160 characters." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return { success: false, error: "Choose a date." };

  const built = await buildLines(input);
  if ("error" in built) return { success: false, error: built.error };

  if (!input.id && !input.allowDuplicate) {
    const dup = await findDuplicate(supabase, { kind: input.kind, amount: input.amount, date: input.date, reference: input.reference, counterparty: input.counterparty, title });
    if (dup) return { success: false, error: "This looks like a transaction you've already recorded.", duplicateOf: dup };
  }

  const header = {
    kind: input.kind,
    title,
    entry_date: input.date,
    supplier_id: input.supplierId ?? "",
    counterparty: input.counterparty?.trim() ?? "",
    payment_method: input.paymentMethod?.trim() ?? "",
    reference: input.reference?.trim() ?? "",
    notes: input.notes?.trim() ?? "",
    attachment_url: input.attachmentPath ?? "",
    tax_year: input.kind === "tax_payment" ? (input.taxYear ?? "") : "",
    campaign_id: input.campaignId ?? "",
  };
  const { data, error: e } = await supabase.rpc("fin_save_entry", {
    p_id: input.id ?? null,
    p_header: header as unknown as Json,
    p_lines: built.lines as unknown as Json,
    p_post: input.post,
  });
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, `${input.post ? "Posted" : "Saved draft"} · ${KIND_LABEL[input.kind]} · ${title} · ৳${input.amount}`);
  refresh();
  return { success: true, data: { id: data as string } };
}

export async function reverseEntry(id: string, reason: string): Promise<Result<{ id: string }>> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const { data, error: e } = await supabase.rpc("fin_reverse_entry", { p_id: id, p_reason: reason.trim() });
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, `Reversed an entry · ${reason.trim()}`);
  refresh();
  return { success: true, data: { id: data as string } };
}

export async function deleteDraft(id: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const { data: e } = await supabase.from("fin_entries").select("title, attachment_url, status, source_type").eq("id", id).maybeSingle();
  if (!e || e.status !== "draft" || e.source_type !== "manual") return { success: false, error: "Only manual drafts can be deleted." };
  const { error: delErr } = await supabase.from("fin_entries").delete().eq("id", id);
  if (delErr) return { success: false, error: delErr.message };
  if (e.attachment_url) await supabase.storage.from("finance-docs").remove([e.attachment_url]);
  await log(supabase, uid, `Deleted draft · ${e.title}`);
  refresh();
  return { success: true };
}

export async function addAccount(input: { name: string; subtype: "bank" | "cash" | "mfs" | "gateway"; description?: string }): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const name = input.name.trim();
  if (!name || name.length > 80) return { success: false, error: "Give the account a name (up to 80 characters)." };
  if (!["bank", "cash", "mfs", "gateway"].includes(input.subtype)) return { success: false, error: "Choose an account type." };
  const { data: existing } = await supabase.from("fin_accounts").select("code").like("code", "1%").order("code", { ascending: false });
  const used = new Set((existing ?? []).map((a) => a.code));
  let next = 1060;
  while (used.has(String(next)) && next < 1099) next++;
  if (next >= 1099) return { success: false, error: "No more money account slots. Contact support." };
  const { error: e } = await supabase.from("fin_accounts").insert({
    code: String(next),
    name,
    type: "asset",
    subtype: input.subtype,
    description: input.description?.trim() || null,
    sort_order: 65,
  });
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, `Added account · ${name}`);
  refresh();
  return { success: true };
}

export async function setAccountActive(id: string, active: boolean): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const { error: e } = await supabase.from("fin_accounts").update({ is_active: active }).eq("id", id).eq("is_system", false);
  if (e) return { success: false, error: e.message };
  refresh();
  return { success: true };
}

/** Opening balance for a money account: what it held on the day Finance starts tracking it. */
export async function recordOpeningBalance(input: { accountId: string; amount: number; date: string }): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const accounts = await getAccounts(supabase);
  const acc = accounts.find((a) => a.id === input.accountId);
  if (!acc || !isMoneyAccount(acc)) return { success: false, error: "Choose a money account." };
  const amt = fromPaisa(toPaisa(input.amount));
  if (!(amt > 0)) return { success: false, error: "Enter an amount above zero." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return { success: false, error: "Choose a date." };
  const opening = accounts.find((a) => a.code === "3900")!;
  const { error: e } = await supabase.rpc("fin_save_entry", {
    p_id: null,
    p_header: { kind: "opening_balance", title: `Opening balance · ${acc.name}`, entry_date: input.date } as unknown as Json,
    p_lines: [
      { account_id: acc.id, debit: amt, credit: 0 },
      { account_id: opening.id, debit: 0, credit: amt },
    ] as unknown as Json,
    p_post: true,
  });
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, `Opening balance · ${acc.name} · ৳${amt}`);
  refresh();
  return { success: true };
}

export async function saveFinanceSettings(input: Partial<FinanceSettings>): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const v = normaliseSettings(input);
  for (const k of ["marketingCapPct", "maxReturnRatePct", "maxCancellationRatePct", "maxCodRejectionRatePct", "minProductMarginPct"] as const) {
    const x = v[k];
    if (x !== null && !(x > 0 && x <= 100)) return { success: false, error: "Percentage limits must be between 1% and 100%, or empty." };
  }
  for (const k of ["maxInventoryInvestment", "maxMonthlyWithdrawals", "missingReceiptAbove"] as const) {
    const x = v[k];
    if (x !== null && x < 0) return { success: false, error: "Amounts can't be negative." };
  }
  if ([v.founderRewardPct, v.reinvestmentPct, v.reservePct].some((x) => x < 0) || Math.round((v.founderRewardPct + v.reinvestmentPct + v.reservePct) * 100) !== 10000)
    return { success: false, error: "Profit allocation percentages must add up to 100%." };
  const { error: e } = await supabase.from("app_settings").upsert({
    key: "finance",
    value: v as unknown as Json,
    updated_by: uid,
    updated_at: new Date().toISOString(),
  });
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, "Updated finance settings");
  refresh();
  return { success: true };
}

"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getAccounts } from "@/lib/finance/queries";
import { getIncomeTaxSummary } from "@/lib/finance/tax-queries";
import { fromPaisa, toPaisa } from "@/lib/finance/types";
import { EMPTY_TAX_PROFILE, type Slab, type TaxProfile } from "@/lib/finance/tax";
import type { Json } from "@/lib/supabase/database.types";

type Result<T = undefined> = { success: true; data?: T } | { success: false; error: string };
const YEAR = /^\d{4}-\d{2}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

async function owner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, uid: null as string | null, error: "Your session expired. Sign in again." };
  const { data: ok } = await supabase.rpc("is_admin");
  if (!ok) return { supabase, uid: null, error: "Only the owner can manage tax records." };
  return { supabase, uid: user.id, error: null as string | null };
}

async function log(supabase: Awaited<ReturnType<typeof createClient>>, uid: string, action: string) {
  await supabase.from("admin_activity").insert({ area: "finance", action: action.slice(0, 200), sensitive: true, actor_id: uid });
}

const refresh = () => revalidatePath("/admin/finance", "layout");

// ───────────────────────── Profile ─────────────────────────

export async function saveTaxProfile(input: TaxProfile): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const clean = Object.fromEntries(
    Object.keys(EMPTY_TAX_PROFILE).map((k) => [k, String((input as unknown as Record<string, unknown>)[k] ?? "").trim().slice(0, k === "notes" || k === "businessAddress" ? 1000 : 120)])
  ) as unknown as TaxProfile;
  if (clean.tin && !/^\d{12}$/.test(clean.tin)) return { success: false, error: "e-TIN is 12 digits. Check the number on your certificate." };
  if (clean.vatStatus === "vat_registered" && !clean.bin) return { success: false, error: "Add your BIN to mark the business VAT registered." };
  const { error: e } = await supabase.from("app_settings").upsert({ key: "tax_profile", value: clean as unknown as Json, updated_by: uid, updated_at: new Date().toISOString() });
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, "Updated business tax profile");
  refresh();
  return { success: true };
}

// ───────────────────────── Rules ─────────────────────────

export interface RuleInput {
  kind: "income" | "vat";
  name: string;
  effectiveFrom: string;
  effectiveTo?: string;
  method?: "slabs" | "flat";
  slabs?: Slab[];
  flatRate?: number;
  minimumTax?: number;
  vatRate?: number;
  categoryId?: string;
  pricesIncludeVat?: boolean;
  source?: string;
  reviewed?: boolean;
  notes?: string;
}

export async function saveTaxRule(input: RuleInput): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!input.name.trim()) return { success: false, error: "Give the rule a name, e.g. the tax year or Finance Act it comes from." };
  if (!DATE.test(input.effectiveFrom)) return { success: false, error: "Choose when the rule takes effect." };
  if (input.effectiveTo && (!DATE.test(input.effectiveTo) || input.effectiveTo < input.effectiveFrom)) return { success: false, error: "The end date must be after the start date." };
  if (!input.source?.trim()) return { success: false, error: "Say where the rates come from (law, NBR circular, or your accountant)." };

  const row: Record<string, unknown> = {
    kind: input.kind,
    name: input.name.trim().slice(0, 120),
    effective_from: input.effectiveFrom,
    effective_to: input.effectiveTo || null,
    source: input.source.trim().slice(0, 300),
    reviewed_by_accountant: !!input.reviewed,
    notes: input.notes?.trim().slice(0, 1000) || null,
    created_by: uid,
  };

  if (input.kind === "income") {
    if (input.method === "flat") {
      if (!(Number(input.flatRate) >= 0 && Number(input.flatRate) <= 100)) return { success: false, error: "Enter a rate between 0 and 100%." };
      Object.assign(row, { method: "flat", flat_rate: Number(input.flatRate), slabs: null });
    } else {
      const slabs = (input.slabs ?? []).map((s) => ({ upto: s.upto === null || (s.upto as unknown) === "" ? null : Number(s.upto), rate: Number(s.rate) }));
      if (slabs.length === 0) return { success: false, error: "Add at least one band." };
      let prev = 0;
      for (const [i, s] of slabs.entries()) {
        if (!(s.rate >= 0 && s.rate <= 100)) return { success: false, error: `Band ${i + 1}: rate must be between 0 and 100%.` };
        if (s.upto === null && i !== slabs.length - 1) return { success: false, error: "Only the last band can be open-ended." };
        if (s.upto !== null && !(s.upto > prev)) return { success: false, error: `Band ${i + 1}: each upper limit must be higher than the one before.` };
        if (s.upto !== null) prev = s.upto;
      }
      Object.assign(row, { method: "slabs", slabs, flat_rate: null });
    }
    if (input.minimumTax !== undefined && input.minimumTax !== null && String(input.minimumTax) !== "") {
      if (!(Number(input.minimumTax) >= 0)) return { success: false, error: "Minimum tax can't be negative." };
      row.minimum_tax = Number(input.minimumTax);
    }
  } else {
    if (!(Number(input.vatRate) >= 0 && Number(input.vatRate) <= 100)) return { success: false, error: "Enter a VAT rate between 0 and 100%." };
    Object.assign(row, { vat_rate: Number(input.vatRate), category_id: input.categoryId || null, prices_include_vat: input.pricesIncludeVat !== false });
  }

  const { error: e } = await supabase.from("fin_tax_rules").insert(row as never);
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, `Added ${input.kind === "vat" ? "VAT" : "income tax"} rule · ${row.name}`);
  refresh();
  return { success: true };
}

export async function deleteTaxRule(id: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const { data } = await supabase.from("fin_tax_rules").delete().eq("id", id).select("name").maybeSingle();
  await log(supabase, uid, `Deleted tax rule · ${data?.name ?? id}`);
  refresh();
  return { success: true };
}

// ───────────────────────── Adjustments and TDS ─────────────────────────

export async function addTaxAdjustment(input: { taxYear: string; description: string; amount: number; reviewed: boolean; notes?: string }): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!YEAR.test(input.taxYear)) return { success: false, error: "Choose a tax year." };
  if (!input.description.trim()) return { success: false, error: "Describe the adjustment." };
  const amount = fromPaisa(toPaisa(input.amount));
  if (!amount) return { success: false, error: "Enter an amount. Use a minus sign to reduce taxable income." };
  const { error: e } = await supabase.from("fin_tax_adjustments").insert({
    tax_year: input.taxYear,
    description: input.description.trim().slice(0, 200),
    amount,
    reviewed_by_accountant: input.reviewed,
    notes: input.notes?.trim() || null,
    created_by: uid,
  });
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, `Tax adjustment ${input.taxYear} · ${input.description.trim()} · ৳${amount}`);
  refresh();
  return { success: true };
}

export async function deleteTaxAdjustment(id: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  await supabase.from("fin_tax_adjustments").delete().eq("id", id);
  await log(supabase, uid, "Deleted a tax adjustment");
  refresh();
  return { success: true };
}

export async function addTds(input: { taxYear: string; date: string; deductedBy: string; description?: string; amount: number; certificatePath?: string }): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!YEAR.test(input.taxYear) || !DATE.test(input.date)) return { success: false, error: "Choose the tax year and date." };
  if (!input.deductedBy.trim()) return { success: false, error: "Who deducted the tax?" };
  if (!(input.amount > 0)) return { success: false, error: "Enter the amount deducted." };
  const { error: e } = await supabase.from("fin_tds_records").insert({
    tax_year: input.taxYear,
    deducted_on: input.date,
    deducted_by: input.deductedBy.trim().slice(0, 120),
    description: input.description?.trim().slice(0, 200) || null,
    amount: fromPaisa(toPaisa(input.amount)),
    certificate_path: input.certificatePath || null,
    certificate_received: !!input.certificatePath,
    created_by: uid,
  });
  if (e) return { success: false, error: e.message };
  if (input.certificatePath) {
    await supabase.from("fin_tax_documents").insert({
      doc_type: "tds_certificate",
      title: `TDS certificate · ${input.deductedBy.trim()}`,
      tax_year: input.taxYear,
      doc_date: input.date,
      file_path: input.certificatePath,
      uploaded_by: uid,
    });
  }
  await log(supabase, uid, `TDS recorded ${input.taxYear} · ${input.deductedBy.trim()} · ৳${input.amount}`);
  refresh();
  return { success: true };
}

export async function deleteTds(id: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  await supabase.from("fin_tds_records").delete().eq("id", id);
  await log(supabase, uid, "Deleted a TDS record");
  refresh();
  return { success: true };
}

// ───────────────────────── Confirmed assessment ─────────────────────────

/** Records the final income tax for a year (from the filed return or assessment) in the ledger. */
export async function confirmAssessment(input: { taxYear: string; amount: number; date: string; reference?: string; documentPath?: string }): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!YEAR.test(input.taxYear) || !DATE.test(input.date)) return { success: false, error: "Choose the tax year and date." };
  const amount = fromPaisa(toPaisa(input.amount));
  if (!(amount > 0)) return { success: false, error: "Enter the confirmed tax amount." };
  const summary = await getIncomeTaxSummary(input.taxYear);
  if (summary.confirmedTax !== null) return { success: false, error: "This year already has a confirmed assessment. Reverse it from Transactions to replace it." };

  const accounts = await getAccounts(supabase);
  const id = (c: string) => accounts.find((a) => a.code === c)!.id;
  const fromAdvance = Math.min(amount, Math.max(0, summary.advancePaid));
  const due = fromPaisa(toPaisa(amount - fromAdvance));
  const lines = [{ account_id: id("8500"), debit: amount, credit: 0 }];
  if (fromAdvance > 0) lines.push({ account_id: id("1400"), debit: 0, credit: fromAdvance });
  if (due > 0) lines.push({ account_id: id("2100"), debit: 0, credit: due });

  const { error: e } = await supabase.rpc("fin_save_entry", {
    p_id: null,
    p_header: {
      kind: "tax_assessment",
      title: `Income tax confirmed · ${input.taxYear}`,
      entry_date: input.date,
      reference: input.reference ?? "",
      attachment_url: input.documentPath ?? "",
      tax_year: input.taxYear,
    } as unknown as Json,
    p_lines: lines as unknown as Json,
    p_post: true,
  });
  if (e) return { success: false, error: e.message };
  if (input.documentPath) {
    await supabase.from("fin_tax_documents").insert({ doc_type: "tax_return", title: `Tax return / assessment · ${input.taxYear}`, tax_year: input.taxYear, doc_date: input.date, file_path: input.documentPath, uploaded_by: uid });
  }
  await log(supabase, uid, `Confirmed income tax ${input.taxYear} · ৳${amount}`);
  refresh();
  return { success: true };
}

// ───────────────────────── VAT returns ─────────────────────────

export async function saveVatReturn(input: {
  id?: string;
  month: string; // YYYY-MM
  outputVat: number;
  inputVat: number;
  adjustments: number;
  status: "draft" | "filed" | "paid";
  filedOn?: string;
  reference?: string;
  documentPath?: string;
  notes?: string;
}): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!/^\d{4}-\d{2}$/.test(input.month)) return { success: false, error: "Choose the month." };
  if (!(input.outputVat >= 0) || !(input.inputVat >= 0)) return { success: false, error: "VAT amounts can't be negative. Use adjustments for corrections." };
  if (input.status !== "draft" && !DATE.test(input.filedOn ?? "")) return { success: false, error: "Add the date you filed the return." };
  const row = {
    period_month: `${input.month}-01`,
    output_vat: fromPaisa(toPaisa(input.outputVat)),
    input_vat: fromPaisa(toPaisa(input.inputVat)),
    adjustments: fromPaisa(toPaisa(input.adjustments || 0)),
    status: input.status,
    filed_on: input.status === "draft" ? null : input.filedOn,
    reference: input.reference?.trim() || null,
    document_path: input.documentPath || null,
    notes: input.notes?.trim() || null,
    updated_at: new Date().toISOString(),
  };
  const q = input.id
    ? supabase.from("fin_vat_returns").update(row).eq("id", input.id).select("id").single()
    : supabase.from("fin_vat_returns").insert({ ...row, created_by: uid }).select("id").single();
  const { data, error: e } = await q;
  if (e) return { success: false, error: e.code === "23505" ? "There's already a return for that month. Edit it instead." : e.message };
  const { error: syncErr } = await supabase.rpc("fin_sync_vat_return", { p_id: data!.id });
  if (syncErr) return { success: false, error: `Saved, but the ledger didn't update: ${syncErr.message}` };
  if (input.documentPath) {
    await supabase.from("fin_tax_documents").insert({ doc_type: "vat_return", title: `VAT return · ${input.month}`, doc_date: input.filedOn || null, file_path: input.documentPath, uploaded_by: uid });
  }
  await log(supabase, uid, `VAT return ${input.month} · ${input.status}`);
  refresh();
  return { success: true };
}

// ───────────────────────── Compliance calendar ─────────────────────────

export async function saveComplianceItem(input: { id?: string; title: string; kind: string; dueDate: string; recurrence: string; remindDays: number; notes?: string }): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!input.title.trim()) return { success: false, error: "Give the deadline a title." };
  if (!DATE.test(input.dueDate)) return { success: false, error: "Choose the due date." };
  const row = {
    title: input.title.trim().slice(0, 160),
    kind: input.kind,
    due_date: input.dueDate,
    recurrence: input.recurrence,
    remind_days: Math.max(0, Math.min(120, Math.round(input.remindDays || 0))),
    notes: input.notes?.trim() || null,
  };
  const { error: e } = input.id
    ? await supabase.from("fin_compliance_items").update(row).eq("id", input.id)
    : await supabase.from("fin_compliance_items").insert({ ...row, created_by: uid });
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, `Compliance deadline · ${row.title} · ${row.due_date}`);
  refresh();
  return { success: true };
}

function nextDue(date: string, recurrence: string) {
  const d = new Date(`${date}T00:00:00Z`);
  const months = recurrence === "monthly" ? 1 : recurrence === "quarterly" ? 3 : 12;
  const day = d.getUTCDate();
  const n = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const last = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth() + 1, 0)).getUTCDate();
  n.setUTCDate(Math.min(day, last));
  return n.toISOString().slice(0, 10);
}

export async function completeComplianceItem(id: string, completedOn: string): Promise<Result<{ next?: string }>> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const { data: item } = await supabase.from("fin_compliance_items").select("*").eq("id", id).maybeSingle();
  if (!item) return { success: false, error: "Deadline not found." };
  const { error: e } = await supabase.from("fin_compliance_items").update({ status: "done", completed_on: DATE.test(completedOn) ? completedOn : null }).eq("id", id);
  if (e) return { success: false, error: e.message };
  let next: string | undefined;
  if (item.recurrence !== "none") {
    next = nextDue(item.due_date, item.recurrence);
    await supabase.from("fin_compliance_items").insert({
      title: item.title,
      kind: item.kind,
      due_date: next,
      recurrence: item.recurrence,
      remind_days: item.remind_days,
      notes: item.notes,
      created_by: uid,
    });
  }
  await log(supabase, uid, `Completed · ${item.title}`);
  refresh();
  return { success: true, data: { next } };
}

export async function reopenComplianceItem(id: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  await supabase.from("fin_compliance_items").update({ status: "open", completed_on: null }).eq("id", id);
  refresh();
  return { success: true };
}

export async function deleteComplianceItem(id: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const { data } = await supabase.from("fin_compliance_items").delete().eq("id", id).select("title").maybeSingle();
  await log(supabase, uid, `Deleted deadline · ${data?.title ?? ""}`);
  refresh();
  return { success: true };
}

// ───────────────────────── Documents ─────────────────────────

export async function addTaxDocument(input: { docType: string; title: string; taxYear?: string; docDate?: string; filePath: string; fileName?: string; notes?: string }): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!input.filePath) return { success: false, error: "Upload a file first." };
  if (!input.title.trim()) return { success: false, error: "Give the document a title." };
  const { error: e } = await supabase.from("fin_tax_documents").insert({
    doc_type: input.docType,
    title: input.title.trim().slice(0, 160),
    tax_year: input.taxYear && YEAR.test(input.taxYear) ? input.taxYear : null,
    doc_date: input.docDate && DATE.test(input.docDate) ? input.docDate : null,
    file_path: input.filePath,
    file_name: input.fileName?.slice(0, 200) || null,
    notes: input.notes?.trim() || null,
    uploaded_by: uid,
  });
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, `Uploaded tax document · ${input.title.trim()}`);
  refresh();
  return { success: true };
}

export async function deleteTaxDocument(id: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const { data } = await supabase.from("fin_tax_documents").delete().eq("id", id).select("file_path, title").maybeSingle();
  if (data?.file_path) {
    // Keep the file if a ledger entry, TDS record or VAT return still points at it.
    const [{ count: a }, { count: b }, { count: c }] = await Promise.all([
      supabase.from("fin_entries").select("id", { count: "exact", head: true }).eq("attachment_url", data.file_path),
      supabase.from("fin_tds_records").select("id", { count: "exact", head: true }).eq("certificate_path", data.file_path),
      supabase.from("fin_vat_returns").select("id", { count: "exact", head: true }).eq("document_path", data.file_path),
    ]);
    if (!a && !b && !c) await supabase.storage.from("finance-docs").remove([data.file_path]);
  }
  await log(supabase, uid, `Deleted tax document · ${data?.title ?? ""}`);
  refresh();
  return { success: true };
}

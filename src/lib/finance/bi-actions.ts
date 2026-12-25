"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { syncRiskRegister } from "@/lib/finance/bi";
import { fromPaisa, toPaisa } from "@/lib/finance/types";

type Result<T = undefined> = { success: true; data?: T } | { success: false; error: string };
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH = /^\d{4}-\d{2}$/;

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
async function log(supabase: Awaited<ReturnType<typeof createClient>>, uid: string, action: string) {
  await supabase.from("admin_activity").insert({ area: "finance", action: action.slice(0, 200), sensitive: true, actor_id: uid });
}
const refresh = () => revalidatePath("/admin/finance", "layout");
const money = (n: number) => fromPaisa(toPaisa(n));

// ───────────────────────── Risks ─────────────────────────

export async function runRiskScan(): Promise<Result<{ detected: number }>> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  try {
    const detected = await syncRiskRegister();
    await log(supabase, uid, `Ran risk scan · ${detected} detected`);
    refresh();
    return { success: true, data: { detected } };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "The scan failed." };
  }
}

export async function setRiskStatus(id: string, status: "open" | "in_progress" | "resolved", note?: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const patch =
    status === "resolved"
      ? { status, resolved_at: new Date().toISOString(), resolved_by: uid, resolution_note: note?.trim().slice(0, 500) || null, auto_resolved: false }
      : { status, resolved_at: null, resolved_by: null, resolution_note: null, auto_resolved: false };
  const { data, error: e } = await supabase.from("fin_risk_alerts").update(patch).eq("id", id).select("title").maybeSingle();
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, `Risk ${status.replace("_", " ")} · ${data?.title ?? ""}`);
  refresh();
  return { success: true };
}

// ───────────────────────── Planned cash items ─────────────────────────

export async function savePlannedItem(input: {
  id?: string;
  title: string;
  direction: "in" | "out";
  category: string;
  amount: number;
  expectedDate: string;
  recurrence: string;
  notes?: string;
}): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!input.title.trim()) return { success: false, error: "Give it a title." };
  if (!(input.amount > 0)) return { success: false, error: "Enter an amount above zero." };
  if (!DATE.test(input.expectedDate)) return { success: false, error: "Choose the expected date." };
  const row = {
    title: input.title.trim().slice(0, 160),
    direction: input.direction,
    category: input.category,
    amount: money(input.amount),
    expected_date: input.expectedDate,
    recurrence: input.recurrence,
    notes: input.notes?.trim() || null,
  };
  const { error: e } = input.id
    ? await supabase.from("fin_planned_items").update(row).eq("id", input.id)
    : await supabase.from("fin_planned_items").insert({ ...row, created_by: uid });
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, `Planned ${input.direction === "in" ? "inflow" : "outflow"} · ${row.title} · ৳${row.amount}`);
  refresh();
  return { success: true };
}

export async function setPlannedStatus(id: string, status: "done" | "cancelled" | "planned"): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const { data: item } = await supabase.from("fin_planned_items").select("*").eq("id", id).maybeSingle();
  if (!item) return { success: false, error: "Item not found." };
  if (status === "done" && item.recurrence !== "none") {
    // Recurring: move to the next occurrence instead of closing it.
    const months = item.recurrence === "monthly" ? 1 : item.recurrence === "quarterly" ? 3 : 12;
    const d = new Date(`${item.expected_date}T00:00:00Z`);
    const n = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, Math.min(d.getUTCDate(), 28)));
    await supabase.from("fin_planned_items").update({ expected_date: n.toISOString().slice(0, 10) }).eq("id", id);
  } else {
    await supabase.from("fin_planned_items").update({ status }).eq("id", id);
  }
  refresh();
  return { success: true };
}

export async function deletePlannedItem(id: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  await supabase.from("fin_planned_items").delete().eq("id", id);
  refresh();
  return { success: true };
}

// ───────────────────────── Budgets and targets ─────────────────────────

export async function saveBudgets(month: string, rows: { area: string; amount: number | null }[]): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!MONTH.test(month)) return { success: false, error: "Choose a month." };
  const m = `${month}-01`;
  for (const r of rows) {
    if (r.amount === null) await supabase.from("fin_budgets").delete().eq("month", m).eq("area", r.area);
    else {
      if (!(r.amount >= 0)) return { success: false, error: "Budgets can't be negative." };
      const { error: e } = await supabase.from("fin_budgets").upsert({ month: m, area: r.area, amount: money(r.amount), created_by: uid, updated_at: new Date().toISOString() }, { onConflict: "month,area" });
      if (e) return { success: false, error: e.message };
    }
  }
  await log(supabase, uid, `Budgets saved · ${month}`);
  refresh();
  return { success: true };
}

export async function copyBudgets(fromMonth: string, toMonth: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const { data } = await supabase.from("fin_budgets").select("area, amount").eq("month", `${fromMonth}-01`);
  if (!data?.length) return { success: false, error: "No budget to copy from that month." };
  for (const r of data)
    await supabase.from("fin_budgets").upsert({ month: `${toMonth}-01`, area: r.area, amount: r.amount, created_by: uid, updated_at: new Date().toISOString() }, { onConflict: "month,area" });
  refresh();
  return { success: true };
}

export async function saveTargets(month: string, rows: { metric: string; target: number | null }[]): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!MONTH.test(month)) return { success: false, error: "Choose a month." };
  const m = `${month}-01`;
  for (const r of rows) {
    if (r.target === null) await supabase.from("fin_targets").delete().eq("month", m).eq("metric", r.metric);
    else {
      if (!(r.target >= 0)) return { success: false, error: "Targets can't be negative." };
      const { error: e } = await supabase.from("fin_targets").upsert({ month: m, metric: r.metric, target: money(r.target), created_by: uid, updated_at: new Date().toISOString() }, { onConflict: "month,metric" });
      if (e) return { success: false, error: e.message };
    }
  }
  await log(supabase, uid, `Targets saved · ${month}`);
  refresh();
  return { success: true };
}

// ───────────────────────── Campaigns ─────────────────────────

export async function saveCampaign(input: { id?: string; code: string; name: string; start: string; end: string; productIds: string[]; categoryIds: string[]; notes?: string }): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const code = input.code.trim().toUpperCase();
  if (!/^[A-Z0-9-]{2,24}$/.test(code)) return { success: false, error: "Campaign ID: 2–24 letters, numbers or dashes, e.g. EID-2026." };
  if (!input.name.trim()) return { success: false, error: "Name the campaign." };
  if (!DATE.test(input.start) || !DATE.test(input.end) || input.end < input.start) return { success: false, error: "Choose a start date and an end date on or after it." };
  const row = { code, name: input.name.trim().slice(0, 120), start_date: input.start, end_date: input.end, product_ids: input.productIds, category_ids: input.categoryIds, notes: input.notes?.trim() || null };
  const { error: e } = input.id ? await supabase.from("fin_campaigns").update(row).eq("id", input.id) : await supabase.from("fin_campaigns").insert({ ...row, created_by: uid });
  if (e) return { success: false, error: e.code === "23505" ? "That campaign ID is already used." : e.message };
  await log(supabase, uid, `Campaign saved · ${code}`);
  refresh();
  return { success: true };
}

export async function deleteCampaign(id: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  const { data } = await supabase.from("fin_campaigns").delete().eq("id", id).select("code").maybeSingle();
  await log(supabase, uid, `Campaign deleted · ${data?.code ?? ""}`);
  refresh();
  return { success: true };
}

// ───────────────────────── Profit allocation ─────────────────────────

export async function saveAllocation(input: {
  label: string;
  basis: "period" | "campaign";
  from?: string;
  to?: string;
  campaignId?: string;
  netProfit: number;
  founderReward: number;
  reinvestment: number;
  reserve: number;
  notes?: string;
}): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  if (!input.label.trim()) return { success: false, error: "Give the allocation a label." };
  const parts = [input.founderReward, input.reinvestment, input.reserve];
  if (parts.some((x) => !(x >= 0))) return { success: false, error: "Allocations can't be negative." };
  if (!(input.netProfit > 0)) return { success: false, error: "There's no profit to allocate for this basis." };
  if (toPaisa(parts.reduce((s, x) => s + x, 0)) > toPaisa(input.netProfit)) return { success: false, error: "You've allocated more than the net profit." };
  const { error: e } = await supabase.from("fin_profit_allocations").insert({
    label: input.label.trim().slice(0, 120),
    basis: input.basis,
    period_from: input.basis === "period" ? input.from || null : null,
    period_to: input.basis === "period" ? input.to || null : null,
    campaign_id: input.basis === "campaign" ? input.campaignId || null : null,
    net_profit: money(input.netProfit),
    founder_reward: money(input.founderReward),
    reinvestment: money(input.reinvestment),
    reserve: money(input.reserve),
    notes: input.notes?.trim() || null,
    created_by: uid,
  });
  if (e) return { success: false, error: e.message };
  await log(supabase, uid, `Profit allocated · ${input.label.trim()}`);
  refresh();
  return { success: true };
}

export async function deleteAllocation(id: string): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  await supabase.from("fin_profit_allocations").delete().eq("id", id);
  refresh();
  return { success: true };
}

export async function linkAllocationPayout(id: string, entryId: string | null): Promise<Result> {
  const { supabase, uid, error } = await owner();
  if (!uid) return { success: false, error: error! };
  await supabase.from("fin_profit_allocations").update({ payout_entry_id: entryId }).eq("id", id);
  refresh();
  return { success: true };
}

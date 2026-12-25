"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { CostProfile } from "@/lib/finance/pricing";

type Result = { success: true } | { success: false; error: string };

const LIMITS: Record<keyof CostProfile, [number, number]> = {
  packaging: [0, 1e7],
  outboundDelivery: [0, 1e7],
  customerDeliveryCharge: [0, 1e7],
  codFeePct: [0, 100],
  gatewayFeePct: [0, 100],
  marketingPerOrder: [0, 1e7],
  returnAllowancePct: [0, 100],
  otherPerUnit: [0, 1e7],
  targetMarginPct: [0, 95],
};

async function owner() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, error: "Your session expired. Sign in again." };
  const { data: ok } = await supabase.rpc("is_admin");
  if (!ok) return { supabase, error: "Only the owner can manage finance." };
  return { supabase, error: null };
}

/** Saves the default cost profile (variantId null) or one product variant's override. */
export async function saveCostProfile(variantId: string | null, p: CostProfile): Promise<Result> {
  const { supabase, error } = await owner();
  if (error) return { success: false, error };
  for (const [k, [lo, hi]] of Object.entries(LIMITS) as [keyof CostProfile, [number, number]][]) {
    const v = p[k];
    if (!Number.isFinite(v) || v < lo || v > hi) return { success: false, error: `Check “${k}”: it must be between ${lo} and ${hi}.` };
  }
  const row = {
    variant_id: variantId,
    packaging: p.packaging,
    outbound_delivery: p.outboundDelivery,
    customer_delivery_charge: p.customerDeliveryCharge,
    cod_fee_pct: p.codFeePct,
    gateway_fee_pct: p.gatewayFeePct,
    marketing_per_order: p.marketingPerOrder,
    return_allowance_pct: p.returnAllowancePct,
    other_per_unit: p.otherPerUnit,
    target_margin_pct: p.targetMarginPct,
    updated_at: new Date().toISOString(),
  };
  const q = supabase.from("fin_cost_profiles").select("id");
  const { data: existing } = await (variantId ? q.eq("variant_id", variantId) : q.is("variant_id", null)).maybeSingle();
  const { error: e } = existing
    ? await supabase.from("fin_cost_profiles").update(row).eq("id", existing.id)
    : await supabase.from("fin_cost_profiles").insert(row);
  if (e) return { success: false, error: e.message };
  revalidatePath("/admin/finance/costing", "layout");
  return { success: true };
}

/** Drops a variant's override so it uses the defaults again. */
export async function resetCostProfile(variantId: string): Promise<Result> {
  const { supabase, error } = await owner();
  if (error) return { success: false, error };
  const { error: e } = await supabase.from("fin_cost_profiles").delete().eq("variant_id", variantId);
  if (e) return { success: false, error: e.message };
  revalidatePath("/admin/finance/costing", "layout");
  return { success: true };
}

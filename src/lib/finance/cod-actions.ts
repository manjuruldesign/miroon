"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { fromPaisa, toPaisa } from "@/lib/finance/types";

type Result<T = undefined> = { success: true; data?: T } | { success: false; error: string };

export interface CodSettlementInput {
  courier: string;
  settledOn: string;
  depositAccountId: string;
  fee: number;
  reference?: string;
  notes?: string;
  lines: { orderId: string; collected: number; shortfall: "owed" | "write_off" }[];
}

export async function recordCodSettlement(input: CodSettlementInput): Promise<Result<{ id: string }>> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Your session expired. Sign in again." };
  const { data: ok } = await supabase.rpc("is_admin");
  if (!ok) return { success: false, error: "Only the owner can manage finance." };

  if (!input.courier.trim()) return { success: false, error: "Name the courier." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.settledOn)) return { success: false, error: "Choose the payout date." };
  if (!input.lines.length) return { success: false, error: "Select at least one order." };
  if (!(input.fee >= 0)) return { success: false, error: "The courier charge can't be negative." };

  const { data, error } = await supabase.rpc("fin_record_cod_settlement", {
    p: {
      courier: input.courier.trim().slice(0, 80),
      settled_on: input.settledOn,
      deposit_account_id: input.depositAccountId,
      fee: fromPaisa(toPaisa(input.fee)),
      reference: input.reference?.trim().slice(0, 80) ?? "",
      notes: input.notes?.trim().slice(0, 1000) ?? "",
      lines: input.lines.map((l) => ({ order_id: l.orderId, collected: fromPaisa(toPaisa(l.collected)), shortfall: l.shortfall })),
    },
  });
  if (error) return { success: false, error: error.message };

  await supabase.from("admin_activity").insert({
    area: "finance",
    action: `Recorded COD settlement · ${input.courier.trim()} · ${input.lines.length} order${input.lines.length === 1 ? "" : "s"}`.slice(0, 200),
    sensitive: true,
    actor_id: user.id,
  });
  revalidatePath("/admin/finance", "layout");
  revalidatePath("/admin/orders", "layout");
  return { success: true, data: { id: data as string } };
}

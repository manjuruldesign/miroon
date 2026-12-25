"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath, revalidateTag } from "next/cache";

export interface ReceiveStockInput {
  variant_id: string;
  supplier_id: string | null;
  purchase_date: string;
  purchase_quantity: number;
  supplier_unit_cost: number;
  freight_allocated: number;
  duties_allocated: number;
  other_cost_allocated: number;
  notes: string;
}

export interface AdjustBatchInput {
  remaining_quantity: number;
  damaged_quantity: number;
  notes: string;
}

export type ActionResult =
  | { success: true; id: string }
  | { success: false; error: string; fieldErrors?: Record<string, string> };

function validateReceive(input: ReceiveStockInput): Record<string, string> | null {
  const errors: Record<string, string> = {};
  if (!input.variant_id) errors.variant_id = "Pick a variant to receive stock for.";
  if (!input.purchase_date) errors.purchase_date = "Purchase date is required.";
  if (!Number.isFinite(input.purchase_quantity) || input.purchase_quantity <= 0) {
    errors.purchase_quantity = "Quantity must be greater than 0.";
  }
  if (!Number.isFinite(input.supplier_unit_cost) || input.supplier_unit_cost < 0) {
    errors.supplier_unit_cost = "Unit cost can't be negative.";
  }
  for (const key of ["freight_allocated", "duties_allocated", "other_cost_allocated"] as const) {
    if (!Number.isFinite(input[key]) || input[key] < 0) {
      errors[key] = "Can't be negative.";
    }
  }
  return Object.keys(errors).length ? errors : null;
}

export async function receiveStock(input: ReceiveStockInput): Promise<ActionResult> {
  const fieldErrors = validateReceive(input);
  if (fieldErrors) return { success: false, error: "Please fix the highlighted fields.", fieldErrors };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inventory_batches")
    .insert({
      variant_id: input.variant_id,
      supplier_id: input.supplier_id,
      purchase_date: input.purchase_date,
      purchase_quantity: input.purchase_quantity,
      remaining_quantity: input.purchase_quantity,
      damaged_quantity: 0,
      supplier_unit_cost: input.supplier_unit_cost,
      freight_allocated: input.freight_allocated,
      duties_allocated: input.duties_allocated,
      other_cost_allocated: input.other_cost_allocated,
      notes: input.notes.trim() || null,
    })
    .select("id")
    .single();

  if (error) return { success: false, error: error.message };

  revalidatePath("/admin/inventory");

  revalidateTag("catalog", "max");
  return { success: true, id: data.id };
}

export async function adjustBatch(id: string, input: AdjustBatchInput): Promise<ActionResult> {
  const fieldErrors: Record<string, string> = {};
  if (!Number.isInteger(input.remaining_quantity) || input.remaining_quantity < 0) {
    fieldErrors.remaining_quantity = "Must be 0 or more.";
  }
  if (!Number.isInteger(input.damaged_quantity) || input.damaged_quantity < 0) {
    fieldErrors.damaged_quantity = "Must be 0 or more.";
  }
  if (Object.keys(fieldErrors).length) {
    return { success: false, error: "Please fix the highlighted fields.", fieldErrors };
  }

  const supabase = await createClient();

  // A batch's own purchase_quantity is the ceiling: stock still on hand plus
  // whatever's been written off as damaged can never exceed what was
  // actually received.
  const { data: existing, error: fetchError } = await supabase
    .from("inventory_batches")
    .select("purchase_quantity")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) return { success: false, error: fetchError.message };
  if (!existing) return { success: false, error: "Batch not found." };

  if (input.remaining_quantity + input.damaged_quantity > existing.purchase_quantity) {
    return {
      success: false,
      error: "Remaining + damaged can't exceed the quantity originally purchased.",
      fieldErrors: { remaining_quantity: `Purchased: ${existing.purchase_quantity}` },
    };
  }

  const { error } = await supabase
    .from("inventory_batches")
    .update({
      remaining_quantity: input.remaining_quantity,
      damaged_quantity: input.damaged_quantity,
      notes: input.notes.trim() || null,
    })
    .eq("id", id);

  if (error) return { success: false, error: error.message };

  revalidatePath("/admin/inventory");

  revalidateTag("catalog", "max");
  revalidatePath(`/admin/inventory/${id}`);
  return { success: true, id };
}

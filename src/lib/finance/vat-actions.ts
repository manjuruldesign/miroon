"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { success: true } | { success: false; error: string };

export interface PurchaseVatInput {
  batchId: string;
  invoiceNo: string;
  invoiceDate: string;
  supplierBin: string;
  taxableAmount: number;
  vatRate: number;
  vatAmount: number;
  otherTax: number;
  verified: boolean;
  notes: string;
}

const BIN_RE = /^[0-9-]{9,17}$/;

/** Records the VAT assessment for one purchase batch. Input VAT only becomes claimable with a verified invoice. */
export async function savePurchaseVat(i: PurchaseVatInput): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Your session expired. Sign in again." };
  const { data: ok } = await supabase.rpc("is_admin");
  if (!ok) return { success: false, error: "Only the owner can manage finance." };

  const nums = [i.taxableAmount, i.vatRate, i.vatAmount, i.otherTax];
  if (nums.some((x) => !Number.isFinite(x) || x < 0)) return { success: false, error: "Amounts and rates can't be negative." };
  if (i.vatRate > 100) return { success: false, error: "The VAT rate can't be above 100%." };
  if (i.vatAmount > i.taxableAmount && i.taxableAmount > 0) return { success: false, error: "VAT can't be more than the taxable amount." };
  const bin = i.supplierBin.trim();
  if (bin && !BIN_RE.test(bin)) return { success: false, error: "A BIN is 9 to 13 digits (dashes allowed)." };
  if (i.invoiceDate && !/^\d{4}-\d{2}-\d{2}$/.test(i.invoiceDate)) return { success: false, error: "Choose the invoice date." };
  if (i.verified && i.vatAmount > 0 && (!i.invoiceNo.trim() || !bin))
    return { success: false, error: "To mark the invoice verified, add the invoice number and the supplier's BIN." };

  const { data: batch } = await supabase.from("inventory_batches").select("id, supplier_id").eq("id", i.batchId).maybeSingle();
  if (!batch) return { success: false, error: "That purchase no longer exists." };

  const { error } = await supabase.from("fin_purchase_tax").upsert(
    {
      batch_id: i.batchId,
      invoice_no: i.invoiceNo.trim().slice(0, 60) || null,
      invoice_date: i.invoiceDate || null,
      supplier_bin: bin || null,
      taxable_amount: Math.round(i.taxableAmount * 100) / 100,
      vat_rate: i.vatRate,
      vat_amount: Math.round(i.vatAmount * 100) / 100,
      other_tax: Math.round(i.otherTax * 100) / 100,
      invoice_verified: i.verified,
      notes: i.notes.trim().slice(0, 1000) || null,
      updated_by: user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "batch_id" }
  );
  if (error) return { success: false, error: error.message };

  // Remember the supplier's BIN for their next purchase.
  if (bin && batch.supplier_id) {
    await supabase.from("suppliers").update({ bin }).eq("id", batch.supplier_id).is("bin", null);
  }
  revalidatePath("/admin/finance/tax");
  return { success: true };
}

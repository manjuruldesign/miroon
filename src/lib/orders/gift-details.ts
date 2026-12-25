import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type GiftDetail = {
  id: string;
  itemName: string;
  designName: string;
  optionLabel: string | null;
  /** Null = the shopper wrote their own words. */
  templateName: string | null;
  quantity: number;
  answers: { label: string; type: string; value: string }[];
  customText: string | null;
  instructions: string | null;
};

/** What to print for each custom gift in an order; empty for any other order. */
export async function getGiftDetails(orderId: string): Promise<GiftDetail[]> {
  try {
    // order_gift_details is not in the generated database types yet.
    const supabase = (await createClient()) as unknown as SupabaseClient;
    const { data } = await supabase
      .from("order_gift_details")
      .select("id, item_name, design_name, option_label, template_name, quantity, answers, custom_text, instructions")
      .eq("order_id", orderId)
      .order("line_no");
    return (data ?? []).map((r) => ({
      id: r.id,
      itemName: r.item_name,
      designName: r.design_name,
      optionLabel: r.option_label,
      templateName: r.template_name,
      quantity: r.quantity,
      answers: Array.isArray(r.answers) ? r.answers : [],
      customText: r.custom_text,
      instructions: r.instructions,
    }));
  } catch {
    return [];
  }
}

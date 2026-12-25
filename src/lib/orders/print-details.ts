import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type PrintDetails = {
  kind: "frame" | "nikahnama";
  designSlug: string;
  designName: string | null;
  names: string[];
  details: Record<string, string>;
  instructions: string | null;
};

/** What to print for a frame or nikahnama order, or null for any other order. */
export async function getPrintDetails(orderId: string): Promise<PrintDetails | null> {
  try {
    // order_print_details is not in the generated database types yet.
    const supabase = (await createClient()) as unknown as SupabaseClient;
    const { data, error } = await supabase
      .from("order_print_details")
      .select("kind, design_slug, names, details, instructions")
      .eq("order_id", orderId)
      .maybeSingle();
    if (error || !data) return null;
    const row = data as unknown as {
      kind: "frame" | "nikahnama";
      design_slug: string;
      names: string[] | null;
      details: Record<string, unknown> | null;
      instructions: string | null;
    };
    const { data: product } = await supabase.from("products").select("name").eq("slug", row.design_slug).maybeSingle();
    const details = Object.fromEntries(
      Object.entries(row.details ?? {}).filter((e): e is [string, string] => typeof e[1] === "string")
    );
    return {
      kind: row.kind,
      designSlug: row.design_slug,
      designName: (product as { name?: string } | null)?.name ?? null,
      names: row.names ?? [],
      details,
      instructions: row.instructions,
    };
  } catch {
    return null;
  }
}

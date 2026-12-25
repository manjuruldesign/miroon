"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type ReviewInput = {
  slug: string;
  rating: number;
  details: Record<string, number>;
  title: string;
  body: string;
  photos: string[];
  displayName: string;
  variant: string | null;
};

/** Saves a pending review (staff approve before it shows). */
export async function submitReview(input: ReviewInput): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return { ok: false, error: "Please log in to write a review" };
    const rpc = supabase.rpc.bind(supabase) as unknown as (
      fn: string,
      args: Record<string, unknown>
    ) => Promise<{ error: { message: string } | null }>;
    const { error } = await rpc("submit_product_review", {
      p_slug: input.slug,
      p_rating: Math.round(input.rating),
      p_details: input.details,
      p_title: input.title,
      p_body: input.body,
      p_photos: input.photos,
      p_display_name: input.displayName,
      p_variant_label: input.variant,
    });
    if (error) return { ok: false, error: error.message.includes("check constraint") ? "Please check the title and review length" : error.message };
    return { ok: true };
  } catch {
    return { ok: false, error: "We couldn’t send your review. Please try again." };
  }
}

/** Who is writing: display name ("Nusrat J."), and whether they've received this product. */
export async function getReviewerContext(slug: string): Promise<{
  signedIn: boolean;
  displayName: string;
  deliveredOn: string | null;
  alreadyReviewed: boolean;
}> {
  // product_reviews isn't in the generated types yet.
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { signedIn: false, displayName: "", deliveredOn: null, alreadyReviewed: false };
  const full = String(auth.user.user_metadata?.full_name ?? auth.user.email?.split("@")[0] ?? "MIROON member").trim();
  const [first, ...rest] = full.split(/\s+/);
  const displayName = rest.length ? `${first} ${rest[rest.length - 1][0].toUpperCase()}.` : first;

  const { data: product } = await supabase.from("products").select("id").eq("slug", slug).maybeSingle();
  if (!product) return { signedIn: true, displayName, deliveredOn: null, alreadyReviewed: false };

  const [{ data: own }, { data: delivered }] = await Promise.all([
    supabase.from("product_reviews").select("id").eq("product_id", product.id).eq("customer_id", auth.user.id).maybeSingle(),
    supabase
      .from("orders")
      .select("placed_at, order_items!inner(product_variants!inner(product_id))")
      .eq("customer_id", auth.user.id)
      .eq("status", "delivered")
      .eq("order_items.product_variants.product_id", product.id)
      .order("placed_at", { ascending: false })
      .limit(1),
  ]);
  const d = delivered?.[0]?.placed_at;
  return {
    signedIn: true,
    displayName,
    deliveredOn: d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : null,
    alreadyReviewed: !!own,
  };
}

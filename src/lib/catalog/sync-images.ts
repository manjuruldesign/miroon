import "server-only";
import type { createClient } from "@/lib/supabase/server";
import type { ProductImageInput } from "@/lib/catalog/types";

/**
 * Makes product_images match the form: removes photos taken out, inserts new
 * ones, and rewrites sort order (first photo = cover). Runs before any status
 * change so the publish trigger counts the final set.
 */
export async function syncImages(
  supabase: Awaited<ReturnType<typeof createClient>>,
  productId: string,
  images: ProductImageInput[]
): Promise<string | null> {
  const { data: current, error: readError } = await supabase
    .from("product_images")
    .select("id")
    .eq("product_id", productId);
  if (readError) return readError.message;

  const keep = new Set(images.filter((i) => i.id).map((i) => i.id!));
  const remove = (current ?? []).map((r) => r.id).filter((id) => !keep.has(id));
  if (remove.length) {
    const { error } = await supabase.from("product_images").delete().in("id", remove);
    if (error) return error.message;
  }

  for (const [index, img] of images.entries()) {
    const row = { url: img.url, alt_text: img.alt_text?.trim() || null, sort_order: index };
    const { error } = img.id
      ? await supabase.from("product_images").update(row).eq("id", img.id)
      : await supabase.from("product_images").insert({ ...row, product_id: productId });
    if (error) return error.message;
  }
  return null;
}

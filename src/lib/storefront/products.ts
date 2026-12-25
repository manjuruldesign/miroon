import type { SupabaseClient } from "@supabase/supabase-js";
import { CATEGORY_IMAGE } from "./shop-catalog";
import { productImages } from "./product-content";

export type StorefrontProduct = {
  id: string;
  name: string;
  slug: string;
  price: number | null;
  /** Struck-through price set in Admin (null when none). */
  compareAt: number | null;
  /** Cover photo; falls back to the category artwork until product photos are uploaded. */
  image: string | null;
};

type Row = {
  id: string;
  name: string;
  slug: string;
  compare_at_price: number | null;
  categories: { slug: string } | { slug: string }[] | null;
  product_variants: { selling_price: number; is_active: boolean }[] | null;
  product_images: { url: string; sort_order: number }[] | null;
};

/**
 * Fetches real catalog products by slug and returns them in the same order
 * as `slugs` (Supabase's `.in()` does not guarantee row order). Price is the
 * lowest active variant's selling_price.
 */
export async function getProductsBySlug(
  supabase: SupabaseClient,
  slugs: string[]
): Promise<StorefrontProduct[]> {
  const { data } = await supabase
    .from("products")
    .select("id, name, slug, compare_at_price, categories(slug), product_variants(selling_price, is_active), product_images(url, sort_order)")
    .in("slug", slugs)
    .eq("status", "active");

  const bySlug = new Map(
    ((data ?? []) as Row[]).map((row) => {
      const activePrices = (row.product_variants ?? []).filter((v) => v.is_active).map((v) => Number(v.selling_price));
      const price = activePrices.length > 0 ? Math.min(...activePrices) : null;
      const cat = Array.isArray(row.categories) ? row.categories[0]?.slug : row.categories?.slug;
      const photos = (row.product_images ?? []).slice().sort((a, b) => a.sort_order - b.sort_order).map((i) => i.url);
      const image = productImages(row.slug, photos)[0] ?? (cat ? CATEGORY_IMAGE[cat] ?? null : null);
      const compareAt = row.compare_at_price != null ? Number(row.compare_at_price) : null;
      const product: StorefrontProduct = { id: row.id, name: row.name, slug: row.slug, price, compareAt, image };
      return [row.slug, product] as const;
    })
  );

  return slugs.map((slug) => bySlug.get(slug)).filter((p): p is StorefrontProduct => Boolean(p));
}

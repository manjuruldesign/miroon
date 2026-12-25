import { productImages } from "@/lib/storefront/product-content";

type Img = { url: string; sort_order: number };
type P = { slug: string; product_images?: Img[] | null } | null | undefined;

/** First photo for a product row from a Supabase join (database photos, then the bundled storefront images). */
export function productPhoto(p: P): string | null {
  if (!p) return null;
  return productImages(p.slug, [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((i) => i.url))[0] ?? null;
}

/** Select fragment for the product join used by productPhoto. */
export const PHOTO_SELECT = "slug, product_images ( url, sort_order )";

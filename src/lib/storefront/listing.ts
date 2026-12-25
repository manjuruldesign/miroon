import type { SupabaseClient } from "@supabase/supabase-js";
import { COMPARE_AT } from "./compare-at";
import { productImages } from "./product-content";
import { isGiftCategory } from "@/lib/gifts/shared";

export type ListingProduct = {
  id: string;
  name: string;
  slug: string;
  categoryId: string | null;
  categoryName: string | null;
  price: number | null;
  compareAtPrice: number | null;
  /** Admin-uploaded cover photo, else the static fallback (may be null). */
  image: string | null;
  /** Any active, sellable variant exists for this product. */
  inStock: boolean;
};

export type ListingCategory = {
  id: string;
  name: string;
  slug: string;
  /** Active product count, across the whole catalog (not the current filter scope). */
  count: number;
};

/** All categories with real active-product counts, for the filter sidebar
 * and the navbar's "In categories" search chips. */
export async function getCategoriesWithCounts(
  supabase: SupabaseClient
): Promise<ListingCategory[]> {
  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase.from("categories").select("id, name, slug, sort_order").order("sort_order"),
    supabase.from("products").select("category_id").eq("status", "active"),
  ]);

  const counts = new Map<string, number>();
  for (const row of products ?? []) {
    if (!row.category_id) continue;
    counts.set(row.category_id, (counts.get(row.category_id) ?? 0) + 1);
  }

  // Made-to-order gift categories live in the gift builder and are linked from the gift box menu.
  return (categories ?? []).filter((c) => !isGiftCategory(c.slug)).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    count: counts.get(c.id) ?? 0,
  }));
}

const LIST_SELECT =
  "id, name, slug, category_id, compare_at_price, categories(name), product_variants(selling_price, is_active), product_images(url, sort_order)";

/** DB previous price wins; the hand-kept map covers products not yet edited in admin. */
function compareAt(slug: string, db: number | null | undefined) {
  return db != null ? Number(db) : COMPARE_AT[slug] ?? null;
}

function coverOf(images: { url: string; sort_order: number | null }[] | null | undefined) {
  if (!images?.length) return null;
  return [...images].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))[0].url;
}

function mapRow(row: {
  id: string;
  name: string;
  slug: string;
  category_id: string | null;
  categories: { name: string } | { name: string }[] | null;
  product_variants: { selling_price: number; is_active: boolean }[] | null;
  compare_at_price?: number | null;
  product_images?: { url: string; sort_order: number | null }[] | null;
}): ListingProduct {
  const variants = row.product_variants ?? [];
  const activePrices = variants.filter((v) => v.is_active).map((v) => Number(v.selling_price));
  const price = activePrices.length > 0 ? Math.min(...activePrices) : null;
  const category = row.categories;
  const categoryName = Array.isArray(category) ? category[0]?.name ?? null : category?.name ?? null;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    categoryId: row.category_id,
    categoryName,
    price,
    compareAtPrice: compareAt(row.slug, row.compare_at_price),
    image: coverOf(row.product_images) ?? productImages(row.slug, [])[0] ?? null,
    inStock: activePrices.length > 0,
  };
}

/** Active products within one category, for /category/[slug]. */
export async function getProductsByCategory(
  supabase: SupabaseClient,
  categoryId: string
): Promise<ListingProduct[]> {
  const { data } = await supabase
    .from("products")
    .select(LIST_SELECT)
    .eq("category_id", categoryId)
    .eq("status", "active");

  return (data ?? []).map(mapRow);
}

/** Active products matching a free-text query (name match), for /search. */
export async function searchProducts(
  supabase: SupabaseClient,
  query: string
): Promise<ListingProduct[]> {
  const safe = query.trim().slice(0, 80).replace(/[,()*%\\]/g, " ").trim();
  if (!safe) return [];

  const { data } = await supabase
    .from("products")
    .select(`${LIST_SELECT}, description`)
    .or(`name.ilike.%${safe}%,description.ilike.%${safe}%`)
    .eq("status", "active");

  // Name matches first, matching the search panel's ordering.
  const lower = safe.toLowerCase();
  return (data ?? [])
    .sort((a, b) => Number(!a.name.toLowerCase().includes(lower)) - Number(!b.name.toLowerCase().includes(lower)))
    .map(mapRow);
}

export type ProductVariantOption = {
  id: string;
  label: string;
  price: number;
  inStock: boolean;
};

export type ProductDetail = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  compareAtPrice: number | null;
  variants: ProductVariantOption[];
  /** Image URLs from product_images, in sort order (may be empty). */
  images: string[];
  /** Alt text per image, same order as `images`. */
  imageAlts: (string | null)[];
  /** Product page copy and SEO, entered in admin. Null/empty = use fallbacks. */
  subtitle: string | null;
  headline: string | null;
  details: string | null;
  specs: { label: string; value: string }[];
  howToUse: string[];
  returnsNote: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string[];
  ogImageUrl: string | null;
};

/** Single product with its variants, for /product/[slug]. */
export async function getProductBySlug(
  supabase: SupabaseClient,
  slug: string
): Promise<ProductDetail | null> {
  const { data } = await supabase
    .from("products")
    .select(
      `id, name, slug, description, category_id, compare_at_price,
       subtitle, headline, details, specs, how_to_use, returns_note,
       seo_title, seo_description, seo_keywords, og_image_url,
       categories(name, slug), product_variants(id, variant_label, selling_price, is_active),
       product_images(url, alt_text, sort_order)`
    )
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (!data) return null;

  const category = data.categories as { name: string; slug: string } | { name: string; slug: string }[] | null;
  const categoryObj = Array.isArray(category) ? category[0] ?? null : category;

  const variants = ((data.product_variants ?? []) as {
    id: string;
    variant_label: string | null;
    selling_price: number;
    is_active: boolean;
  }[])
    .map((v) => ({
      id: v.id,
      label: v.variant_label ?? "Default",
      price: Number(v.selling_price),
      inStock: v.is_active,
    }))
    .sort((a, b) => sizeRank(a.label) - sizeRank(b.label) || a.price - b.price);

  const sortedImages = ((data.product_images ?? []) as { url: string; alt_text: string | null; sort_order: number | null }[])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));

  return {
    id: data.id,
    name: data.name,
    slug: data.slug,
    description: data.description,
    categoryId: data.category_id,
    categoryName: categoryObj?.name ?? null,
    categorySlug: categoryObj?.slug ?? null,
    compareAtPrice: compareAt(data.slug, data.compare_at_price),
    variants,
    images: sortedImages.map((i) => i.url),
    imageAlts: sortedImages.map((i) => i.alt_text ?? null),
    subtitle: data.subtitle ?? null,
    headline: data.headline ?? null,
    details: data.details ?? null,
    specs: Array.isArray(data.specs)
      ? (data.specs as { label?: unknown; value?: unknown }[])
          .filter((sp) => typeof sp?.label === "string" && typeof sp?.value === "string")
          .map((sp) => ({ label: sp.label as string, value: sp.value as string }))
      : [],
    howToUse: (data.how_to_use as string[] | null) ?? [],
    returnsNote: data.returns_note ?? null,
    seoTitle: data.seo_title ?? null,
    seoDescription: data.seo_description ?? null,
    seoKeywords: (data.seo_keywords as string[] | null) ?? [],
    ogImageUrl: data.og_image_url ?? null,
  };
}

/** A handful of other active products in the same category, for the
 * "Pairs well with" rail. Excludes the product itself. */
export async function getRelatedProducts(
  supabase: SupabaseClient,
  categoryId: string | null,
  excludeProductId: string,
  limit = 4
): Promise<ListingProduct[]> {
  const select = LIST_SELECT;
  const same = categoryId
    ? (
        await supabase
          .from("products")
          .select(select)
          .eq("category_id", categoryId)
          .eq("status", "active")
          .neq("id", excludeProductId)
          .limit(limit)
      ).data ?? []
    : [];
  if (same.length >= limit) return same.map(mapRow);

  // Top up with other active products so the rail is never half-empty.
  const { data: others } = await supabase
    .from("products")
    .select(select)
    .eq("status", "active")
    .neq("id", excludeProductId)
    .order("created_at", { ascending: true })
    .limit(limit * 3);
  const seen = new Set(same.map((p) => p.id));
  const fill = (others ?? []).filter((p) => !seen.has(p.id) && !p.slug.endsWith("-bundle")).slice(0, limit - same.length);
  return [...same, ...fill].map(mapRow);
}

/** A slice of the active catalog (used for the account wishlist). */
export async function getActiveProducts(supabase: SupabaseClient, limit = 9): Promise<ListingProduct[]> {
  const { data } = await supabase
    .from("products")
    .select("id, name, slug, category_id, categories(name), product_variants(selling_price, is_active)")
    .eq("status", "active")
    .order("created_at", { ascending: true })
    .limit(limit);
  return (data ?? []).map(mapRow);
}

/** Clothing sizes in wearing order (S, M, L, XL, XXL…); other options keep price order. */
const SIZES = ["XS", "S", "M", "L", "XL", "XXL", "XXXL"];
function sizeRank(label: string) {
  const i = SIZES.indexOf(label.trim().toUpperCase());
  return i < 0 ? 0 : i;
}

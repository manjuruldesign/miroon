import "server-only";
import { createClient } from "@/lib/supabase/server";
import { productImages } from "@/lib/storefront/product-content";
import type { Tables } from "@/lib/supabase/database.types";

export type ProductStatus = "draft" | "active" | "archived";

export interface ProductListRow {
  id: string;
  name: string;
  slug: string;
  status: ProductStatus;
  categoryName: string | null;
  categoryId: string | null;
  /** First product photo (database first, then the storefront's bundled images). */
  imageUrl: string | null;
  variantCount: number;
  activeVariantCount: number;
  minPrice: number | null;
  maxPrice: number | null;
  stockOnHand: number;
}

export interface ProductListFilters {
  search?: string;
  status?: ProductStatus | "all";
  categoryId?: string | "all";
}

/**
 * Product list with category name, variant/price summary and stock on hand
 * (sum of remaining_quantity across every inventory batch for every variant)
 * — all computed from live rows, nothing hardcoded, per the brief's own rule.
 */
export async function listProducts(filters: ProductListFilters = {}): Promise<{
  rows: ProductListRow[];
  error: string | null;
}> {
  const supabase = await createClient();

  let query = supabase
    .from("products")
    .select(
      `id, name, slug, status, category_id,
       categories ( name ),
       product_images ( url, sort_order ),
       product_variants ( id, selling_price, is_active,
         inventory_batches ( remaining_quantity ) )`
    )
    .order("created_at", { ascending: false });

  if (filters.status && filters.status !== "all") {
    query = query.eq("status", filters.status);
  }
  if (filters.categoryId === "none") {
    query = query.is("category_id", null);
  } else if (filters.categoryId && filters.categoryId !== "all") {
    query = query.eq("category_id", filters.categoryId);
  }
  if (filters.search?.trim()) {
    query = query.ilike("name", `%${filters.search.trim()}%`);
  }

  const { data, error } = await query;
  if (error) return { rows: [], error: error.message };

  type Row = {
    id: string;
    name: string;
    slug: string;
    status: string;
    category_id: string | null;
    categories: { name: string } | { name: string }[] | null;
    product_images: { url: string; sort_order: number }[] | null;
    product_variants: {
      id: string;
      selling_price: number;
      is_active: boolean;
      inventory_batches: { remaining_quantity: number }[] | null;
    }[];
  };

  const rows: ProductListRow[] = ((data ?? []) as unknown as Row[]).map((p) => {
    const variants = p.product_variants ?? [];
    const prices = variants.map((v) => Number(v.selling_price));
    const stockOnHand = variants.reduce(
      (sum, v) => sum + (v.inventory_batches ?? []).reduce((s, b) => s + b.remaining_quantity, 0),
      0
    );
    const category = Array.isArray(p.categories) ? p.categories[0] : p.categories;

    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      status: p.status as ProductStatus,
      categoryName: category?.name ?? null,
      categoryId: p.category_id,
      imageUrl:
        productImages(
          p.slug,
          [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((i) => i.url)
        )[0] ?? null,
      variantCount: variants.length,
      activeVariantCount: variants.filter((v) => v.is_active).length,
      minPrice: prices.length ? Math.min(...prices) : null,
      maxPrice: prices.length ? Math.max(...prices) : null,
      stockOnHand,
    };
  });

  return { rows, error: null };
}

/** Product count per category id ("none" for uncategorised), across all statuses. */
export interface CategoryCard {
  id: string;
  slug: string;
  name: string;
  hidden: boolean;
  products: number;
  active: number;
  drafts: number;
  outOfStock: number;
  stock: number;
  minPrice: number | null;
  maxPrice: number | null;
  images: string[];
}

/** One card per category (storefront menu order) plus "Uncategorised" when needed. */
export async function getCategoryCards(): Promise<{ cards: CategoryCard[]; error: string | null }> {
  const [{ rows, error }, { rows: categories, error: catError }] = await Promise.all([listProducts(), listCategories()]);
  if (error || catError) return { cards: [], error: error ?? catError };
  const build = (id: string, slug: string, name: string, hidden: boolean): CategoryCard => {
    const items = rows.filter((r) => (id === "none" ? r.categoryId === null : r.categoryId === id));
    const prices = items.flatMap((r) => [r.minPrice, r.maxPrice]).filter((n): n is number => n !== null);
    return {
      id,
      slug,
      name,
      hidden,
      products: items.length,
      active: items.filter((r) => r.status === "active").length,
      drafts: items.filter((r) => r.status === "draft").length,
      outOfStock: items.filter((r) => r.status === "active" && r.stockOnHand <= 0).length,
      stock: items.reduce((t, r) => t + r.stockOnHand, 0),
      minPrice: prices.length ? Math.min(...prices) : null,
      maxPrice: prices.length ? Math.max(...prices) : null,
      images: items.map((r) => r.imageUrl).filter((u): u is string => Boolean(u)).slice(0, 3),
    };
  };
  const cards = categories.map((c) => build(c.id, c.slug, c.name, !c.show_in_menu));
  if (rows.some((r) => r.categoryId === null)) cards.push(build("none", "uncategorised", "Uncategorised", false));
  return { cards, error: null };
}

export async function countProductsByCategory(): Promise<Record<string, number>> {
  const supabase = await createClient();
  const { data } = await supabase.from("products").select("category_id");
  const counts: Record<string, number> = {};
  for (const row of data ?? []) {
    const key = row.category_id ?? "none";
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export async function listCategories(): Promise<{
  rows: Tables<"categories">[];
  error: string | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("categories").select("*").order("sort_order");
  return { rows: data ?? [], error: error?.message ?? null };
}

export interface ProductVariantInput {
  id?: string;
  sku_code: string;
  variant_label: string | null;
  selling_price: number;
  reorder_threshold: number;
  is_active: boolean;
}

export {
  REQUIRED_PRODUCT_PHOTOS,
  type ProductImageInput,
  type ProductSpec,
  type ProductPageContent,
  type ProductSeo,
} from "@/lib/catalog/types";
import type { ProductImageInput, ProductSpec, ProductPageContent, ProductSeo } from "@/lib/catalog/types";

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: ProductStatus;
  category_id: string | null;
  variants: ProductVariantInput[];
  images: ProductImageInput[];
  content: ProductPageContent;
  seo: ProductSeo;
}

export async function getProductDetail(id: string): Promise<{
  product: ProductDetail | null;
  error: string | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("products")
    .select(
      `id, name, slug, description, status, category_id,
       subtitle, headline, details, specs, how_to_use, returns_note, compare_at_price,
       seo_title, seo_description, seo_keywords, og_image_url,
       product_variants ( id, sku_code, variant_label, selling_price, reorder_threshold, is_active ),
       product_images ( id, url, alt_text, sort_order )`
    )
    .eq("id", id)
    .maybeSingle();

  if (error) return { product: null, error: error.message };
  if (!data) return { product: null, error: null };

  return {
    product: {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description,
      status: data.status as ProductStatus,
      category_id: data.category_id,
      variants: (data.product_variants ?? []).map((v) => ({
        id: v.id,
        sku_code: v.sku_code,
        variant_label: v.variant_label,
        selling_price: Number(v.selling_price),
        reorder_threshold: v.reorder_threshold,
        is_active: v.is_active,
      })),
      images: [...(data.product_images ?? [])]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((img) => ({ id: img.id, url: img.url, alt_text: img.alt_text })),
      content: {
        subtitle: data.subtitle ?? "",
        headline: data.headline ?? "",
        details: data.details ?? "",
        specs: Array.isArray(data.specs)
          ? (data.specs as unknown as ProductSpec[]).filter((s) => s && typeof s.label === "string")
          : [],
        how_to_use: data.how_to_use ?? [],
        returns_note: data.returns_note ?? "",
        compare_at_price: data.compare_at_price == null ? null : Number(data.compare_at_price),
      },
      seo: {
        seo_title: data.seo_title ?? "",
        seo_description: data.seo_description ?? "",
        seo_keywords: data.seo_keywords ?? [],
        og_image_url: data.og_image_url,
      },
    },
    error: null,
  };
}

/** Every review for one product, any status, newest first — for moderation. */
export async function listProductReviews(productId: string): Promise<{
  rows: import("@/lib/catalog/review-types").AdminReview[];
  error: string | null;
}> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_reviews")
    .select(
      "id, display_name, location, variant_label, rating, title, body, photos, verified, status, source, entered_by, created_at, moderated_at"
    )
    .eq("product_id", productId)
    .order("created_at", { ascending: false });
  if (error) return { rows: [], error: error.message };
  return {
    rows: (data ?? []).map((r) => ({
      id: r.id,
      display_name: r.display_name,
      location: r.location,
      variant_label: r.variant_label,
      rating: r.rating,
      title: r.title,
      body: r.body,
      photos: r.photos ?? [],
      verified: r.verified,
      status: r.status as import("@/lib/catalog/review-types").AdminReviewStatus,
      source: r.source as import("@/lib/catalog/review-types").ReviewSource,
      entered_by_staff: r.entered_by != null,
      created_at: r.created_at,
      moderated_at: r.moderated_at,
    })),
    error: null,
  };
}

/** Pending review count per product, for the product tabs badge. */
export async function countPendingReviews(productId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("product_reviews")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId)
    .eq("status", "pending");
  return count ?? 0;
}

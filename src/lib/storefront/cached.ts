import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { getCategoriesWithCounts } from "@/lib/storefront/listing";
import { getShopCatalog } from "@/lib/storefront/shop-catalog";

/** Tag busted by admin catalog / inventory changes. */
export const CATALOG_TAG = "catalog";
const FIVE_MIN = 300;

/** Public catalog reads, cached for 5 minutes (or until an admin edit). */
export const getCategoriesCached = unstable_cache(() => getCategoriesWithCounts(createPublicClient()), ["categories-v1"], {
  revalidate: FIVE_MIN,
  tags: [CATALOG_TAG],
});

export const getShopCatalogCached = unstable_cache(() => getShopCatalog(createPublicClient()), ["shop-catalog-v2"], {
  revalidate: FIVE_MIN,
  tags: [CATALOG_TAG],
});

export const REVIEWS_TAG = "reviews";

export const getProductCached = unstable_cache(
  async (slug: string) => (await import("@/lib/storefront/listing")).getProductBySlug(createPublicClient(), slug),
  ["product-by-slug-v2"],
  { revalidate: FIVE_MIN, tags: [CATALOG_TAG] }
);

export const getRelatedCached = unstable_cache(
  async (categoryId: string | null, productId: string) =>
    (await import("@/lib/storefront/listing")).getRelatedProducts(createPublicClient(), categoryId, productId),
  ["related-products-v2"],
  { revalidate: FIVE_MIN, tags: [CATALOG_TAG] }
);

export const getProductsBySlugCached = unstable_cache(
  async (slugs: string[]) => (await import("@/lib/storefront/products")).getProductsBySlug(createPublicClient(), slugs),
  ["products-by-slug-v1"],
  { revalidate: FIVE_MIN, tags: [CATALOG_TAG] }
);

/** Approved reviews only — safe to share between visitors. */
export const getReviewsCached = unstable_cache(
  async (productId: string) => (await import("@/lib/storefront/reviews")).getProductReviews(createPublicClient(), productId),
  ["product-reviews-v2"],
  { revalidate: FIVE_MIN, tags: [REVIEWS_TAG] }
);

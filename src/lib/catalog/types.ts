/** Catalog types and constants safe to import from client components. */

export interface ProductImageInput {
  id?: string;
  url: string;
  alt_text: string | null;
}

export interface ProductSpec {
  label: string;
  value: string;
}

/** Everything the storefront product page renders, editable from admin. */
export interface ProductPageContent {
  subtitle: string;
  headline: string;
  details: string;
  specs: ProductSpec[];
  how_to_use: string[];
  returns_note: string;
  compare_at_price: number | null;
}

export interface ProductSeo {
  seo_title: string;
  seo_description: string;
  seo_keywords: string[];
  og_image_url: string | null;
}

/** Photos required before a product can be published (mirrors the DB trigger). */
export const REQUIRED_PRODUCT_PHOTOS = 4;


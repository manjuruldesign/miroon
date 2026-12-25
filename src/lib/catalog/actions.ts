"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath, revalidateTag } from "next/cache";
import type { ProductStatus, ProductVariantInput } from "@/lib/catalog/queries";
import {
  REQUIRED_PRODUCT_PHOTOS,
  type ProductImageInput,
  type ProductPageContent,
  type ProductSeo,
} from "@/lib/catalog/types";
import type { Json } from "@/lib/supabase/database.types";
import { syncImages } from "@/lib/catalog/sync-images";

export interface ProductFormInput {
  name: string;
  slug: string;
  description: string;
  category_id: string | null;
  status: ProductStatus;
  variants: ProductVariantInput[];
  images: ProductImageInput[];
  content: ProductPageContent;
  seo: ProductSeo;
}

const SEO_TITLE_MAX = 70;
const SEO_DESCRIPTION_MAX = 170;

/** Content + SEO columns, trimmed and nulled for storage. */
function contentColumns(input: ProductFormInput) {
  const c = input.content;
  const seo = input.seo;
  const clean = (v: string) => v.trim() || null;
  return {
    subtitle: clean(c.subtitle),
    headline: clean(c.headline),
    details: clean(c.details),
    specs: c.specs
      .map((s) => ({ label: s.label.trim(), value: s.value.trim() }))
      .filter((s) => s.label && s.value) as unknown as Json,
    how_to_use: c.how_to_use.map((s) => s.trim()).filter(Boolean),
    returns_note: clean(c.returns_note),
    compare_at_price: c.compare_at_price,
    seo_title: clean(seo.seo_title),
    seo_description: clean(seo.seo_description),
    seo_keywords: Array.from(
      new Set(seo.seo_keywords.map((k) => k.trim().toLowerCase()).filter(Boolean))
    ),
    og_image_url: seo.og_image_url || null,
  };
}

export type ActionResult =
  | { success: true; id: string }
  | { success: false; error: string; fieldErrors?: Record<string, string> };

function validate(
  input: ProductFormInput,
  opts: { alreadyLive?: boolean } = {}
): Record<string, string> | null {
  const errors: Record<string, string> = {};
  if (!input.name.trim()) errors.name = "Product name is required.";
  if (!input.slug.trim()) errors.slug = "Slug is required.";
  if (input.variants.length === 0) {
    errors.variants = "Add at least one variant, every product needs at least one sellable SKU.";
  }
  input.variants.forEach((v, i) => {
    if (!v.sku_code.trim()) errors[`variant-${i}-sku`] = "SKU is required.";
    if (!Number.isFinite(v.selling_price) || v.selling_price <= 0) {
      errors[`variant-${i}-price`] = "Selling price must be greater than 0.";
    }
    if (!Number.isInteger(v.reorder_threshold) || v.reorder_threshold < 0) {
      errors[`variant-${i}-reorder`] = "Reorder threshold must be 0 or more.";
    }
  });
  const skus = input.variants.map((v) => v.sku_code.trim().toUpperCase());
  const dupeSku = skus.find((s, i) => s && skus.indexOf(s) !== i);
  if (dupeSku) errors.variants = `SKU "${dupeSku}" is used more than once in this product.`;

  // Products already live before the photo rule existed can still be edited;
  // the rule applies whenever a product goes live (matches the DB trigger).
  if (input.status === "active" && !opts.alreadyLive && input.images.length < REQUIRED_PRODUCT_PHOTOS) {
    errors.images = `Add ${REQUIRED_PRODUCT_PHOTOS - input.images.length} more photo${
      REQUIRED_PRODUCT_PHOTOS - input.images.length === 1 ? "" : "s"
    } to publish, every live product needs at least ${REQUIRED_PRODUCT_PHOTOS}. You can still save it as a draft.`;
  }
  const cap = input.content.compare_at_price;
  if (cap != null) {
    const minPrice = Math.min(...input.variants.map((v) => v.selling_price));
    if (!Number.isFinite(cap) || cap <= 0) errors.compare_at_price = "Previous price must be greater than 0.";
    else if (Number.isFinite(minPrice) && cap <= minPrice)
      errors.compare_at_price = "Previous price must be higher than the selling price, or leave it empty.";
  }
  if (input.seo.seo_title.trim().length > SEO_TITLE_MAX)
    errors.seo_title = `Keep the meta title to ${SEO_TITLE_MAX} characters or fewer.`;
  if (input.seo.seo_description.trim().length > SEO_DESCRIPTION_MAX)
    errors.seo_description = `Keep the meta description to ${SEO_DESCRIPTION_MAX} characters or fewer.`;

  return Object.keys(errors).length ? errors : null;
}

/** Postgres unique_violation → which column/constraint it hit, read off the error detail/constraint name. */
function isUniqueViolation(error: { code?: string; message?: string }, constraintHint: string) {
  return error.code === "23505" && (error.message ?? "").includes(constraintHint);
}

export async function createProduct(input: ProductFormInput): Promise<ActionResult> {
  const fieldErrors = validate(input);
  if (fieldErrors) return { success: false, error: "Please fix the highlighted fields.", fieldErrors };

  const supabase = await createClient();

  const { data: product, error: productError } = await supabase
    .from("products")
    .insert({
      name: input.name.trim(),
      slug: input.slug.trim(),
      description: input.description.trim() || null,
      category_id: input.category_id,
      // Always created as a draft; the requested status is applied once the
      // photos exist, so the publish trigger sees them.
      status: "draft",
      ...contentColumns(input),
    })
    .select("id")
    .single();

  if (productError) {
    if (isUniqueViolation(productError, "products_slug_key")) {
      return {
        success: false,
        error: "That slug is already in use.",
        fieldErrors: { slug: "This slug is already taken, try another." },
      };
    }
    return { success: false, error: productError.message };
  }

  const { error: variantsError } = await supabase.from("product_variants").insert(
    input.variants.map((v) => ({
      product_id: product.id,
      sku_code: v.sku_code.trim(),
      variant_label: v.variant_label?.trim() || null,
      selling_price: v.selling_price,
      reorder_threshold: v.reorder_threshold,
      is_active: v.is_active,
    }))
  );

  if (variantsError) {
    // Roll back the product row so a failed variant insert doesn't leave an
    // orphaned, variant-less product behind.
    await supabase.from("products").delete().eq("id", product.id);
    if (isUniqueViolation(variantsError, "product_variants_sku_code_key")) {
      return {
        success: false,
        error: "One of those SKUs is already used by another product.",
        fieldErrors: { variants: "A SKU here is already in use elsewhere, SKUs must be unique." },
      };
    }
    return { success: false, error: variantsError.message };
  }

  const imageError = await syncImages(supabase, product.id, input.images);
  if (imageError) {
    revalidatePath("/admin/products");
    return { success: false, error: `Product saved as a draft, but photos failed: ${imageError}` };
  }

  if (input.status !== "draft") {
    const { error } = await supabase.from("products").update({ status: input.status }).eq("id", product.id);
    if (error) {
      revalidatePath("/admin/products");
      return { success: false, error: `Product saved as a draft. ${error.message}` };
    }
  }

  revalidatePath("/admin/products");

  revalidateTag("catalog", "max");
  return { success: true, id: product.id };
}

export async function updateProduct(id: string, input: ProductFormInput): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: current } = await supabase.from("products").select("status").eq("id", id).maybeSingle();

  const fieldErrors = validate(input, { alreadyLive: current?.status === "active" });
  if (fieldErrors) return { success: false, error: "Please fix the highlighted fields.", fieldErrors };

  const { error: productError } = await supabase
    .from("products")
    .update({
      name: input.name.trim(),
      slug: input.slug.trim(),
      description: input.description.trim() || null,
      category_id: input.category_id,
      ...contentColumns(input),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (productError) {
    if (isUniqueViolation(productError, "products_slug_key")) {
      return {
        success: false,
        error: "That slug is already in use.",
        fieldErrors: { slug: "This slug is already taken, try another." },
      };
    }
    return { success: false, error: productError.message };
  }

  // Existing variants (id set) are updated in place; new rows (no id) are
  // inserted. Nothing is deleted here — a saved variant can only be
  // deactivated (is_active: false), never hard-removed, since order_items
  // and inventory_batches may already reference it (see README/PRD on why
  // this is Archive, not Delete).
  const existing = input.variants.filter((v) => v.id);
  const incoming = input.variants.filter((v) => !v.id);

  for (const v of existing) {
    const { error } = await supabase
      .from("product_variants")
      .update({
        sku_code: v.sku_code.trim(),
        variant_label: v.variant_label?.trim() || null,
        selling_price: v.selling_price,
        reorder_threshold: v.reorder_threshold,
        is_active: v.is_active,
      })
      .eq("id", v.id!);
    if (error) {
      if (isUniqueViolation(error, "product_variants_sku_code_key")) {
        return {
          success: false,
          error: "One of those SKUs is already used by another product.",
          fieldErrors: { variants: "A SKU here is already in use elsewhere, SKUs must be unique." },
        };
      }
      return { success: false, error: error.message };
    }
  }

  if (incoming.length > 0) {
    const { error } = await supabase.from("product_variants").insert(
      incoming.map((v) => ({
        product_id: id,
        sku_code: v.sku_code.trim(),
        variant_label: v.variant_label?.trim() || null,
        selling_price: v.selling_price,
        reorder_threshold: v.reorder_threshold,
        is_active: v.is_active,
      }))
    );
    if (error) {
      if (isUniqueViolation(error, "product_variants_sku_code_key")) {
        return {
          success: false,
          error: "One of those SKUs is already used by another product.",
          fieldErrors: { variants: "A SKU here is already in use elsewhere, SKUs must be unique." },
        };
      }
      return { success: false, error: error.message };
    }
  }

  const imageError = await syncImages(supabase, id, input.images);
  if (imageError) return { success: false, error: imageError };

  const { error: statusError } = await supabase
    .from("products")
    .update({ status: input.status })
    .eq("id", id);
  if (statusError) return { success: false, error: statusError.message };

  revalidatePath("/admin/products");

  revalidateTag("catalog", "max");
  revalidatePath(`/admin/products/${id}`);
  return { success: true, id };
}

export async function setProductStatus(id: string, status: ProductStatus): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("products")
    .update({ status, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { success: false, error: error.message };
  revalidatePath("/admin/products");
  revalidateTag("catalog", "max");
  return { success: true, id };
}

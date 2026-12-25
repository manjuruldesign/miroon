import { productPhoto } from "@/lib/catalog/photo";
import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";

export interface BatchListFilters {
  variantId?: string | "all";
  supplierId?: string | "all";
  lowStockOnly?: boolean;
}

export interface BatchRow {
  id: string;
  variantId: string;
  skuCode: string;
  variantLabel: string | null;
  productName: string;
  supplierName: string | null;
  purchaseDate: string;
  purchaseQuantity: number;
  remainingQuantity: number;
  damagedQuantity: number;
  landedUnitCost: number;
  stockValue: number;
  reorderThreshold: number;
  lowStock: boolean;
  imageUrl: string | null;
}

type BatchQueryRow = {
  id: string;
  purchase_date: string;
  purchase_quantity: number;
  remaining_quantity: number;
  damaged_quantity: number;
  landed_unit_cost: number | null;
  variant_id: string;
  product_variants: {
    sku_code: string;
    variant_label: string | null;
    reorder_threshold: number;
    products: { name: string; slug: string; product_images: { url: string; sort_order: number }[] | null } | { name: string; slug: string; product_images: { url: string; sort_order: number }[] | null }[] | null;
  } | null;
  suppliers: { name: string } | { name: string }[] | null;
};

function one<T>(value: T | T[] | null): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

/**
 * Inventory batches with their variant/product/supplier labels and a
 * computed stock value (remaining_quantity × landed_unit_cost), newest
 * purchase first. `lowStockOnly` is evaluated in JS against each variant's
 * own reorder_threshold since it depends on the joined row, not a plain
 * column filter.
 */
export async function listBatches(filters: BatchListFilters = {}): Promise<{
  rows: BatchRow[];
  error: string | null;
}> {
  const supabase = await createClient();

  let query = supabase
    .from("inventory_batches")
    .select(
      `id, purchase_date, purchase_quantity, remaining_quantity, damaged_quantity, landed_unit_cost, variant_id,
       product_variants ( sku_code, variant_label, reorder_threshold, products ( name, slug, product_images ( url, sort_order ) ) ),
       suppliers ( name )`
    )
    .order("purchase_date", { ascending: false });

  if (filters.variantId && filters.variantId !== "all") {
    query = query.eq("variant_id", filters.variantId);
  }
  if (filters.supplierId && filters.supplierId !== "all") {
    query = query.eq("supplier_id", filters.supplierId);
  }

  const { data, error } = await query;
  if (error) return { rows: [], error: error.message };

  let rows: BatchRow[] = ((data ?? []) as unknown as BatchQueryRow[]).map((b) => {
    const variant = b.product_variants;
    const product = one(variant?.products ?? null);
    const supplier = one(b.suppliers);
    const landedUnitCost = Number(b.landed_unit_cost ?? 0);
    const reorderThreshold = variant?.reorder_threshold ?? 0;

    return {
      id: b.id,
      variantId: b.variant_id,
      skuCode: variant?.sku_code ?? "-",
      variantLabel: variant?.variant_label ?? null,
      productName: product?.name ?? "-",
      supplierName: supplier?.name ?? null,
      purchaseDate: b.purchase_date,
      purchaseQuantity: b.purchase_quantity,
      remainingQuantity: b.remaining_quantity,
      damagedQuantity: b.damaged_quantity,
      landedUnitCost,
      stockValue: b.remaining_quantity * landedUnitCost,
      reorderThreshold,
      lowStock: b.remaining_quantity <= reorderThreshold,
      imageUrl: productPhoto(product),
    };
  });

  if (filters.lowStockOnly) {
    rows = rows.filter((r) => r.lowStock);
  }

  return { rows, error: null };
}

export interface VariantOption {
  id: string;
  label: string;
}

/** Active variants for the "receive stock" and filter dropdowns, labelled "Product — Variant (SKU)". */
export async function listVariantOptions(): Promise<{ rows: VariantOption[]; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("product_variants")
    .select("id, sku_code, variant_label, is_active, products ( name )")
    .order("sku_code");

  if (error) return { rows: [], error: error.message };

  const rows: VariantOption[] = (data ?? []).map((v) => {
    const product = one(v.products as { name: string } | { name: string }[] | null);
    const parts = [product?.name ?? "-", v.variant_label, `(${v.sku_code})`].filter(Boolean);
    return { id: v.id, label: parts.join(", ").replace(", (", " (") };
  });

  return { rows, error: null };
}

export async function listSuppliers(): Promise<{ rows: Tables<"suppliers">[]; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("suppliers").select("*").order("name");
  return { rows: data ?? [], error: error?.message ?? null };
}

export interface BatchDetail {
  id: string;
  variantId: string;
  variantLabel: string;
  supplierId: string | null;
  supplierName: string | null;
  purchaseDate: string;
  purchaseQuantity: number;
  remainingQuantity: number;
  damagedQuantity: number;
  supplierUnitCost: number;
  freightAllocated: number;
  dutiesAllocated: number;
  otherCostAllocated: number;
  landedUnitCost: number;
  notes: string | null;
}

export async function getBatchDetail(id: string): Promise<{ batch: BatchDetail | null; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("inventory_batches")
    .select(
      `id, variant_id, supplier_id, purchase_date, purchase_quantity, remaining_quantity, damaged_quantity,
       supplier_unit_cost, freight_allocated, duties_allocated, other_cost_allocated, landed_unit_cost, notes,
       product_variants ( sku_code, variant_label, products ( name ) ),
       suppliers ( name )`
    )
    .eq("id", id)
    .maybeSingle();

  if (error) return { batch: null, error: error.message };
  if (!data) return { batch: null, error: null };

  const variant = data.product_variants as
    | { sku_code: string; variant_label: string | null; products: { name: string } | { name: string }[] | null }
    | null;
  const product = one(variant?.products ?? null);
  const supplier = one(data.suppliers as { name: string } | { name: string }[] | null);

  return {
    batch: {
      id: data.id,
      variantId: data.variant_id,
      variantLabel: [product?.name ?? "-", variant?.variant_label, `(${variant?.sku_code ?? "-"})`]
        .filter(Boolean)
        .join(", ")
        .replace(", (", " ("),
      supplierId: data.supplier_id,
      supplierName: supplier?.name ?? null,
      purchaseDate: data.purchase_date,
      purchaseQuantity: data.purchase_quantity,
      remainingQuantity: data.remaining_quantity,
      damagedQuantity: data.damaged_quantity,
      supplierUnitCost: Number(data.supplier_unit_cost),
      freightAllocated: Number(data.freight_allocated),
      dutiesAllocated: Number(data.duties_allocated),
      otherCostAllocated: Number(data.other_cost_allocated),
      landedUnitCost: Number(data.landed_unit_cost ?? 0),
      notes: data.notes,
    },
    error: null,
  };
}

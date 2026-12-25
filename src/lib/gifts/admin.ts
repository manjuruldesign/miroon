import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { toFields, type GiftField } from "@/lib/gifts/shared";

export type AdminGiftDesign = {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  status: "draft" | "active" | "archived";
  compareAt: number | null;
  options: { id: string; label: string; price: number; active: boolean }[];
  images: { id: string; url: string; alt_text: string | null }[];
};

export type AdminGiftTemplate = {
  id: string;
  name: string;
  body: string;
  fields: GiftField[];
  designId: string | null;
  active: boolean;
};

export type AdminGiftItem = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  unit: string;
  allowCustomText: boolean;
  active: boolean;
  designs: AdminGiftDesign[];
  templates: AdminGiftTemplate[];
};

type Row = {
  id: string;
  unit_label: string;
  allow_custom_text: boolean;
  is_active: boolean;
  categories: {
    slug: string;
    name: string;
    description: string | null;
    products: {
      id: string;
      slug: string;
      name: string;
      subtitle: string | null;
      status: AdminGiftDesign["status"];
      created_at: string;
      compare_at_price: number | null;
      product_variants: { id: string; variant_label: string | null; selling_price: number; is_active: boolean }[];
      product_images: { id: string; url: string; alt_text: string | null; sort_order: number | null }[];
    }[];
  };
  gift_templates: { id: string; name: string; body: string; fields: unknown; product_id: string | null; is_active: boolean; sort_order: number }[];
};

/** Every gift item with its designs and templates, live or not. */
export async function listGiftItems(): Promise<{ items: AdminGiftItem[]; error: string | null }> {
  // The gift tables are not in the generated database types yet.
  const supabase = (await createClient()) as unknown as SupabaseClient;
  const { data, error } = await supabase
    .from("gift_items")
    .select(
      `id, unit_label, allow_custom_text, is_active,
       categories!inner(slug, name, description,
         products(id, slug, name, subtitle, status, created_at, compare_at_price,
           product_variants(id, variant_label, selling_price, is_active), product_images(id, url, alt_text, sort_order))),
       gift_templates(id, name, body, fields, product_id, is_active, sort_order)`
    )
    .order("sort_order");
  if (error) return { items: [], error: error.message };
  const items = (data as unknown as Row[]).map((r) => ({
    id: r.id,
    slug: r.categories.slug,
    name: r.categories.name,
    description: r.categories.description,
    unit: r.unit_label,
    allowCustomText: r.allow_custom_text,
    active: r.is_active,
    designs: [...r.categories.products]
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        subtitle: p.subtitle,
        status: p.status,
        compareAt: p.compare_at_price != null ? Number(p.compare_at_price) : null,
        options: p.product_variants
          .map((v) => ({ id: v.id, label: v.variant_label && v.variant_label !== "Default" ? v.variant_label : "", price: Number(v.selling_price), active: v.is_active }))
          .sort((a, b) => a.price - b.price),
        images: [...p.product_images]
          .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
          .map(({ id, url, alt_text }) => ({ id, url, alt_text })),
      })),
    templates: [...r.gift_templates]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((t) => ({ id: t.id, name: t.name, body: t.body, fields: toFields(t.fields), designId: t.product_id, active: t.is_active })),
  }));
  return { items, error: null };
}

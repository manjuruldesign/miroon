import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { CATALOG_TAG } from "@/lib/storefront/cached";
import { DEMO_GIFTS } from "@/lib/gifts/demo";
import { toFields, type GiftItem } from "@/lib/gifts/shared";

type Row = {
  id: string;
  unit_label: string;
  allow_custom_text: boolean;
  categories: {
    slug: string;
    name: string;
    description: string | null;
    products: {
      id: string;
      slug: string;
      name: string;
      subtitle: string | null;
      status: string;
      created_at: string;
      compare_at_price: number | null;
      product_variants: { variant_label: string | null; selling_price: number; is_active: boolean }[];
      product_images: { url: string; sort_order: number | null }[];
    }[];
  };
  gift_templates: { id: string; name: string; body: string; fields: unknown; product_id: string | null; is_active: boolean; sort_order: number }[];
};

/**
 * Everything the gift builder needs: live items with their live designs and templates.
 * Items a shopper couldn't finish (no design, or no template and own words off) are left out.
 */
async function loadGiftItems(): Promise<GiftItem[]> {
  const { data, error } = await createPublicClient()
    .from("gift_items")
    .select(
      `id, unit_label, allow_custom_text,
       categories!inner(slug, name, description,
         products(id, slug, name, subtitle, status, created_at, compare_at_price,
           product_variants(variant_label, selling_price, is_active), product_images(url, sort_order))),
       gift_templates(id, name, body, fields, product_id, is_active, sort_order)`
    )
    .eq("is_active", true)
    .order("sort_order");
  // Thrown so an outage isn't cached as "no gifts".
  if (error) throw new Error(error.message);

  return ((data ?? []) as unknown as Row[])
    .map((r): GiftItem => {
      const templates = r.gift_templates
        .filter((t) => t.is_active)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((t) => ({ id: t.id, name: t.name, body: t.body, fields: toFields(t.fields), designId: t.product_id }));
      const designs = r.categories.products
        .filter((p) => p.status === "active")
        .sort((a, b) => a.created_at.localeCompare(b.created_at))
        .map((p) => ({
          id: p.id,
          slug: p.slug,
          name: p.name,
          subtitle: p.subtitle,
          image: [...p.product_images].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))[0]?.url ?? null,
          compareAt: p.compare_at_price != null ? Number(p.compare_at_price) : null,
          options: p.product_variants
            .filter((v) => v.is_active)
            .map((v) => ({ label: v.variant_label && v.variant_label !== "Default" ? v.variant_label : "", price: Number(v.selling_price) }))
            .sort((a, b) => a.price - b.price),
        }))
        .filter((d) => d.options.length > 0 && (r.allow_custom_text || templates.some((t) => !t.designId || t.designId === d.id)));
      return {
        id: r.id,
        slug: r.categories.slug,
        name: r.categories.name,
        description: r.categories.description,
        unit: r.unit_label,
        allowCustomText: r.allow_custom_text,
        designs,
        templates,
      };
    })
    .filter((i) => i.designs.length > 0);
}

const cached = unstable_cache(loadGiftItems, ["gift-items-v1"], { revalidate: 300, tags: [CATALOG_TAG] });

export async function getGiftItems(): Promise<GiftItem[]> {
  const items = await cached().catch(() => []);
  // Preview deployments show samples until the store has designs of its own. The live site never does.
  return items.length === 0 && process.env.VERCEL_ENV === "preview" ? DEMO_GIFTS : items;
}

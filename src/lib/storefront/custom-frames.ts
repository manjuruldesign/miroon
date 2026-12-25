import type { SupabaseClient } from "@supabase/supabase-js";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { CATALOG_TAG } from "@/lib/storefront/cached";

import { PRINT_KINDS, type PrintKind } from "@/lib/storefront/custom-frames-shared";

export * from "@/lib/storefront/custom-frames-shared";

export type FrameDesign = {
  id: string;
  name: string;
  slug: string;
  subtitle: string | null;
  description: string | null;
  price: number | null;
  compareAt: number | null;
  images: string[];
  specs: { label: string; value: string }[];
};

type Row = {
  id: string;
  name: string;
  slug: string;
  subtitle: string | null;
  description: string | null;
  compare_at_price: number | null;
  specs: unknown;
  created_at: string;
  categories: { slug: string } | { slug: string }[] | null;
  product_variants: { selling_price: number; is_active: boolean }[] | null;
  product_images: { url: string; sort_order: number | null }[] | null;
};

function toDesign(r: Row): FrameDesign {
  const prices = (r.product_variants ?? []).filter((v) => v.is_active).map((v) => Number(v.selling_price));
  const images = (r.product_images ?? [])
    .slice()
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((i) => i.url);
  return {
    id: r.id,
    name: r.name,
    slug: r.slug,
    subtitle: r.subtitle,
    description: r.description,
    price: prices.length ? Math.min(...prices) : null,
    compareAt: r.compare_at_price != null ? Number(r.compare_at_price) : null,
    images,
    specs: Array.isArray(r.specs)
      ? (r.specs as { label?: unknown; value?: unknown }[])
          .filter((s) => typeof s?.label === "string" && typeof s?.value === "string")
          .map((s) => ({ label: s.label as string, value: s.value as string }))
      : [],
  };
}

const SELECT =
  "id, name, slug, subtitle, description, compare_at_price, specs, created_at, categories!inner(slug), product_variants(selling_price, is_active), product_images(url, sort_order)";

/** Active designs of one kind, oldest first (so the owner controls the order by adding). */
export async function getPrintDesigns(supabase: SupabaseClient, kind: PrintKind): Promise<FrameDesign[]> {
  const { data } = await supabase
    .from("products")
    .select(SELECT)
    .eq("status", "active")
    .eq("categories.slug", PRINT_KINDS[kind].category)
    .order("created_at", { ascending: true });
  return ((data ?? []) as Row[]).map(toDesign);
}

export const getPrintDesignsCached = unstable_cache(
  (kind: PrintKind) => getPrintDesigns(createPublicClient(), kind),
  ["print-designs-v1"],
  { revalidate: 300, tags: [CATALOG_TAG] }
);

import "server-only";
import { createClient } from "@/lib/supabase/server";
import { listMedia } from "@/lib/content/admin";

/** Products, categories and images for the Content pickers. */
export async function getPickerOptions() {
  const supabase = await createClient();
  const [prods, cats, media] = await Promise.all([
    supabase.from("products").select("name, slug, status, categories(name), product_images(url, sort_order)").order("name"),
    supabase.from("categories").select("name, slug").order("sort_order"),
    listMedia(),
  ]);
  const products = (prods.data ?? []).map((p) => {
    const imgs = [...((p.product_images ?? []) as { url: string; sort_order: number }[])].sort((a, b) => a.sort_order - b.sort_order);
    const c = p.categories as unknown as { name: string } | { name: string }[] | null;
    return {
      value: p.slug,
      label: p.name,
      meta: (Array.isArray(c) ? c[0]?.name : c?.name) ?? "Uncategorised",
      image: imgs[0]?.url ?? null,
      inactive: p.status !== "active",
    };
  });
  const categories = (cats.data ?? []).map((c) => ({ value: c.slug, label: c.name, meta: `/category/${c.slug}` }));
  return { products, categories, media: media.files.map((f) => ({ url: f.url, name: f.name })) };
}

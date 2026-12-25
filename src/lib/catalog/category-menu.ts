import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface CategoryMenuRow {
  id: string;
  name: string;
  slug: string;
  menuLabel: string;
  showInMenu: boolean;
  showDropdown: boolean;
  sortOrder: number;
  liveProducts: number;
  totalProducts: number;
}

/** Every category with its menu settings and how many products it has. */
export async function listCategoryMenu(): Promise<{ rows: CategoryMenuRow[]; error: string | null }> {
  const supabase = await createClient();
  const [{ data: cats, error }, { data: products }] = await Promise.all([
    supabase.from("categories").select("id, name, slug, menu_label, show_in_menu, show_dropdown, sort_order").order("sort_order"),
    supabase.from("products").select("category_id, status"),
  ]);
  const live = new Map<string, number>();
  const total = new Map<string, number>();
  for (const p of products ?? []) {
    if (!p.category_id) continue;
    total.set(p.category_id, (total.get(p.category_id) ?? 0) + 1);
    if (p.status === "active") live.set(p.category_id, (live.get(p.category_id) ?? 0) + 1);
  }
  return {
    rows: (cats ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      menuLabel: c.menu_label ?? "",
      showInMenu: c.show_in_menu,
      showDropdown: c.show_dropdown,
      sortOrder: c.sort_order,
      liveProducts: live.get(c.id) ?? 0,
      totalProducts: total.get(c.id) ?? 0,
    })),
    error: error?.message ?? null,
  };
}

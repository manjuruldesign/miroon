import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { DEFAULT_MENU, DEFAULT_STORE_CONFIG, withDefaults, type MenuCategory, type StoreConfig } from "@/lib/settings/types";

export const SETTINGS_TAG = "settings";

/** Storefront settings (menu categories, contact, delivery, payments, points), cached until an admin saves. */
export const getStoreConfigCached = unstable_cache(
  async (): Promise<StoreConfig> => {
    try {
      const client = createPublicClient();
      const [{ data }, { data: cats, error: catError }, { data: gifts }] = await Promise.all([
        client.from("app_settings").select("key, value").in("key", ["business", "delivery", "payments", "loyalty"]),
        client.from("categories").select("slug, name, menu_label, show_dropdown").eq("show_in_menu", true).order("sort_order"),
        client.from("products").select("id, categories!inner(gift_items!inner(id))").eq("status", "active").limit(1),
      ]);
      const by = new Map((data ?? []).map((r: { key: string; value: unknown }) => [r.key, r.value]));
      const menu: MenuCategory[] = catError
        ? DEFAULT_MENU
        : (cats ?? []).map((c) => ({ slug: c.slug, label: c.menu_label?.trim() || c.name, dropdown: c.show_dropdown }));
      return {
        menu,
        business: withDefaults("business", by.get("business")),
        delivery: withDefaults("delivery", by.get("delivery")),
        payments: withDefaults("payments", by.get("payments")),
        loyalty: withDefaults("loyalty", by.get("loyalty")),
        giftBuilder: (gifts ?? []).length > 0,
      };
    } catch {
      return DEFAULT_STORE_CONFIG;
    }
  },
  ["store-config-v4"],
  { revalidate: 600, tags: [SETTINGS_TAG, "catalog"] }
);

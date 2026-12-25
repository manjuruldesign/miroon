import { createClient } from "@/lib/supabase/server";
import type { AccountOrder, OrderStatus } from "@/lib/storefront/account";

const STATUS: Record<string, OrderStatus> = {
  pending: "to-confirm",
  confirmed: "packed",
  processing: "packed",
  shipped: "on-the-way",
  delivered: "delivered",
  returned: "returned",
  cancelled: "returned",
};

/** The signed-in customer's real orders from the database (RLS: own rows only). */
export async function getCustomerOrders(): Promise<AccountOrder[]> {
  try {
    const supabase = await createClient();
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) return [];
    const { data } = await supabase
      .from("orders")
      .select("id, order_no, status, total, placed_at, order_items(quantity, product_variants(products(name)))")
      .eq("customer_id", auth.user.id)
      .order("placed_at", { ascending: false });
    type Row = {
      id: string;
      order_no: number | null;
      status: string;
      total: number;
      placed_at: string;
      order_items: { quantity: number; product_variants: { products: { name: string } | null } | null }[];
    };
    return ((data ?? []) as unknown as Row[]).map((o) => {
      const status = STATUS[o.status] ?? "to-confirm";
      const names = o.order_items.map((i) => i.product_variants?.products?.name ?? "MIROON item");
      return {
        id: o.order_no ? `MQ-${o.order_no}` : `MQ-${o.id.slice(0, 8).toUpperCase()}`,
        placedOn: new Date(o.placed_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
        status,
        itemCount: o.order_items.reduce((n, i) => n + i.quantity, 0),
        total: Number(o.total),
        thumbs: names,
        detail: o.status === "cancelled" ? "বাতিল" : status === "to-confirm" ? "ফোনে কনফার্ম করব" : "চলছে",
        progress: status === "packed" ? 0.35 : status === "on-the-way" ? 0.65 : undefined,
        secondaryAction: status === "delivered" ? "Write a review" : status === "returned" ? "Reorder" : "Track order",
      };
    });
  } catch {
    return [];
  }
}

import "server-only";
import { productPhoto } from "@/lib/catalog/photo";
import { createClient } from "@/lib/supabase/server";
import {
  formatBDT,
  formatOrderStatus,
  getDateRange,
  LIVE_STATUSES,
  type DateRangeKey,
  type KpiData,
  type NotificationItem,
  type OrderOverviewRow,
  type OrderStatus,
  type QueryResult,
  type RecentOrderRow,
  type SalesTrendPoint,
  type SearchResultItem,
} from "@/lib/dashboard/format";

export type {
  DateRangeKey,
  QueryResult,
  OrderStatus,
  KpiData,
  SalesTrendPoint,
  OrderOverviewRow,
  RecentOrderRow,
  NotificationItem,
  SearchResultItem,
};
export { getDateRange, formatBDT, formatOrderStatus } from "@/lib/dashboard/format";

// ---------------------------------------------------------------------------
// KPIs
// ---------------------------------------------------------------------------

function pctDelta(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null;
  return ((current - previous) / previous) * 100;
}

export async function getKpis(range: DateRangeKey): Promise<QueryResult<KpiData>> {
  try {
    const supabase = await createClient();
    const { from, to } = getDateRange(range);

    // Previous period of equal length, for the delta pills.
    const spanMs = new Date(to).getTime() - new Date(from).getTime();
    const prevTo = new Date(new Date(from).getTime() - 1).toISOString();
    const prevFrom = new Date(new Date(from).getTime() - spanMs).toISOString();

    const [current, previous] = await Promise.all([
      supabase
        .from("orders")
        .select("total, subtotal, discount, status")
        .gte("placed_at", from)
        .lte("placed_at", to),
      supabase
        .from("orders")
        .select("total, subtotal, discount, status")
        .gte("placed_at", prevFrom)
        .lte("placed_at", prevTo),
    ]);

    if (current.error) throw current.error;
    if (previous.error) throw previous.error;

    type OrderRow = { total: number; subtotal: number; discount: number; status: string };
    const liveOnly = (rows: OrderRow[]) => rows.filter((o) => LIVE_STATUSES.includes(o.status as OrderStatus));

    const curLive = liveOnly((current.data ?? []) as OrderRow[]);
    const prevLive = liveOnly((previous.data ?? []) as OrderRow[]);

    const totalSales = curLive.reduce((sum, o) => sum + Number(o.total), 0);
    const prevTotalSales = prevLive.reduce((sum, o) => sum + Number(o.total), 0);

    // Revenue excludes the shipping pass-through: net product revenue after discounts.
    const revenue = curLive.reduce((sum, o) => sum + (Number(o.subtotal) - Number(o.discount)), 0);
    const prevRevenue = prevLive.reduce((sum, o) => sum + (Number(o.subtotal) - Number(o.discount)), 0);

    const orderCount = curLive.length;
    const prevOrderCount = prevLive.length;

    const avgOrderValue = orderCount > 0 ? totalSales / orderCount : 0;
    const prevAvgOrderValue = prevOrderCount > 0 ? prevTotalSales / prevOrderCount : 0;

    if ((current.data?.length ?? 0) === 0) return { status: "empty" };

    return {
      status: "success",
      data: {
        orderCount,
        orderCountDeltaPct: pctDelta(orderCount, prevOrderCount),
        totalSales,
        totalSalesDeltaPct: pctDelta(totalSales, prevTotalSales),
        revenue,
        revenueDeltaPct: pctDelta(revenue, prevRevenue),
        avgOrderValue,
        avgOrderValueDeltaPct: pctDelta(avgOrderValue, prevAvgOrderValue),
      },
    };
  } catch (err) {
    return { status: "error", message: err instanceof Error ? err.message : "Unknown error" };
  }
}

// ---------------------------------------------------------------------------
// Sales trend
// ---------------------------------------------------------------------------

export async function getSalesTrend(
  range: DateRangeKey
): Promise<QueryResult<SalesTrendPoint[]>> {
  try {
    const supabase = await createClient();
    const { from, to } = getDateRange(range);

    const { data, error } = await supabase
      .from("orders")
      .select("total, status, placed_at")
      .gte("placed_at", from)
      .lte("placed_at", to);

    if (error) throw error;
    const live = (data ?? []).filter((o) => LIVE_STATUSES.includes(o.status as OrderStatus));

    if ((data ?? []).length === 0) return { status: "empty" };

    const now = new Date();
    const points: SalesTrendPoint[] = [];

    if (range === "today") {
      // 24 hourly buckets.
      const buckets = new Array(24).fill(0);
      for (const o of live) {
        const hr = new Date(o.placed_at).getHours();
        buckets[hr] += Number(o.total);
      }
      for (let h = 0; h < 24; h += 1) {
        const label = h === 0 ? "12am" : h < 12 ? `${h}am` : h === 12 ? "12pm" : `${h - 12}pm`;
        points.push({ label, value: buckets[h], isToday: h === now.getHours() });
      }
    } else {
      const days = range === "7d" ? 7 : 30;
      const buckets = new Map<string, number>();
      for (let i = 0; i < days; i += 1) {
        const d = new Date(now);
        d.setDate(d.getDate() - (days - 1 - i));
        buckets.set(d.toDateString(), 0);
      }
      for (const o of live) {
        const key = new Date(o.placed_at).toDateString();
        if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + Number(o.total));
      }
      for (const [key, value] of buckets) {
        const d = new Date(key);
        points.push({
          label: d.toLocaleDateString("en-US", { weekday: "short", day: "numeric" }),
          value,
          isToday: d.toDateString() === now.toDateString(),
        });
      }
    }

    return { status: "success", data: points };
  } catch (err) {
    return { status: "error", message: err instanceof Error ? err.message : "Unknown error" };
  }
}

// ---------------------------------------------------------------------------
// Order overview (status breakdown)
// ---------------------------------------------------------------------------

export async function getOrderOverview(
  range: DateRangeKey
): Promise<QueryResult<{ rows: OrderOverviewRow[]; total: number }>> {
  try {
    const supabase = await createClient();
    const { from, to } = getDateRange(range);

    const { data, error } = await supabase
      .from("orders")
      .select("status")
      .gte("placed_at", from)
      .lte("placed_at", to);

    if (error) throw error;
    if (!data || data.length === 0) return { status: "empty" };

    const counts: Record<OrderStatus, number> = {
      pending: 0,
      confirmed: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      returned: 0,
    };
    for (const o of data) counts[o.status as OrderStatus] += 1;

    const rows: OrderOverviewRow[] = [
      { label: "Pending", count: counts.pending, statuses: ["pending"] },
      { label: "Confirmed", count: counts.confirmed, statuses: ["confirmed"] },
      { label: "Shipped", count: counts.shipped, statuses: ["shipped"] },
      { label: "Delivered", count: counts.delivered, statuses: ["delivered"] },
      {
        label: "Cancelled / Returned",
        count: counts.cancelled + counts.returned,
        statuses: ["cancelled", "returned"],
      },
    ];

    return { status: "success", data: { rows, total: data.length } };
  } catch (err) {
    return { status: "error", message: err instanceof Error ? err.message : "Unknown error" };
  }
}

// ---------------------------------------------------------------------------
// Recent orders (paginated)
// ---------------------------------------------------------------------------

const PAGE_SIZE = 6;

export async function getRecentOrders(
  page: number,
  range: DateRangeKey
): Promise<QueryResult<{ rows: RecentOrderRow[]; page: number; pageCount: number }>> {
  try {
    const supabase = await createClient();
    const { from, to } = getDateRange(range);
    const start = page * PAGE_SIZE;
    const end = start + PAGE_SIZE - 1;

    const { data, error, count } = await supabase
      .from("orders")
      .select(
        "id, status, payment_status, total, placed_at, customers(full_name), order_items(id, product_variants(products(slug, product_images(url, sort_order))))",
        { count: "exact" }
      )
      .gte("placed_at", from)
      .lte("placed_at", to)
      .order("placed_at", { ascending: false })
      .range(start, end);

    if (error) throw error;
    if (!data || data.length === 0) return { status: "empty" };

    const rows: RecentOrderRow[] = data.map((o) => {
      const customer = o.customers as unknown as { full_name: string } | null;
      type It = { product_variants: { products: { slug: string; product_images: { url: string; sort_order: number }[] | null } | null } | null };
      const items = (o.order_items as unknown as It[] | null) ?? [];
      return {
        id: o.id,
        customerName: customer?.full_name ?? "Guest",
        itemCount: items.length,
        imageUrl: productPhoto(items[0]?.product_variants?.products ?? null),
        total: Number(o.total),
        status: o.status as OrderStatus,
        paymentStatus: o.payment_status,
        placedAt: o.placed_at,
      };
    });

    return {
      status: "success",
      data: { rows, page, pageCount: Math.max(1, Math.ceil((count ?? rows.length) / PAGE_SIZE)) },
    };
  } catch (err) {
    return { status: "error", message: err instanceof Error ? err.message : "Unknown error" };
  }
}

// ---------------------------------------------------------------------------
// Notifications (derived from real signals — no fabricated notifications table)
// ---------------------------------------------------------------------------

export async function getNotifications(): Promise<QueryResult<NotificationItem[]>> {
  try {
    const supabase = await createClient();

    const [lowStock, pending] = await Promise.all([
      supabase
        .from("inventory_batches")
        .select(
          "variant_id, remaining_quantity, product_variants!inner(sku_code, reorder_threshold, is_active, products(name))"
        ),
      supabase
        .from("orders")
        .select("id, placed_at, total")
        .eq("status", "pending")
        .order("placed_at", { ascending: false })
        .limit(5),
    ]);

    if (lowStock.error) throw lowStock.error;
    if (pending.error) throw pending.error;

    const remainingByVariant = new Map<string, number>();
    const metaByVariant = new Map<string, { sku: string; threshold: number; productName: string }>();
    for (const row of lowStock.data ?? []) {
      const variant = row.product_variants as unknown as {
        sku_code: string;
        reorder_threshold: number;
        is_active: boolean;
        products: { name: string } | null;
      } | null;
      if (!variant?.is_active) continue;
      remainingByVariant.set(
        row.variant_id,
        (remainingByVariant.get(row.variant_id) ?? 0) + (row.remaining_quantity ?? 0)
      );
      metaByVariant.set(row.variant_id, {
        sku: variant.sku_code,
        threshold: variant.reorder_threshold,
        productName: variant.products?.name ?? "Product",
      });
    }

    const notifications: NotificationItem[] = [];
    for (const [variantId, remaining] of remainingByVariant) {
      const meta = metaByVariant.get(variantId);
      if (!meta) continue;
      if (remaining <= meta.threshold) {
        notifications.push({
          id: `low-stock-${variantId}`,
          title: "Low stock",
          description: `${meta.productName} (${meta.sku}) has ${remaining} left in stock.`,
          href: "/admin/inventory",
          createdAt: new Date().toISOString(),
        });
      }
    }

    for (const order of pending.data ?? []) {
      notifications.push({
        id: `pending-${order.id}`,
        title: "Order awaiting confirmation",
        description: `Order #${order.id.slice(0, 8)} (${formatBDT(Number(order.total))}) is still pending.`,
        href: "/admin/orders",
        createdAt: order.placed_at,
      });
    }

    notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (notifications.length === 0) return { status: "empty" };
    return { status: "success", data: notifications };
  } catch (err) {
    return { status: "error", message: err instanceof Error ? err.message : "Unknown error" };
  }
}

// ---------------------------------------------------------------------------
// Sidebar nav badges (real counts — pending orders needing attention,
// variants under their reorder threshold)
// ---------------------------------------------------------------------------

export async function getNavBadgeCounts(): Promise<{ orders: number; inventory: number }> {
  try {
    const supabase = await createClient();

    const [pending, lowStock] = await Promise.all([
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase
        .from("inventory_batches")
        .select(
          "variant_id, remaining_quantity, product_variants!inner(reorder_threshold, is_active)"
        ),
    ]);

    if (pending.error) throw pending.error;
    if (lowStock.error) throw lowStock.error;

    const remainingByVariant = new Map<string, number>();
    const thresholdByVariant = new Map<string, number>();
    for (const row of lowStock.data ?? []) {
      const variant = row.product_variants as unknown as {
        reorder_threshold: number;
        is_active: boolean;
      } | null;
      if (!variant?.is_active) continue;
      remainingByVariant.set(row.variant_id, (remainingByVariant.get(row.variant_id) ?? 0) + (row.remaining_quantity ?? 0));
      thresholdByVariant.set(row.variant_id, variant.reorder_threshold);
    }
    let lowStockCount = 0;
    for (const [variantId, remaining] of remainingByVariant) {
      if (remaining <= (thresholdByVariant.get(variantId) ?? 0)) lowStockCount += 1;
    }

    return { orders: pending.count ?? 0, inventory: lowStockCount };
  } catch {
    return { orders: 0, inventory: 0 };
  }
}

// ---------------------------------------------------------------------------
// Global search (Products + Orders only — Customers has no admin page yet)
// ---------------------------------------------------------------------------

export async function searchDashboard(query: string): Promise<SearchResultItem[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const supabase = await createClient();
  const [products, orders] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, status")
      .ilike("name", `%${trimmed}%`)
      .limit(5),
    supabase
      .from("orders")
      .select("id, status, total, customers(full_name)")
      .ilike("id", `%${trimmed}%`)
      .limit(5),
  ]);

  const results: SearchResultItem[] = [];
  for (const p of products.data ?? []) {
    results.push({
      id: p.id,
      label: p.name,
      sublabel: formatOrderStatus(p.status),
      href: `/admin/products`,
      kind: "product",
    });
  }
  for (const o of orders.data ?? []) {
    const customer = o.customers as unknown as { full_name: string } | null;
    results.push({
      id: o.id,
      label: `Order #${o.id.slice(0, 8)}`,
      sublabel: customer?.full_name ?? "Guest",
      href: `/admin/orders`,
      kind: "order",
    });
  }
  return results;
}

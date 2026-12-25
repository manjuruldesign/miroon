/**
 * Pure, client-safe types and formatting helpers for the admin dashboard.
 *
 * Kept separate from `queries.ts` (which imports the server-only Supabase
 * client via `next/headers`) so client components can import these without
 * pulling a server-only module into the browser bundle.
 */

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

export type DateRangeKey = "today" | "7d" | "30d";

export type QueryResult<T> =
  | { status: "success"; data: T }
  | { status: "empty" }
  | { status: "error"; message: string };

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "returned";

export const LIVE_STATUSES: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered"];

export interface KpiData {
  orderCount: number;
  orderCountDeltaPct: number | null;
  totalSales: number;
  totalSalesDeltaPct: number | null;
  revenue: number;
  revenueDeltaPct: number | null;
  avgOrderValue: number;
  avgOrderValueDeltaPct: number | null;
}

export interface SalesTrendPoint {
  label: string;
  value: number;
  isToday: boolean;
}

export interface OrderOverviewRow {
  label: string;
  count: number;
  statuses: OrderStatus[];
}

export interface RecentOrderRow {
  id: string;
  customerName: string;
  itemCount: number;
  imageUrl?: string | null;
  total: number;
  status: OrderStatus;
  paymentStatus: string;
  placedAt: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  href: string;
  createdAt: string;
}

export interface SearchResultItem {
  id: string;
  label: string;
  sublabel: string;
  href: string;
  kind: "product" | "order";
}

// ---------------------------------------------------------------------------
// Date / formatting helpers
// ---------------------------------------------------------------------------

/** Start/end (inclusive) bounds for a date-range filter, in ISO form. */
export function getDateRange(range: DateRangeKey, now: Date = new Date()) {
  const end = new Date(now);
  const start = new Date(now);

  if (range === "today") {
    start.setHours(0, 0, 0, 0);
  } else if (range === "7d") {
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
  } else {
    start.setDate(start.getDate() - 29);
    start.setHours(0, 0, 0, 0);
  }

  return { from: start.toISOString(), to: end.toISOString() };
}

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

/** Bangladeshi-style digit grouping, e.g. "৳2,46,900". */
export function formatBDT(amount: number) {
  return `৳${currencyFormatter.format(Math.round(amount))}`;
}

export function formatCompactBDT(amount: number) {
  if (amount >= 100000) return `৳${(amount / 100000).toFixed(1)}L`;
  if (amount >= 1000) return `৳${(amount / 1000).toFixed(1)}k`;
  return formatBDT(amount);
}

/** "12 min ago" / "3 hours ago" / "2 days ago" style relative time. */
export function formatRelativeTime(iso: string, now: Date = new Date()) {
  const then = new Date(iso);
  const diffMs = now.getTime() - then.getTime();
  const diffMin = Math.round(diffMs / 60000);

  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? "" : "s"} ago`;
  const diffDay = Math.round(diffHr / 24);
  return `${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
}

export function formatOrderStatus(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}

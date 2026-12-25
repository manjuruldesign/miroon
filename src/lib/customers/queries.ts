import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_SEGMENT_RULES,
  customerCode,
  phoneKey,
  type CustomerSource,
  type Segment,
  type SegmentRules,
} from "@/lib/customers/types";

const DAY = 86_400_000;

type OrderLite = {
  id: string;
  customer_id: string | null;
  status: string;
  payment_status: string;
  payment_method: string | null;
  total: number;
  placed_at: string;
  shipping_address: string | null;
};

export interface CustomerMetrics {
  orderCount: number;
  completedOrders: number;
  netSpent: number;
  lastOrderAt: string | null;
  firstOrderAt: string | null;
  openOrders: number;
  segment: Segment;
  segmentReason: string;
}

export interface CustomerRow extends CustomerMetrics {
  id: string;
  code: string;
  name: string;
  phone: string | null;
  email: string | null;
  district: string | null;
  source: CustomerSource;
  status: "active" | "archived" | "merged";
  createdAt: string;
  archivedAt: string | null;
  possibleDuplicate: boolean;
}

/** Completed = delivered and not refunded. Cancelled/returned/unpaid-failed never count. */
const isCompleted = (o: OrderLite) => o.status === "delivered" && o.payment_status !== "refunded";
const isOpen = (o: OrderLite) => ["pending", "confirmed", "shipped"].includes(o.status);

export async function getSegmentRules(): Promise<SegmentRules> {
  const supabase = await createClient();
  const { data } = await supabase.from("app_settings").select("value").eq("key", "customer_segments").maybeSingle();
  return { ...DEFAULT_SEGMENT_RULES, ...((data?.value as Partial<SegmentRules>) ?? {}) };
}

const bdt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

export function computeMetrics(orders: OrderLite[], rules: SegmentRules, now = Date.now()): CustomerMetrics {
  const completed = orders.filter(isCompleted);
  const netSpent = completed.reduce((s, o) => s + Number(o.total), 0);
  const sorted = [...orders].sort((a, b) => a.placed_at.localeCompare(b.placed_at));
  const lastCompleted = completed.reduce<string | null>((m, o) => (!m || o.placed_at > m ? o.placed_at : m), null);
  const windowStart = now - rules.vip_window_months * 30 * DAY;
  const recentCompleted = completed.filter((o) => new Date(o.placed_at).getTime() >= windowStart).length;

  let segment: Segment;
  let segmentReason: string;
  if (netSpent >= rules.vip_min_spent || recentCompleted >= rules.vip_min_orders) {
    segment = "vip";
    segmentReason =
      netSpent >= rules.vip_min_spent
        ? `Net spent ≥ ${bdt(rules.vip_min_spent)}`
        : `${rules.vip_min_orders}+ completed orders in ${rules.vip_window_months} months`;
  } else if (lastCompleted && now - new Date(lastCompleted).getTime() > rules.inactive_days * DAY) {
    segment = "inactive";
    segmentReason = `No completed order in ${rules.inactive_days} days`;
  } else if (completed.length >= rules.returning_min_orders) {
    segment = "returning";
    segmentReason = `${rules.returning_min_orders}+ completed orders`;
  } else if (completed.length === 1 && now - new Date(completed[0].placed_at).getTime() <= rules.new_days * DAY) {
    segment = "new";
    segmentReason = `First completed order in the last ${rules.new_days} days`;
  } else if (completed.length === 1) {
    segment = "one_order";
    segmentReason = "One completed order";
  } else {
    segment = "no_orders";
    segmentReason = "No completed order yet";
  }

  return {
    orderCount: orders.length,
    completedOrders: completed.length,
    netSpent,
    lastOrderAt: sorted.at(-1)?.placed_at ?? null,
    firstOrderAt: sorted[0]?.placed_at ?? null,
    openOrders: orders.filter(isOpen).length,
    segment,
    segmentReason,
  };
}

/** Pairs of customers sharing a phone number (any of main/alternate) or email, minus dismissed pairs. */
export function findDuplicatePairs(
  customers: { id: string; phone: string | null; alt_phone: string | null; email: string | null }[],
  dismissed: Set<string>
): { a: string; b: string; reason: string }[] {
  const byKey = new Map<string, string[]>();
  const add = (k: string, id: string) => byKey.set(k, [...(byKey.get(k) ?? []), id]);
  for (const c of customers) {
    for (const p of [c.phone, c.alt_phone]) {
      const k = phoneKey(p);
      if (k) add(`p:${k}`, c.id);
    }
    if (c.email) add(`e:${c.email.trim().toLowerCase()}`, c.id);
  }
  const pairs = new Map<string, { a: string; b: string; reason: string }>();
  for (const [k, ids] of byKey) {
    const uniq = [...new Set(ids)];
    for (let i = 0; i < uniq.length; i++)
      for (let j = i + 1; j < uniq.length; j++) {
        const [a, b] = [uniq[i], uniq[j]].sort();
        const key = `${a}|${b}`;
        if (dismissed.has(key) || pairs.has(key)) continue;
        pairs.set(key, { a, b, reason: k.startsWith("p:") ? "Same phone number" : "Same email" });
      }
  }
  return [...pairs.values()];
}

const districtOf = (addresses: { district: string; is_default: boolean }[] | null | undefined) => {
  const a = addresses?.find((x) => x.is_default) ?? addresses?.[0];
  return a && a.district !== "Not set" ? a.district : null;
};

/** Every customer (any status) with live metrics — the dataset is small enough to compute here. */
export async function loadCustomerBook(): Promise<{
  rows: CustomerRow[];
  orders: OrderLite[];
  rules: SegmentRules;
  duplicatePairs: { a: string; b: string; reason: string }[];
  error: string | null;
}> {
  const supabase = await createClient();
  const [cust, ord, dis, rules] = await Promise.all([
    supabase
      .from("customers")
      .select(
        "id, customer_no, full_name, phone, alt_phone, email, source, status, created_at, archived_at, customer_addresses(district, is_default)"
      )
      .order("created_at", { ascending: false }),
    supabase
      .from("orders")
      .select("id, customer_id, status, payment_status, payment_method, total, placed_at, shipping_address"),
    supabase.from("customer_duplicate_dismissals").select("customer_a, customer_b"),
    getSegmentRules(),
  ]);
  const error = cust.error?.message ?? ord.error?.message ?? null;
  if (error) return { rows: [], orders: [], rules, duplicatePairs: [], error };

  const orders = (ord.data ?? []) as OrderLite[];
  const byCustomer = new Map<string, OrderLite[]>();
  for (const o of orders) if (o.customer_id) byCustomer.set(o.customer_id, [...(byCustomer.get(o.customer_id) ?? []), o]);

  const active = (cust.data ?? []).filter((c) => c.status === "active");
  const duplicatePairs = findDuplicatePairs(
    active,
    new Set((dis.data ?? []).map((d) => `${d.customer_a}|${d.customer_b}`))
  );
  const dupIds = new Set(duplicatePairs.flatMap((p) => [p.a, p.b]));

  const rows: CustomerRow[] = (cust.data ?? []).map((c) => ({
    id: c.id,
    code: customerCode(c.customer_no),
    name: c.full_name,
    phone: c.phone,
    email: c.email,
    district: districtOf(c.customer_addresses),
    source: c.source as CustomerSource,
    status: c.status as CustomerRow["status"],
    createdAt: c.created_at,
    archivedAt: c.archived_at,
    possibleDuplicate: dupIds.has(c.id),
    ...computeMetrics(byCustomer.get(c.id) ?? [], rules),
  }));

  return { rows, orders, rules, duplicatePairs, error: null };
}

export interface ActivityItem {
  id: string;
  kind: string;
  title: string;
  meta: string;
  detail: string | null;
  at: string;
  customerId: string | null;
}

/** Recent activity across all customers: logged events plus new orders. */
export async function recentCustomerActivity(limit = 8): Promise<ActivityItem[]> {
  const supabase = await createClient();
  const [act, ord, staff] = await Promise.all([
    supabase
      .from("customer_activity")
      .select("id, kind, summary, detail, channel, actor_id, created_at, customer_id, customers(full_name)")
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase
      .from("orders")
      .select("id, status, total, placed_at, customer_id, customers(full_name)")
      .order("placed_at", { ascending: false })
      .limit(limit),
    supabase.from("profiles").select("id, full_name"),
  ]);
  const staffName = new Map((staff.data ?? []).map((p) => [p.id, p.full_name ?? "Staff"]));
  const nameOf = (c: unknown) => (Array.isArray(c) ? c[0]?.full_name : (c as { full_name?: string } | null)?.full_name) ?? "Customer";

  const items: ActivityItem[] = [
    ...(act.data ?? []).map((a) => ({
      id: a.id,
      kind: a.kind,
      title: `${a.summary} · ${nameOf(a.customers)}`,
      meta: a.actor_id ? staffName.get(a.actor_id) ?? "Staff" : "System",
      detail: a.detail,
      at: a.created_at,
      customerId: a.customer_id,
    })),
    ...(ord.data ?? []).map((o) => ({
      id: `order-${o.id}`,
      kind: o.status === "cancelled" ? "order_cancelled" : "order",
      title: `${o.status === "cancelled" ? "Order cancelled" : "Order"} #${orderRef(o.id)} · ${nameOf(o.customers)}`,
      meta: `৳${Number(o.total).toLocaleString("en-IN")} · ${o.status}`,
      detail: null,
      at: o.placed_at,
      customerId: o.customer_id,
    })),
  ];
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

export const orderRef = (id: string) => id.slice(0, 8).toUpperCase();

export interface CustomerDetail {
  row: CustomerRow;
  altPhone: string | null;
  socialHandle: string | null;
  createdByName: string | null;
  mergedInto: string | null;
  addresses: {
    id: string;
    label: string;
    district: string;
    area: string | null;
    address: string;
    landmark: string | null;
    is_default: boolean;
    created_at: string;
  }[];
  notes: { id: string; body: string; pinned: boolean; author: string; created_at: string }[];
  activity: {
    id: string;
    kind: string;
    channel: string | null;
    direction: string | null;
    summary: string;
    detail: string | null;
    actor: string;
    created_at: string;
  }[];
  orders: (OrderLite & { itemSummary: string; itemCount: number })[];
}

export async function getCustomerDetail(id: string): Promise<CustomerDetail | null> {
  const supabase = await createClient();
  const [cust, addr, notes, act, ord, staff, rules, others, dis] = await Promise.all([
    supabase.from("customers").select("*").eq("id", id).maybeSingle(),
    supabase.from("customer_addresses").select("*").eq("customer_id", id).order("is_default", { ascending: false }).order("created_at"),
    supabase.from("customer_notes").select("*").eq("customer_id", id).order("pinned", { ascending: false }).order("created_at", { ascending: false }),
    supabase.from("customer_activity").select("*").eq("customer_id", id).order("created_at", { ascending: false }).limit(100),
    supabase
      .from("orders")
      .select(
        "id, customer_id, status, payment_status, payment_method, total, placed_at, shipping_address, order_items(quantity, product_variants(variant_label, products(name)))"
      )
      .eq("customer_id", id)
      .order("placed_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name"),
    getSegmentRules(),
    supabase.from("customers").select("id, phone, alt_phone, email").eq("status", "active"),
    supabase.from("customer_duplicate_dismissals").select("customer_a, customer_b"),
  ]);
  const c = cust.data;
  if (!c) return null;

  const staffName = (uid: string | null) => (uid ? (staff.data ?? []).find((p) => p.id === uid)?.full_name ?? "Staff" : "System");

  type Item = { quantity: number; product_variants: unknown };
  const orders = (ord.data ?? []).map((o) => {
    const items = (o.order_items ?? []) as Item[];
    const names = items.map((it) => {
      const v = (Array.isArray(it.product_variants) ? it.product_variants[0] : it.product_variants) as
        | { variant_label: string | null; products: { name: string } | { name: string }[] | null }
        | null;
      const p = Array.isArray(v?.products) ? v?.products[0] : v?.products;
      return `${p?.name ?? "Item"}${v?.variant_label ? ` · ${v.variant_label}` : ""}${it.quantity > 1 ? ` × ${it.quantity}` : ""}`;
    });
    return {
      id: o.id,
      customer_id: o.customer_id,
      status: o.status,
      payment_status: o.payment_status,
      payment_method: o.payment_method,
      total: Number(o.total),
      placed_at: o.placed_at,
      shipping_address: o.shipping_address,
      itemSummary: names.join(", ") || "-",
      itemCount: items.reduce((s, it) => s + it.quantity, 0),
    };
  });

  const pairs = findDuplicatePairs(others.data ?? [], new Set((dis.data ?? []).map((d) => `${d.customer_a}|${d.customer_b}`)));
  const addresses = addr.data ?? [];

  return {
    row: {
      id: c.id,
      code: customerCode(c.customer_no),
      name: c.full_name,
      phone: c.phone,
      email: c.email,
      district: districtOf(addresses),
      source: c.source as CustomerSource,
      status: c.status as CustomerRow["status"],
      createdAt: c.created_at,
      archivedAt: c.archived_at,
      possibleDuplicate: pairs.some((p) => p.a === id || p.b === id),
      ...computeMetrics(orders, rules),
    },
    altPhone: c.alt_phone,
    socialHandle: c.social_handle,
    createdByName: c.created_by ? staffName(c.created_by) : null,
    mergedInto: c.merged_into,
    addresses,
    notes: (notes.data ?? []).map((n) => ({ id: n.id, body: n.body, pinned: n.pinned, author: staffName(n.author_id), created_at: n.created_at })),
    activity: (act.data ?? []).map((a) => ({
      id: a.id,
      kind: a.kind,
      channel: a.channel,
      direction: a.direction,
      summary: a.summary,
      detail: a.detail,
      actor: staffName(a.actor_id),
      created_at: a.created_at,
    })),
    orders,
  };
}

/** Customers matching a phone number — used to warn about duplicates while adding. */
export async function customersWithPhone(phone: string, excludeId?: string) {
  const key = phoneKey(phone);
  if (!key) return [];
  const supabase = await createClient();
  const { data } = await supabase.from("customers").select("id, customer_no, full_name, phone, alt_phone, status");
  return (data ?? [])
    .filter((c) => c.id !== excludeId && c.status !== "merged" && [c.phone, c.alt_phone].some((p) => phoneKey(p) === key))
    .map((c) => ({ id: c.id, code: customerCode(c.customer_no), name: c.full_name }));
}

/** Request time for server-rendered date maths (kept out of component bodies). */
export const requestNow = () => Date.now();

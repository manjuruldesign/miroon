import { productImages } from "@/lib/storefront/product-content";
import "server-only";
import { createClient } from "@/lib/supabase/server";
import { customerCode } from "@/lib/customers/types";
import { isGiftCategory } from "@/lib/gifts/shared";
import type { FulfillmentStatus, OrderChannel, OrderStatus, PaymentStatus, ShipmentStatus } from "@/lib/orders/types";

export type { PaymentStatus } from "@/lib/orders/types";

function one<T>(value: T | T[] | null | undefined): T | null {
  return Array.isArray(value) ? (value[0] ?? null) : (value ?? null);
}

export interface OrderListFilters {
  tab?: OrderStatus | "all";
  payment?: PaymentStatus | "all";
  channel?: OrderChannel | "all";
  search?: string;
  from?: string;
  to?: string;
  sort?: "newest" | "oldest" | "total_high" | "total_low";
}

export interface OrderListRow {
  id: string;
  orderNo: number;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  place: string | null;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: string | null;
  fulfillmentStatus: FulfillmentStatus;
  shipmentStatus: ShipmentStatus;
  channel: OrderChannel;
  itemCount: number;
  total: number;
  placedAt: string;
  /** Photo of the first product in the order. */
  imageUrl: string | null;
}

type ItemImg = { product_variants: { products: { slug: string; product_images: { url: string; sort_order: number }[] | null } | null } | null };
const firstImage = (items: ItemImg[] | null) => {
  for (const it of items ?? []) {
    const p = one(one(it.product_variants as unknown as ItemImg["product_variants"])?.products as unknown as { slug: string; product_images: { url: string; sort_order: number }[] | null } | null);
    if (p) return productImages(p.slug, [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order).map((i) => i.url))[0] ?? null;
  }
  return null;
};

const placeOf = (addr: string | null) => {
  if (!addr) return null;
  const parts = addr.split(",").map((s) => s.trim()).filter(Boolean);
  return parts.slice(-2).join(", ") || null;
};

/** Orders in a date range (filters applied in memory — the order book is small). */
export async function listOrders(f: OrderListFilters = {}): Promise<{ rows: OrderListRow[]; counts: Record<string, number>; error: string | null }> {
  const supabase = await createClient();
  let query = supabase
    .from("orders")
    .select(
      "id, order_no, status, payment_status, payment_method, fulfillment_status, shipment_status, channel, total, placed_at, shipping_address, customer_id, customers ( full_name, phone ), order_items ( quantity, product_variants ( products ( slug, product_images ( url, sort_order ) ) ) )"
    )
    .order("placed_at", { ascending: false })
    .limit(2000);
  if (f.from) query = query.gte("placed_at", f.from);
  if (f.to) query = query.lte("placed_at", f.to);
  const { data, error } = await query;
  if (error) return { rows: [], counts: {}, error: error.message };

  let rows: OrderListRow[] = (data ?? []).map((o) => {
    const c = one(o.customers as unknown as { full_name: string; phone: string | null } | null);
    return {
      id: o.id,
      orderNo: o.order_no,
      customerId: o.customer_id,
      customerName: c?.full_name ?? null,
      customerPhone: c?.phone ?? null,
      place: placeOf(o.shipping_address),
      status: o.status as OrderStatus,
      paymentStatus: o.payment_status as PaymentStatus,
      paymentMethod: o.payment_method,
      fulfillmentStatus: o.fulfillment_status as FulfillmentStatus,
      shipmentStatus: o.shipment_status as ShipmentStatus,
      channel: o.channel as OrderChannel,
      itemCount: ((o.order_items ?? []) as { quantity: number }[]).reduce((s, i) => s + i.quantity, 0),
      total: Number(o.total),
      placedAt: o.placed_at,
      imageUrl: firstImage(o.order_items as unknown as ItemImg[]),
    };
  });

  const q = f.search?.trim().toLowerCase();
  if (q) {
    const digits = q.replace(/\D/g, "");
    rows = rows.filter(
      (r) =>
        `mq-${r.orderNo}`.includes(q.replace(/^#/, "")) ||
        String(r.orderNo) === digits ||
        r.customerName?.toLowerCase().includes(q) ||
        (digits.length >= 4 && (r.customerPhone ?? "").replace(/\D/g, "").includes(digits))
    );
  }
  if (f.payment && f.payment !== "all") rows = rows.filter((r) => r.paymentStatus === f.payment);
  if (f.channel && f.channel !== "all") rows = rows.filter((r) => r.channel === f.channel);

  const counts: Record<string, number> = { all: rows.length };
  for (const r of rows) counts[r.status] = (counts[r.status] ?? 0) + 1;
  if (f.tab && f.tab !== "all") rows = rows.filter((r) => r.status === f.tab);

  const sort = f.sort ?? "newest";
  rows.sort((a, b) =>
    sort === "oldest" ? a.placedAt.localeCompare(b.placedAt) : sort === "total_high" ? b.total - a.total : sort === "total_low" ? a.total - b.total : b.placedAt.localeCompare(a.placedAt)
  );
  return { rows, counts, error: null };
}

export interface OrderItemRow {
  id: string;
  variantId: string;
  skuCode: string;
  variantLabel: string | null;
  productName: string;
  productSlug: string | null;
  image: string | null;
  quantity: number;
  unitPrice: number;
  unitCostAtSale: number;
  lineTotal: number;
  onHand: number;
  reserved: number;
  /** Custom gifts are made after the order, so they never count as short. */
  madeToOrder: boolean;
}

export interface OrderEvent {
  id: string;
  kind: string;
  summary: string;
  detail: string | null;
  actor: string;
  created_at: string;
}

export interface OrderDetail {
  id: string;
  orderNo: number;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  shipmentStatus: ShipmentStatus;
  channel: OrderChannel;
  paymentMethod: string | null;
  placedAt: string;
  updatedAt: string;
  customer: { id: string; code: string; name: string; phone: string | null; email: string | null; orders: number; spent: number } | null;
  shippingAddress: string | null;
  deliveryZone: string | null;
  courier: string | null;
  trackingNumber: string | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  refundAmount: number | null;
  refundMethod: string | null;
  refundedAt: string | null;
  returnReason: string | null;
  notes: string | null;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  items: OrderItemRow[];
  events: OrderEvent[];
  stockShort: { name: string; need: number; have: number }[];
}

export async function getOrderDetail(id: string): Promise<{ order: OrderDetail | null; error: string | null }> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(
      `*, customers ( id, customer_no, full_name, email, phone ),
       order_items ( id, variant_id, quantity, unit_price, unit_cost_at_sale,
         inventory_allocations ( quantity ),
         product_variants ( sku_code, variant_label, products ( name, slug, categories ( slug ), product_images ( url, sort_order ) ) ) )`
    )
    .eq("id", id)
    .maybeSingle();
  if (error) return { order: null, error: error.message };
  if (!data) return { order: null, error: null };

  type ItemRow = {
    id: string;
    variant_id: string;
    quantity: number;
    unit_price: number;
    unit_cost_at_sale: number;
    inventory_allocations: { quantity: number }[] | null;
    product_variants: {
      sku_code: string;
      variant_label: string | null;
      products: { name: string; slug: string; categories: { slug: string } | null; product_images: { url: string; sort_order: number }[] | null } | null;
    } | null;
  };
  const raw = (data.order_items ?? []) as unknown as ItemRow[];
  const variantIds = raw.map((i) => i.variant_id);

  const cust = one(data.customers as unknown as { id: string; customer_no: number; full_name: string; email: string | null; phone: string | null } | null);
  const [stock, events, staff, custOrders] = await Promise.all([
    variantIds.length ? supabase.rpc("variant_stock", { p_variant_ids: variantIds }) : Promise.resolve({ data: [] as { variant_id: string; on_hand: number }[] }),
    supabase.from("order_events").select("*").eq("order_id", id).order("created_at", { ascending: false }),
    supabase.from("profiles").select("id, full_name"),
    cust ? supabase.from("orders").select("total, status, payment_status").eq("customer_id", cust.id) : Promise.resolve({ data: [] as { total: number; status: string; payment_status: string }[] }),
  ]);
  const onHand = new Map(((stock.data ?? []) as { variant_id: string; on_hand: number }[]).map((s) => [s.variant_id, s.on_hand]));
  const who = new Map((staff.data ?? []).map((p) => [p.id, p.full_name ?? "Staff"]));

  const items: OrderItemRow[] = raw.map((it) => {
    const v = it.product_variants;
    const p = one(v?.products ?? null);
    const imgs = [...(p?.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
    return {
      id: it.id,
      variantId: it.variant_id,
      skuCode: v?.sku_code ?? "-",
      variantLabel: v?.variant_label ?? null,
      productName: p?.name ?? "Removed product",
      productSlug: p?.slug ?? null,
      image: imgs[0]?.url ?? null,
      quantity: it.quantity,
      unitPrice: Number(it.unit_price),
      unitCostAtSale: Number(it.unit_cost_at_sale),
      lineTotal: it.quantity * Number(it.unit_price),
      onHand: onHand.get(it.variant_id) ?? 0,
      madeToOrder: isGiftCategory(one(p?.categories ?? null)?.slug),
      reserved: (it.inventory_allocations ?? []).reduce((s, a) => s + a.quantity, 0),
    };
  });

  const stockShort =
    data.status === "pending"
      ? items.filter((i) => !i.madeToOrder && i.onHand < i.quantity).map((i) => ({ name: `${i.productName}${i.variantLabel ? ` · ${i.variantLabel}` : ""}`, need: i.quantity, have: i.onHand }))
      : [];
  const allOrders = (custOrders.data ?? []) as { total: number; status: string; payment_status: string }[];
  const completed = allOrders.filter((o) => o.status === "delivered" && o.payment_status !== "refunded");

  return {
    order: {
      id: data.id,
      orderNo: data.order_no,
      status: data.status as OrderStatus,
      paymentStatus: data.payment_status as PaymentStatus,
      fulfillmentStatus: data.fulfillment_status as FulfillmentStatus,
      shipmentStatus: data.shipment_status as ShipmentStatus,
      channel: data.channel as OrderChannel,
      paymentMethod: data.payment_method,
      placedAt: data.placed_at,
      updatedAt: data.updated_at,
      customer: cust
        ? {
            id: cust.id,
            code: customerCode(cust.customer_no),
            name: cust.full_name,
            phone: cust.phone,
            email: cust.email,
            orders: allOrders.length,
            spent: completed.reduce((s, o) => s + Number(o.total), 0),
          }
        : null,
      shippingAddress: data.shipping_address,
      deliveryZone: data.delivery_zone ?? data.notes?.match(/Placed on miroon\.bd · ([^\n]+)/)?.[1] ?? null,
      courier: data.courier,
      trackingNumber: data.tracking_number,
      cancelReason: data.cancel_reason,
      cancelledAt: data.cancelled_at,
      refundAmount: data.refund_amount == null ? null : Number(data.refund_amount),
      refundMethod: data.refund_method,
      refundedAt: data.refunded_at,
      returnReason: data.return_reason,
      notes: data.notes,
      subtotal: Number(data.subtotal),
      discount: Number(data.discount),
      shippingFee: Number(data.shipping_fee),
      total: Number(data.total),
      items,
      events: (events.data ?? []).map((e) => ({
        id: e.id,
        kind: e.kind,
        summary: e.summary,
        detail: e.detail,
        actor: e.actor_id ? who.get(e.actor_id) ?? "Staff" : e.kind === "placed" ? "Customer" : "System",
        created_at: e.created_at,
      })),
      stockShort,
    },
    error: null,
  };
}

/** Sellable variants with live stock, for the create/edit order pickers. */
export async function listSellableVariants() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("product_variants")
    .select("id, sku_code, variant_label, selling_price, is_active, products ( name, status )")
    .eq("is_active", true);
  const rows = (data ?? []).filter((v) => one(v.products as unknown as { status: string } | null)?.status === "active");
  const ids = rows.map((v) => v.id);
  const { data: stock } = ids.length ? await supabase.rpc("variant_stock", { p_variant_ids: ids }) : { data: [] };
  const onHand = new Map(((stock ?? []) as { variant_id: string; on_hand: number }[]).map((s) => [s.variant_id, s.on_hand]));
  return rows
    .map((v) => {
      const p = one(v.products as unknown as { name: string } | null);
      return {
        id: v.id,
        label: `${p?.name ?? "Product"}${v.variant_label ? ` · ${v.variant_label}` : ""}`,
        sku: v.sku_code,
        price: Number(v.selling_price),
        onHand: onHand.get(v.id) ?? 0,
      };
    })
    .sort((a, b) => a.label.localeCompare(b.label));
}

export async function customerOptions() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("customers")
    .select("id, customer_no, full_name, phone, address, source")
    .eq("status", "active")
    .order("full_name")
    .limit(2000);
  return (data ?? []).map((c) => ({ id: c.id, code: customerCode(c.customer_no), name: c.full_name, phone: c.phone, address: c.address, source: c.source }));
}

"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { TablesUpdate } from "@/lib/supabase/database.types";
import {
  CANCEL_REASONS,
  EDITABLE,
  NEXT_STEPS,
  ORDER_STATUS,
  PAYMENT_STATUS,
  RETURN_REASONS,
  orderNumber,
  type NewOrderItem,
  type OrderInput,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/orders/types";

export type ActionResult = { success: true; id?: string } | { success: false; error: string; fieldErrors?: Record<string, string> };

async function staff() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, uid: user?.id ?? null };
}
type DB = Awaited<ReturnType<typeof staff>>["supabase"];
const EXPIRED = { success: false as const, error: "Your session has expired. Sign in again." };

function refresh(id?: string) {
  revalidatePath("/admin/orders");
  if (id) revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/admin/inventory");
  revalidatePath("/admin");
  revalidateTag("catalog", "max");
}

async function log(db: DB, orderId: string, kind: string, summary: string, detail?: string | null) {
  await db.from("order_events").insert({ order_id: orderId, kind, summary: summary.slice(0, 300), detail: detail ?? null });
}

/** Turns Postgres's stock error ("variant <uuid> … N more needed") into a product name. */
async function friendlyStockError(db: DB, message: string) {
  const m = message.match(/variant ([0-9a-f-]{36}).*?(\d+) more/i);
  if (!m) return message;
  const { data } = await db.from("product_variants").select("variant_label, products(name)").eq("id", m[1]).maybeSingle();
  const p = data?.products as unknown as { name: string } | { name: string }[] | null;
  const name = `${(Array.isArray(p) ? p[0]?.name : p?.name) ?? "An item"}${data?.variant_label ? ` · ${data.variant_label}` : ""}`;
  return `Not enough stock: ${name} needs ${m[2]} more than is on hand. Receive stock in Inventory, or edit the order.`;
}

async function loadOrder(db: DB, id: string) {
  const { data } = await db.from("orders").select("id, order_no, status, payment_status, payment_method, total, courier, tracking_number").eq("id", id).maybeSingle();
  return data;
}

/** Main status changes, with the stock and sub-status side effects each one implies. */
export async function changeOrderStatus(
  id: string,
  next: OrderStatus,
  opts: { reason?: string; detail?: string; restock?: boolean; codCollected?: boolean } = {}
): Promise<ActionResult> {
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const o = await loadOrder(supabase, id);
  if (!o) return { success: false, error: "Order not found." };
  const cur = o.status as OrderStatus;
  if (cur === next) return { success: true };
  if (!NEXT_STEPS[cur].includes(next)) return { success: false, error: `A ${ORDER_STATUS[cur].label.toLowerCase()} order can't be marked ${ORDER_STATUS[next].label.toLowerCase()}.` };

  const now = new Date().toISOString();
  const patch: TablesUpdate<"orders"> = { status: next, updated_at: now };

  if (next === "confirmed") {
    const { error } = await supabase.rpc("confirm_order_stock", { p_order_id: id });
    if (error) {
      await log(supabase, id, "stock", "Stock check failed", await friendlyStockError(supabase, error.message));
      return { success: false, error: await friendlyStockError(supabase, error.message) };
    }
  }
  if (next === "processing") patch.fulfillment_status = "packing";
  if (next === "shipped") {
    patch.fulfillment_status = "fulfilled";
    patch.shipment_status = "in_transit";
  }
  if (next === "delivered") {
    patch.shipment_status = "delivered";
    patch.fulfillment_status = "fulfilled";
    if (opts.codCollected && o.payment_method === "cod" && o.payment_status !== "paid") patch.payment_status = "paid";
  }
  if (next === "cancelled") {
    if (!opts.reason || !CANCEL_REASONS.includes(opts.reason)) return { success: false, error: "Choose why the order is cancelled." };
    patch.cancel_reason = opts.detail?.trim() ? `${opts.reason}, ${opts.detail.trim()}` : opts.reason;
    patch.cancelled_at = now;
    patch.fulfillment_status = "unfulfilled";
    patch.shipment_status = "not_booked";
  }
  if (next === "returned") {
    if (!opts.reason || !RETURN_REASONS.includes(opts.reason)) return { success: false, error: "Choose why it came back." };
    patch.return_reason = opts.detail?.trim() ? `${opts.reason}, ${opts.detail.trim()}` : opts.reason;
    patch.fulfillment_status = "returned";
    patch.shipment_status = "returned";
  }

  const { error } = await supabase.from("orders").update(patch).eq("id", id).eq("status", cur);
  if (error) return { success: false, error: error.message };

  // Stock comes back on cancel (if it was reserved) and on a return that's fit to sell.
  let stockNote = "";
  if ((next === "cancelled" && cur !== "pending") || (next === "returned" && opts.restock)) {
    const { error: relErr } = await supabase.rpc("release_order_stock", { p_order_id: id });
    stockNote = relErr ? ` Stock release failed: ${relErr.message}` : " Stock returned to inventory.";
  } else if (next === "returned") stockNote = " Items not restocked (damaged or unsellable).";

  const summaries: Record<OrderStatus, string> = {
    pending: "Moved back to pending",
    confirmed: "Order confirmed · stock reserved",
    processing: "Packing started",
    shipped: `Shipped${o.courier ? ` with ${o.courier}` : ""}${o.tracking_number ? ` · ${o.tracking_number}` : ""}`,
    delivered: `Delivered${patch.payment_status === "paid" ? " · cash collected" : ""}`,
    cancelled: `Order cancelled · ${opts.reason}`,
    returned: `Returned · ${opts.reason}`,
  };
  await log(supabase, id, next === "cancelled" ? "cancel" : next === "returned" ? "return" : "status", summaries[next], `${opts.detail?.trim() ?? ""}${stockNote}`.trim() || null);
  if ((next === "cancelled" || next === "returned") && ["paid", "partial"].includes(o.payment_status)) {
    await log(supabase, id, "refund", `Refund due · ${orderNumber(o.order_no, o.id)} was paid`, "Record the refund from the order page once it's sent.");
  }
  refresh(id);
  return { success: true };
}

export async function setFulfillment(id: string, next: "packing" | "packed"): Promise<ActionResult> {
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const o = await loadOrder(supabase, id);
  if (!o) return { success: false, error: "Order not found." };
  if (!["confirmed", "processing"].includes(o.status)) return { success: false, error: "Packing starts after the order is confirmed." };
  const { error } = await supabase
    .from("orders")
    .update({ fulfillment_status: next, status: "processing", updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { success: false, error: error.message };
  await log(supabase, id, "fulfillment", next === "packing" ? "Packing started" : "Packed · ready for the courier");
  refresh(id);
  return { success: true };
}

export async function bookCourier(id: string, courier: string, tracking: string): Promise<ActionResult> {
  if (!courier.trim()) return { success: false, error: "Choose the courier.", fieldErrors: { courier: "Choose the courier." } };
  if (tracking.trim().length > 60) return { success: false, error: "Tracking number is too long." };
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const o = await loadOrder(supabase, id);
  if (!o) return { success: false, error: "Order not found." };
  if (!["confirmed", "processing"].includes(o.status)) return { success: false, error: "Book the courier after confirming, before shipping." };
  const { error } = await supabase
    .from("orders")
    .update({ courier: courier.trim(), tracking_number: tracking.trim() || null, shipment_status: "booked", status: "processing", updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { success: false, error: error.message };
  await log(supabase, id, "shipment", `Courier booked · ${courier.trim()}${tracking.trim() ? ` · ${tracking.trim()}` : ""}`);
  refresh(id);
  return { success: true };
}

export async function setPaymentStatus(id: string, next: PaymentStatus, method?: string): Promise<ActionResult> {
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const o = await loadOrder(supabase, id);
  if (!o) return { success: false, error: "Order not found." };
  if (next === "refunded") return { success: false, error: "Use “Record refund” so the amount is saved." };
  const { error } = await supabase
    .from("orders")
    .update({ payment_status: next, ...(method ? { payment_method: method } : {}), updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { success: false, error: error.message };
  await log(supabase, id, "payment", `Payment marked ${PAYMENT_STATUS[next].label.toLowerCase()}${method ? ` · ${method}` : ""}`);
  refresh(id);
  return { success: true };
}

export async function recordRefund(id: string, amount: number, method: string, note: string): Promise<ActionResult> {
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const o = await loadOrder(supabase, id);
  if (!o) return { success: false, error: "Order not found." };
  if (!["paid", "partial"].includes(o.payment_status)) return { success: false, error: "Only paid orders can be refunded." };
  if (!Number.isFinite(amount) || amount <= 0 || amount > Number(o.total)) return { success: false, error: `Refund between ৳1 and ৳${Number(o.total).toLocaleString("en-IN")}.`, fieldErrors: { amount: "Check the amount." } };
  if (!method.trim()) return { success: false, error: "How was the money sent back?", fieldErrors: { method: "Choose a method." } };
  const now = new Date().toISOString();
  const { error } = await supabase
    .from("orders")
    .update({ payment_status: "refunded", refund_amount: amount, refund_method: method.trim(), refunded_at: now, updated_at: now })
    .eq("id", id);
  if (error) return { success: false, error: error.message };
  await log(supabase, id, "refund", `Refunded ৳${Math.round(amount).toLocaleString("en-IN")} via ${method.trim()}`, note.trim() || null);
  refresh(id);
  return { success: true };
}

export async function addOrderNote(id: string, text: string): Promise<ActionResult> {
  const t = text.trim();
  if (!t) return { success: false, error: "Write a note first." };
  if (t.length > 1000) return { success: false, error: "Keep notes under 1,000 characters." };
  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  await supabase.from("order_events").insert({ order_id: id, kind: "note", summary: t.slice(0, 300), detail: t.length > 300 ? t : null });
  refresh(id);
  return { success: true };
}

/** Confirm many pending orders; each one either reserves its stock or stays pending with the reason. */
export async function bulkConfirm(ids: string[]): Promise<{ confirmed: number; failed: { id: string; label: string; error: string }[] }> {
  const failed: { id: string; label: string; error: string }[] = [];
  let confirmed = 0;
  const { supabase } = await staff();
  for (const id of ids.slice(0, 100)) {
    const res = await changeOrderStatus(id, "confirmed");
    if (res.success) confirmed++;
    else {
      const o = await loadOrder(supabase, id);
      failed.push({ id, label: o ? orderNumber(o.order_no, o.id) : id.slice(0, 8), error: res.error });
    }
  }
  return { confirmed, failed };
}

function validateItems(items: NewOrderItem[], e: Record<string, string>) {
  if (items.length === 0) e.items = "Add at least one product.";
  const seen = new Set<string>();
  items.forEach((it, i) => {
    if (seen.has(it.variant_id)) e[`items.${i}`] = "This product is already in the order, change its quantity instead.";
    seen.add(it.variant_id);
    if (!Number.isInteger(it.quantity) || it.quantity < 1 || it.quantity > 99) e[`items.${i}.quantity`] = "1–99";
    if (!Number.isFinite(it.unit_price) || it.unit_price < 0) e[`items.${i}.unit_price`] = "Check the price.";
  });
}

/** Average landed cost of what's on hand — kept on each line for profit reports. */
async function unitCosts(db: DB, variantIds: string[]) {
  const { data } = await db.from("inventory_batches").select("variant_id, landed_unit_cost, remaining_quantity").in("variant_id", variantIds).gt("remaining_quantity", 0);
  const acc = new Map<string, { v: number; q: number }>();
  for (const b of data ?? []) {
    const a = acc.get(b.variant_id) ?? { v: 0, q: 0 };
    acc.set(b.variant_id, { v: a.v + Number(b.landed_unit_cost ?? 0) * b.remaining_quantity, q: a.q + b.remaining_quantity });
  }
  return (id: string) => {
    const a = acc.get(id);
    return a && a.q ? Math.round((a.v / a.q) * 100) / 100 : 0;
  };
}

/** Order taken by phone, social media or in person. */
export async function createOrder(input: OrderInput): Promise<ActionResult> {
  const e: Record<string, string> = {};
  if (!input.customer_id) e.customer_id = "Choose the customer.";
  validateItems(input.items, e);
  if (input.address.trim().length < 8) e.address = "Enter the full delivery address.";
  if (!Number.isFinite(input.shipping_fee) || input.shipping_fee < 0) e.shipping_fee = "Check the delivery charge.";
  if (!Number.isFinite(input.discount) || input.discount < 0) e.discount = "Check the discount.";
  if (!input.payment_method) e.payment_method = "Choose how they'll pay.";
  const subtotal = input.items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  if (input.discount > subtotal + input.shipping_fee) e.discount = "Discount can't be more than the order.";
  if (Object.keys(e).length) return { success: false, error: "Please fix the highlighted fields.", fieldErrors: e };

  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const cost = await unitCosts(supabase, input.items.map((i) => i.variant_id));
  const total = Math.max(0, subtotal + input.shipping_fee - input.discount);

  const { data: order, error } = await supabase
    .from("orders")
    .insert({
      customer_id: input.customer_id,
      channel: input.channel,
      status: "pending",
      payment_status: input.payment_status,
      payment_method: input.payment_method,
      subtotal,
      shipping_fee: input.shipping_fee,
      discount: input.discount,
      total,
      shipping_address: input.address.trim(),
      delivery_zone: input.delivery_zone || null,
      notes: input.note.trim() || null,
      created_by: uid,
    })
    .select("id")
    .single();
  if (error) return { success: false, error: error.message };

  const { error: itemsErr } = await supabase
    .from("order_items")
    .insert(input.items.map((i) => ({ order_id: order.id, variant_id: i.variant_id, quantity: i.quantity, unit_price: i.unit_price, unit_cost_at_sale: cost(i.variant_id) })));
  if (itemsErr) {
    await supabase.from("orders").delete().eq("id", order.id);
    return { success: false, error: itemsErr.message };
  }
  if (input.note.trim()) await log(supabase, order.id, "note", input.note.trim().slice(0, 300));

  if (input.confirm_now) {
    const res = await changeOrderStatus(order.id, "confirmed");
    if (!res.success) {
      refresh(order.id);
      return { success: true, id: order.id };
    }
  }
  refresh(order.id);
  return { success: true, id: order.id };
}

/** Items, address and charges — only before the parcel leaves. Reserved stock is re-reserved. */
export async function updateOrder(
  id: string,
  input: { items: NewOrderItem[]; address: string; delivery_zone: string; shipping_fee: number; discount: number; reason: string }
): Promise<ActionResult> {
  const e: Record<string, string> = {};
  validateItems(input.items, e);
  if (input.address.trim().length < 8) e.address = "Enter the full delivery address.";
  if (!Number.isFinite(input.shipping_fee) || input.shipping_fee < 0) e.shipping_fee = "Check the delivery charge.";
  if (!Number.isFinite(input.discount) || input.discount < 0) e.discount = "Check the discount.";
  if (!input.reason.trim()) e.reason = "Say why it changed, it's kept on the order.";
  const subtotal = input.items.reduce((s, i) => s + i.unit_price * i.quantity, 0);
  if (input.discount > subtotal + input.shipping_fee) e.discount = "Discount can't be more than the order.";
  if (Object.keys(e).length) return { success: false, error: "Please fix the highlighted fields.", fieldErrors: e };

  const { supabase, uid } = await staff();
  if (!uid) return EXPIRED;
  const o = await loadOrder(supabase, id);
  if (!o) return { success: false, error: "Order not found." };
  if (!EDITABLE.includes(o.status as OrderStatus)) return { success: false, error: "Orders can only be edited before packing starts." };
  const wasConfirmed = o.status === "confirmed";

  if (wasConfirmed) {
    const { error } = await supabase.rpc("release_order_stock", { p_order_id: id });
    if (error) return { success: false, error: `Couldn't free the reserved stock: ${error.message}` };
  }
  const cost = await unitCosts(supabase, input.items.map((i) => i.variant_id));
  const { error: delErr } = await supabase.from("order_items").delete().eq("order_id", id);
  if (delErr) return { success: false, error: delErr.message };
  const { error: insErr } = await supabase
    .from("order_items")
    .insert(input.items.map((i) => ({ order_id: id, variant_id: i.variant_id, quantity: i.quantity, unit_price: i.unit_price, unit_cost_at_sale: cost(i.variant_id) })));
  if (insErr) return { success: false, error: insErr.message };

  const total = Math.max(0, subtotal + input.shipping_fee - input.discount);
  await supabase
    .from("orders")
    .update({ subtotal, shipping_fee: input.shipping_fee, discount: input.discount, total, shipping_address: input.address.trim(), delivery_zone: input.delivery_zone || null, updated_at: new Date().toISOString() })
    .eq("id", id);

  let note = "";
  if (wasConfirmed) {
    const { error } = await supabase.rpc("confirm_order_stock", { p_order_id: id });
    if (error) {
      await supabase.from("orders").update({ status: "pending" }).eq("id", id);
      note = ` Moved back to pending, ${await friendlyStockError(supabase, error.message)}`;
    }
  }
  await log(supabase, id, "edit", `Order edited · total ৳${Math.round(total).toLocaleString("en-IN")}`, `${input.reason.trim()}${note}`);
  refresh(id);
  return note ? { success: false, error: `Saved, but${note}` } : { success: true, id };
}

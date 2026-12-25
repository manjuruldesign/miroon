"use server";

import { revalidatePath } from "next/cache";
import { rpcClient, settleFromGateway } from "@/lib/payments/process";
import { gatewaySecret, initSession, queryTransaction, refundStatus, requestRefund, secretHash, sslConfig } from "@/lib/payments/sslcommerz";

type Result<T = undefined> = { ok: true; data?: T } | { ok: false; error: string };

function refreshOrder(orderId?: string) {
  revalidatePath("/admin/orders");
  if (orderId) revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/finance", "layout");
}

/** Opens an SSLCommerz session for an order the signed-in customer owns (or staff, for a payment link). */
export async function startOnlinePayment(orderId: string): Promise<Result<{ url: string }>> {
  const secret = gatewaySecret();
  if (!secret) return { ok: false, error: "Online payment isn't available yet. Please choose cash on delivery." };
  const { supabase, rpc } = await rpcClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "Please log in to pay for your order." };

  const { data, error } = await rpc("payment_begin", { p_secret: secret, p_order: orderId, p_mode: sslConfig().mode });
  if (error) return { ok: false, error: error.message.includes("isn't connected") ? "Online payment isn't available right now. Please try again later." : error.message };
  const b = data as { tran_id: string; amount: number; order_no: number; name: string; phone: string; email: string; address: string; items: number; product_names: string | null };

  const s = await initSession({
    tranId: b.tran_id,
    amount: Number(b.amount),
    orderId,
    orderNo: b.order_no,
    name: b.name,
    email: b.email,
    phone: b.phone,
    address: b.address,
    items: Number(b.items),
    productNames: b.product_names ?? "",
  });
  await rpc("payment_session", { p_secret: secret, p_tran_id: b.tran_id, p_session_key: s.ok ? s.sessionKey : "", p_error: s.ok ? "" : s.error });
  if (!s.ok) return { ok: false, error: `We couldn't open the payment page: ${s.error}` };
  return { ok: true, data: { url: s.url } };
}

async function requireOwner() {
  const { supabase, rpc } = await rpcClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: "Your session expired. Sign in again." } as const;
  const { data: ok } = await supabase.rpc("is_admin");
  if (!ok) return { error: "Only the owner can manage online payments." } as const;
  return { supabase, rpc } as const;
}

/** Links this server's SSLCommerz credentials to the database so callbacks are accepted. */
export async function connectGateway(): Promise<Result> {
  const o = await requireOwner();
  if ("error" in o) return { ok: false, error: o.error! };
  const c = sslConfig();
  const secret = gatewaySecret();
  if (!secret) return { ok: false, error: "Add SSLCOMMERZ_STORE_ID and SSLCOMMERZ_STORE_PASSWORD in Vercel first, then redeploy." };
  const { error } = await o.rpc("payment_link_gateway", { p_hash: secretHash(secret), p_mode: c.mode, p_store_id: c.storeId });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/settings/payments");
  return { ok: true };
}

/** Checks the credentials against SSLCommerz without charging anything. */
export async function testGateway(): Promise<Result<{ message: string }>> {
  const o = await requireOwner();
  if ("error" in o) return { ok: false, error: o.error! };
  if (!sslConfig().configured) return { ok: false, error: "No SSLCommerz credentials on the server yet." };
  try {
    const q = await queryTransaction(`MIROON-TEST-${Date.now()}`);
    if (q.connected) return { ok: true, data: { message: "SSLCommerz accepted the store ID and password." } };
    return { ok: false, error: `SSLCommerz refused the credentials${q.raw.APIConnect ? ` (${String(q.raw.APIConnect)})` : ""}. Check the store ID, password and mode.` };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't reach SSLCommerz." };
  }
}

/** Asks SSLCommerz for the latest result of an attempt and applies it. */
export async function recheckPayment(paymentId: string): Promise<Result<{ status: string }>> {
  const { supabase } = await rpcClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { ok: false, error: "Your session expired. Sign in again." };
  const { data: staff } = await supabase.rpc("is_staff");
  if (!staff) return { ok: false, error: "Only staff can check payments." };
  const { data: p } = await supabase.from("payment_transactions").select("tran_id, order_id").eq("id", paymentId).maybeSingle();
  if (!p) return { ok: false, error: "Payment not found." };
  const r = await settleFromGateway(p.tran_id, "recheck");
  refreshOrder(p.order_id);
  return r.ok ? { ok: true, data: { status: r.status ?? "" } } : { ok: false, error: r.error ?? "Couldn't check the payment." };
}

export async function reviewPayment(paymentId: string, approve: boolean, note: string): Promise<Result> {
  const o = await requireOwner();
  if ("error" in o) return { ok: false, error: o.error! };
  if (!approve && !note.trim()) return { ok: false, error: "Say why you're rejecting it." };
  const { data: p } = await o.supabase.from("payment_transactions").select("order_id").eq("id", paymentId).maybeSingle();
  const { error } = await o.rpc("payment_review", { p_payment: paymentId, p_approve: approve, p_note: note.trim() });
  if (error) return { ok: false, error: error.message };
  refreshOrder(p?.order_id);
  return { ok: true };
}

/** Sends a refund through SSLCommerz, then records it on the order (which posts the ledger). */
export async function refundOnlinePayment(paymentId: string, amount: number, remarks: string): Promise<Result> {
  const o = await requireOwner();
  if ("error" in o) return { ok: false, error: o.error! };
  if (!Number.isFinite(amount) || amount <= 0) return { ok: false, error: "Enter the amount to refund." };
  const { data: p } = await o.supabase.from("payment_transactions").select("id, order_id, tran_id, bank_tran_id, status, paid_amount, amount, refunded_amount").eq("id", paymentId).maybeSingle();
  if (!p || p.status !== "paid") return { ok: false, error: "Only paid online payments can be refunded." };
  if (!p.bank_tran_id) return { ok: false, error: "This payment has no bank reference from SSLCommerz yet. Re-check it first." };
  const left = Number(p.paid_amount ?? p.amount) - Number(p.refunded_amount);
  if (amount > left + 0.001) return { ok: false, error: `You can refund up to ৳${left.toLocaleString("en-IN")}.` };

  let res: { ok: boolean; refRef: string; error: string };
  try {
    res = await requestRefund({ bankTranId: p.bank_tran_id, amount, remarks, refId: `${p.tran_id}-R${Date.now().toString(36)}`.slice(0, 50) });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't reach SSLCommerz." };
  }
  const { error } = await o.rpc("payment_record_refund", { p_payment: paymentId, p_amount: amount, p_remarks: remarks, p_ref: res.refRef, p_ok: res.ok, p_error: res.error });
  refreshOrder(p.order_id);
  if (error) return { ok: false, error: error.message };
  if (!res.ok) return { ok: false, error: `SSLCommerz refused the refund: ${res.error}` };
  return { ok: true };
}

export async function checkRefund(refundId: string): Promise<Result<{ status: string }>> {
  const o = await requireOwner();
  if ("error" in o) return { ok: false, error: o.error! };
  const { data: r } = await o.supabase.from("payment_refunds").select("refund_ref_id, payment_transactions(order_id)").eq("id", refundId).maybeSingle();
  if (!r?.refund_ref_id) return { ok: false, error: "No SSLCommerz refund reference to check." };
  try {
    const s = await refundStatus(r.refund_ref_id);
    if (!s.status) return { ok: false, error: `SSLCommerz said: ${s.note || "no status"}` };
    const { error } = await o.rpc("payment_refund_status", { p_refund: refundId, p_status: s.status, p_note: s.note });
    if (error) return { ok: false, error: error.message };
    const pt = r.payment_transactions as { order_id: string } | { order_id: string }[] | null;
    refreshOrder((Array.isArray(pt) ? pt[0] : pt)?.order_id);
    return { ok: true, data: { status: s.status } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't reach SSLCommerz." };
  }
}

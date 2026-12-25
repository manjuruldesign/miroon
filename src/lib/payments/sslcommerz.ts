import "server-only";
import { createHash } from "node:crypto";

/**
 * SSLCommerz API v4 client. Every call runs on our server: the store password never reaches the browser.
 *
 * Environment (set in Vercel, never in the database):
 *   SSLCOMMERZ_STORE_ID, SSLCOMMERZ_STORE_PASSWORD  credentials from SSLCommerz
 *   SSLCOMMERZ_MODE                                 "sandbox" (default) or "live"
 *   NEXT_PUBLIC_SITE_URL                            optional, defaults to https://miroon.example.com (callback URLs)
 */
export type SslMode = "sandbox" | "live";

export function sslConfig() {
  const storeId = process.env.SSLCOMMERZ_STORE_ID?.trim() ?? "";
  const password = process.env.SSLCOMMERZ_STORE_PASSWORD?.trim() ?? "";
  const mode: SslMode = process.env.SSLCOMMERZ_MODE?.trim().toLowerCase() === "live" ? "live" : "sandbox";
  const host = mode === "live" ? "https://securepay.sslcommerz.com" : "https://sandbox.sslcommerz.com";
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://miroon.example.com").replace(/\/+$/, "");
  return { storeId, password, mode, host, siteUrl, configured: !!storeId && !!password };
}

export const callbackUrls = (siteUrl: string) => ({
  ipn: `${siteUrl}/api/payments/sslcommerz/ipn`,
  success: `${siteUrl}/api/payments/sslcommerz/return?result=success`,
  fail: `${siteUrl}/api/payments/sslcommerz/return?result=fail`,
  cancel: `${siteUrl}/api/payments/sslcommerz/return?result=cancel`,
});

const sha256 = (s: string) => createHash("sha256").update(s, "utf8").digest("hex");
const md5 = (s: string) => createHash("md5").update(s, "utf8").digest("hex");

/** Shared secret our server presents to the payment functions in the database. Changes if the credentials or mode change. */
export function gatewaySecret(): string | null {
  const c = sslConfig();
  return c.configured ? sha256(`miroon-payments:${c.mode}:${c.storeId}:${c.password}`) : null;
}
export const secretHash = (secret: string) => sha256(secret);

async function call(url: string, init?: RequestInit): Promise<Record<string, unknown>> {
  const res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(20000) });
  const text = await res.text();
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(`SSLCommerz replied with HTTP ${res.status}`);
  }
}

export interface SessionInput {
  tranId: string;
  amount: number;
  orderId: string;
  orderNo: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  items: number;
  productNames: string;
}

/** Splits our one-line address ("house, area, district, postcode") into what SSLCommerz asks for. */
function addressParts(address: string) {
  const parts = address.split(",").map((s) => s.trim()).filter(Boolean);
  const post = parts.length && /^\d{4}$/.test(parts[parts.length - 1]) ? parts.pop()! : "";
  const city = parts.length > 1 ? parts[parts.length - 1] : "Dhaka";
  return { line: address.slice(0, 200) || "Bangladesh", city: city.slice(0, 50), postcode: post || "0000" };
}

/** Opens a hosted payment session. Returns the page to send the customer to. */
export async function initSession(i: SessionInput): Promise<{ ok: true; url: string; sessionKey: string } | { ok: false; error: string }> {
  const c = sslConfig();
  if (!c.configured) return { ok: false, error: "Online payment isn't set up yet." };
  const u = callbackUrls(c.siteUrl);
  const a = addressParts(i.address);
  const body = new URLSearchParams({
    store_id: c.storeId,
    store_passwd: c.password,
    total_amount: i.amount.toFixed(2),
    currency: "BDT",
    tran_id: i.tranId,
    success_url: u.success,
    fail_url: u.fail,
    cancel_url: u.cancel,
    ipn_url: u.ipn,
    emi_option: "0",
    cus_name: i.name.slice(0, 50),
    cus_email: (i.email || "orders@miroon.example.com").slice(0, 50),
    cus_add1: a.line,
    cus_city: a.city,
    cus_postcode: a.postcode,
    cus_country: "Bangladesh",
    cus_phone: (i.phone || "01000000000").slice(0, 20),
    shipping_method: "Courier",
    num_of_item: String(Math.max(1, i.items)),
    ship_name: i.name.slice(0, 50),
    ship_add1: a.line,
    ship_city: a.city,
    ship_postcode: a.postcode,
    ship_country: "Bangladesh",
    product_name: (i.productNames || `MIROON order #${i.orderNo}`).slice(0, 255),
    product_category: "Islamic lifestyle",
    product_profile: "physical-goods",
    value_a: i.orderId,
    value_b: `MQ-${i.orderNo}`,
  });
  try {
    const r = await call(`${c.host}/gwprocess/v4/api.php`, { method: "POST", body, headers: { "Content-Type": "application/x-www-form-urlencoded" } });
    const url = String(r.GatewayPageURL ?? "");
    if (String(r.status).toUpperCase() === "SUCCESS" && url.startsWith("https://")) return { ok: true, url, sessionKey: String(r.sessionkey ?? "") };
    return { ok: false, error: String(r.failedreason || "SSLCommerz couldn't start the payment.") };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't reach SSLCommerz." };
  }
}

/** Order Validation API: the authoritative answer for a payment SSLCommerz says succeeded. */
export async function validatePayment(valId: string) {
  const c = sslConfig();
  const q = new URLSearchParams({ val_id: valId, store_id: c.storeId, store_passwd: c.password, v: "1", format: "json" });
  return call(`${c.host}/validator/api/validationserverAPI.php?${q}`);
}

/** Transaction Query by our tran_id: every attempt SSLCommerz has for it, newest first. */
export async function queryTransaction(tranId: string): Promise<{ connected: boolean; elements: Record<string, unknown>[]; raw: Record<string, unknown> }> {
  const c = sslConfig();
  const q = new URLSearchParams({ tran_id: tranId, store_id: c.storeId, store_passwd: c.password, format: "json" });
  const raw = await call(`${c.host}/validator/api/merchantTransIDvalidationAPI.php?${q}`);
  const elements = Array.isArray(raw.element) ? (raw.element as Record<string, unknown>[]) : [];
  return { connected: String(raw.APIConnect ?? "").toUpperCase() === "DONE", elements, raw };
}

/** Picks the attempt that decides a transaction: a validated one if any, otherwise the latest. */
export function decisiveElement(elements: Record<string, unknown>[]) {
  const ok = elements.find((e) => ["VALID", "VALIDATED"].includes(String(e.status).toUpperCase()));
  return ok ?? elements[0] ?? null;
}

/** Refund API. SSLCommerz only accepts refunds from IP addresses registered on the store. */
export async function requestRefund(i: { bankTranId: string; amount: number; remarks: string; refId: string }) {
  const c = sslConfig();
  const q = new URLSearchParams({
    bank_tran_id: i.bankTranId,
    refund_trans_id: i.refId,
    refe_id: i.refId,
    refund_amount: i.amount.toFixed(2),
    refund_remarks: i.remarks.slice(0, 255) || "Refund",
    store_id: c.storeId,
    store_passwd: c.password,
    v: "1",
    format: "json",
  });
  const r = await call(`${c.host}/validator/api/merchantTransIDvalidationAPI.php?${q}`);
  const status = String(r.status ?? "").toLowerCase();
  const ok = String(r.APIConnect ?? "").toUpperCase() === "DONE" && (status === "success" || status === "processing");
  return { ok, refRef: String(r.refund_ref_id ?? ""), error: ok ? "" : String(r.errorReason || r.status || "SSLCommerz refused the refund.") };
}

export async function refundStatus(refundRefId: string) {
  const c = sslConfig();
  const q = new URLSearchParams({ refund_ref_id: refundRefId, store_id: c.storeId, store_passwd: c.password, format: "json" });
  const r = await call(`${c.host}/validator/api/merchantTransIDvalidationAPI.php?${q}`);
  const s = String(r.status ?? "").toLowerCase();
  return { status: s === "refunded" ? ("refunded" as const) : s === "processing" ? ("processing" as const) : s === "cancelled" || s === "failed" ? ("failed" as const) : null, note: String(r.errorReason ?? r.status ?? "") };
}

/**
 * IPN signature check, as in SSLCommerz's libraries: md5 over the fields named in verify_key plus
 * md5(store password), sorted by name and joined as key=value&…  Used as a first filter only;
 * the Validation API decides.
 */
export function verifySignature(post: Record<string, string>): boolean {
  const c = sslConfig();
  if (!post.verify_sign || !post.verify_key) return false;
  const data: Record<string, string> = {};
  for (const k of post.verify_key.split(",")) data[k] = post[k] ?? "";
  data.store_passwd = md5(c.password);
  const str = Object.keys(data)
    .sort()
    .map((k) => `${k}=${data[k]}`)
    .join("&");
  return md5(str) === post.verify_sign;
}

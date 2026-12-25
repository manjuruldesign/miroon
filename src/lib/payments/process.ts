import "server-only";
import { createClient } from "@/lib/supabase/server";
import { decisiveElement, gatewaySecret, queryTransaction, validatePayment, verifySignature } from "@/lib/payments/sslcommerz";

export type Rpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
export async function rpcClient() {
  const supabase = await createClient();
  return { supabase, rpc: supabase.rpc.bind(supabase) as unknown as Rpc };
}

const KEEP = ["status", "tran_id", "val_id", "amount", "store_amount", "currency", "currency_type", "currency_amount", "bank_tran_id", "card_type", "card_no", "card_brand", "card_issuer", "card_issuer_country", "risk_level", "risk_title", "tran_date", "error", "failedreason"];
const pick = (o: Record<string, unknown>) => Object.fromEntries(KEEP.filter((k) => o[k] !== undefined && o[k] !== null).map((k) => [k, String(o[k])]));

export interface ApplyResult {
  ok: boolean;
  status?: string;
  orderId?: string;
  orderNo?: number;
  error?: string;
}

/**
 * Settles a transaction from what SSLCommerz's own APIs say, never from the posted form alone:
 * a payment with a val_id is checked with the Validation API; anything else with Transaction Query.
 * Safe to run more than once for the same transaction (IPN, browser return and manual re-check).
 */
export async function settleFromGateway(tranId: string, source: "ipn" | "return" | "recheck", post?: Record<string, string>): Promise<ApplyResult> {
  const secret = gatewaySecret();
  if (!secret) return { ok: false, error: "Online payment isn't set up." };
  if (!tranId || tranId.length > 60) return { ok: false, error: "Missing transaction." };
  // The posted form is only a hint: the Validation / Query APIs below decide. A signature mismatch is logged, not trusted either way.
  if (post?.verify_sign && !verifySignature(post)) console.warn(`[sslcommerz] verify_sign mismatch for ${tranId}; relying on the Validation API`);

  let payload: Record<string, string> | null = null;
  try {
    let valId = post?.val_id;
    if (!valId) {
      const q = await queryTransaction(tranId);
      const el = q.connected ? decisiveElement(q.elements) : null;
      if (!el) return { ok: false, error: "SSLCommerz has no record of this payment yet." };
      if (["VALID", "VALIDATED"].includes(String(el.status).toUpperCase()) && el.val_id) valId = String(el.val_id);
      else payload = { ...pick(el), tran_id: tranId };
    }
    if (valId) {
      const v = await validatePayment(valId);
      if (String(v.tran_id ?? "") !== tranId) return { ok: false, error: "Validation doesn't match this transaction." };
      payload = { ...pick(v), tran_id: tranId, val_id: valId };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Couldn't reach SSLCommerz." };
  }
  if (!payload) return { ok: false, error: "Nothing to apply." };

  const { rpc } = await rpcClient();
  const { data, error } = await rpc("payment_apply", { p_secret: secret, p_source: source, p: payload });
  if (error) return { ok: false, error: error.message };
  const r = data as { status: string; order_id: string; order_no: number };
  return { ok: true, status: r.status, orderId: r.order_id, orderNo: r.order_no };
}

import { createClient } from "@/lib/supabase/server";
import { CARD, Pill, bdt, when } from "@/components/admin/orders/ui";
import { CopyPaymentLink, PaymentRowActions, RefundCheckButton } from "@/components/admin/orders/online-payment-actions";
import { sslConfig } from "@/lib/payments/sslcommerz";

type Tone = Parameters<typeof Pill>[0]["tone"];
export const ONLINE_STATUS: Record<string, { label: string; tone: Tone }> = {
  initiated: { label: "Started", tone: "neutral" },
  redirected: { label: "On payment page", tone: "brand" },
  paid: { label: "Paid", tone: "success" },
  risk_review: { label: "Needs review", tone: "warning" },
  amount_mismatch: { label: "Amount mismatch", tone: "warning" },
  failed: { label: "Failed", tone: "error" },
  cancelled: { label: "Cancelled", tone: "neutral" },
  expired: { label: "Expired", tone: "neutral" },
  unattempted: { label: "Not attempted", tone: "neutral" },
  init_failed: { label: "Couldn't start", tone: "error" },
  rejected: { label: "Rejected", tone: "error" },
};

/** Online payment attempts for an order, with re-check, review and refund. */
export async function OnlinePaymentCard({ orderId, paymentMethod, paymentStatus, orderStatus, isOwner }: { orderId: string; paymentMethod: string | null; paymentStatus: string; orderStatus: string; isOwner: boolean }) {
  const supabase = await createClient();
  const { data: rows } = await supabase
    .from("payment_transactions")
    .select("id, tran_id, status, amount, paid_amount, fee, store_amount, card_type, card_no, bank_tran_id, val_id, risk_title, failure_reason, refunded_amount, initiated_at, mode, payment_refunds(id, amount, status, refund_ref_id, error, created_at)")
    .eq("order_id", orderId)
    .order("initiated_at", { ascending: false });
  const list = rows ?? [];
  const canLink = paymentMethod === "online" && !["paid", "refunded"].includes(paymentStatus) && !["cancelled", "returned", "delivered"].includes(orderStatus) && !list.some((r) => ["paid", "risk_review", "amount_mismatch"].includes(r.status));
  if (list.length === 0 && paymentMethod !== "online") return null;

  return (
    <section className={CARD} aria-label="Online payment">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[length:var(--text-lg)] font-medium">Online payment</h2>
        {canLink ? <CopyPaymentLink url={`${sslConfig().siteUrl}/checkout/pay?order=${orderId}`} /> : null}
      </div>
      {list.length === 0 ? (
        <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">Not paid yet. Send the payment link.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-[var(--color-border-default)]">
          {list.map((p) => {
            const s = ONLINE_STATUS[p.status] ?? { label: p.status, tone: "neutral" as Tone };
            const refunds = (p.payment_refunds ?? []) as { id: string; amount: number; status: string; refund_ref_id: string | null; error: string | null; created_at: string }[];
            const refundable = p.status === "paid" ? Number(p.paid_amount ?? p.amount) - Number(p.refunded_amount) : 0;
            return (
              <li key={p.id} className="flex flex-col gap-[var(--spacing-sm)] py-[var(--spacing-md)] first:pt-0 last:pb-0 text-[length:var(--text-sm)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[length:var(--text-xs)]">{p.tran_id}</span>
                  <Pill tone={s.tone}>{s.label}</Pill>
                </div>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-[length:var(--text-xs)]">
                  <dt className="text-[var(--color-text-tertiary)]">Amount</dt>
                  <dd className="text-right">{bdt(Number(p.paid_amount ?? p.amount))}</dd>
                  {p.fee != null ? (
                    <>
                      <dt className="text-[var(--color-text-tertiary)]">SSLCommerz fee</dt>
                      <dd className="text-right">{bdt(Number(p.fee))}</dd>
                    </>
                  ) : null}
                  {p.card_type ? (
                    <>
                      <dt className="text-[var(--color-text-tertiary)]">Paid with</dt>
                      <dd className="text-right">{p.card_type}{p.card_no ? ` · ${p.card_no}` : ""}</dd>
                    </>
                  ) : null}
                  {p.bank_tran_id ? (
                    <>
                      <dt className="text-[var(--color-text-tertiary)]">Bank ref</dt>
                      <dd className="break-all text-right">{p.bank_tran_id}</dd>
                    </>
                  ) : null}
                  <dt className="text-[var(--color-text-tertiary)]">Started</dt>
                  <dd className="text-right">{when(p.initiated_at)}{p.mode === "sandbox" ? " · test" : ""}</dd>
                </dl>
                {p.risk_title ? <p className="text-[length:var(--text-xs)] text-[var(--color-warning-800)]">SSLCommerz: {p.risk_title}</p> : null}
                {p.failure_reason ? <p className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{p.failure_reason}</p> : null}
                {refunds.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 rounded-[var(--radius-lg)] bg-[var(--color-bg-secondary)] px-2 py-1 text-[length:var(--text-xs)]">
                    <span>
                      Refund {bdt(Number(r.amount))} · {r.status === "processing" ? "processing" : r.status === "refunded" ? "completed" : "failed"}
                      {r.error ? ` · ${r.error}` : ""}
                    </span>
                    {isOwner && r.status === "processing" && r.refund_ref_id ? <RefundCheckButton refundId={r.id} /> : null}
                  </div>
                ))}
                <PaymentRowActions paymentId={p.id} status={p.status} isOwner={isOwner} refundable={refundable} />
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

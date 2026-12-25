"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { checkRefund, recheckPayment, refundOnlinePayment, reviewPayment } from "@/lib/payments/actions";

type R = { ok: true } | { ok: false; error: string };

function useRun() {
  const router = useRouter();
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = React.useTransition();
  const run = (fn: () => Promise<R | { ok: true; data?: unknown }>, okText: string) =>
    start(async () => {
      const r = await fn();
      setMsg(r.ok ? { ok: true, text: okText } : { ok: false, text: (r as { error: string }).error });
      if (r.ok) router.refresh();
    });
  return { msg, pending, run };
}

export function PaymentRowActions({
  paymentId,
  status,
  isOwner,
  refundable,
}: {
  paymentId: string;
  status: string;
  isOwner: boolean;
  /** Amount still refundable, when the payment is paid. */
  refundable: number;
}) {
  const { msg, pending, run } = useRun();
  const [note, setNote] = React.useState("");
  const [refundOpen, setRefundOpen] = React.useState(false);
  const [amount, setAmount] = React.useState(String(refundable));
  const [remarks, setRemarks] = React.useState("");
  const review = status === "risk_review" || status === "amount_mismatch";
  const settled = status === "paid" || status === "rejected";

  return (
    <div className="flex flex-col gap-[var(--spacing-md)]">
      <div className="flex flex-wrap gap-[var(--spacing-sm)]">
        {!settled ? (
          <Button type="button" size="xsmall" variant="secondary" disabled={pending} onClick={() => run(() => recheckPayment(paymentId), "Checked with SSLCommerz.")}>
            Re-check with SSLCommerz
          </Button>
        ) : null}
        {isOwner && status === "paid" && refundable > 0 ? (
          <Button type="button" size="xsmall" variant="secondary" disabled={pending} onClick={() => setRefundOpen((v) => !v)}>
            Refund through SSLCommerz
          </Button>
        ) : null}
      </div>

      {isOwner && review ? (
        <div className="flex flex-col gap-[var(--spacing-sm)] rounded-[var(--radius-xl)] bg-[var(--color-warning-50)] p-[var(--spacing-md)]">
          <p className="text-[length:var(--text-xs)] text-[var(--color-warning-800)]">
            {status === "risk_review" ? "SSLCommerz flagged this payment as risky. Check the customer before you approve it." : "The amount paid doesn't match the order total."}
          </p>
          <Input aria-label="Review note" placeholder="Note (required to reject)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
          <div className="flex gap-[var(--spacing-sm)]">
            <Button type="button" size="xsmall" disabled={pending} onClick={() => run(() => reviewPayment(paymentId, true, note), "Payment approved and order marked paid.")}>
              Approve
            </Button>
            <Button type="button" size="xsmall" variant="secondary" disabled={pending} onClick={() => run(() => reviewPayment(paymentId, false, note), "Payment rejected.")}>
              Reject
            </Button>
          </div>
        </div>
      ) : null}

      {refundOpen ? (
        <div className="flex flex-col gap-[var(--spacing-sm)] rounded-[var(--radius-xl)] border border-[var(--color-border-default)] p-[var(--spacing-md)]">
          <Input label="Refund amount (৳)" type="number" min={1} max={refundable} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} hint={`Up to ৳${refundable.toLocaleString("en-IN")}`} />
          <Input label="Reason" value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={255} />
          <Button
            type="button"
            size="xsmall"
            className="w-fit"
            disabled={pending}
            onClick={() => run(() => refundOnlinePayment(paymentId, Number(amount), remarks), "Refund sent to SSLCommerz. It usually reaches the customer in 7–10 working days.")}
          >
            Send refund
          </Button>
        </div>
      ) : null}
      {msg ? <Alert status={msg.ok ? "success" : "error"} size="small" title={msg.text} /> : null}
    </div>
  );
}

export function RefundCheckButton({ refundId }: { refundId: string }) {
  const { msg, pending, run } = useRun();
  return (
    <span className="flex flex-col items-end gap-1">
      <Button type="button" size="xsmall" variant="tertiary" disabled={pending} onClick={() => run(() => checkRefund(refundId), "Refund status updated.")}>
        Check status
      </Button>
      {msg && !msg.ok ? <span className="text-[length:var(--text-xs)] text-[var(--color-error-500)]">{msg.text}</span> : null}
    </span>
  );
}

export function CopyPaymentLink({ url }: { url: string }) {
  const [done, setDone] = React.useState(false);
  return (
    <Button
      type="button"
      size="xsmall"
      variant="secondary"
      onClick={() => {
        void navigator.clipboard?.writeText(url);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? "Link copied" : "Copy payment link"}
    </Button>
  );
}

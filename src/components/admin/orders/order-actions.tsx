"use client";

import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { XClose } from "@/components/ui/x-close";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { addOrderNote, bookCourier, changeOrderStatus, recordRefund, setFulfillment, setPaymentStatus } from "@/lib/orders/actions";
import {
  CANCEL_REASONS,
  COURIERS,
  EDITABLE,
  RETURN_REASONS,
  type FulfillmentStatus,
  type OrderStatus,
  type PaymentStatus,
  type ShipmentStatus,
} from "@/lib/orders/types";

type Dialog = null | "confirm" | "cancel" | "refund" | "return" | "courier" | "deliver" | "ship";

interface Props {
  id: string;
  label: string;
  status: OrderStatus;
  payment: PaymentStatus;
  paymentMethod: string | null;
  fulfillment: FulfillmentStatus;
  shipment: ShipmentStatus;
  total: number;
  customerName: string | null;
  courier: string | null;
  tracking: string | null;
  stockShort: { name: string; need: number; have: number }[];
}

function Modal({ title, children, onClose, footer }: { title: string; children: React.ReactNode; onClose: () => void; footer: React.ReactNode }) {
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-[520px] flex-col gap-[var(--spacing-lg)] overflow-y-auto rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[length:var(--text-lg)] font-medium">{title}</h2>
          <XClose onClick={onClose} />
        </div>
        {children}
        <div className="flex justify-end gap-2">{footer}</div>
      </div>
    </div>
  );
}

const bdt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

export function OrderActionBar(p: Props) {
  const router = useRouter();
  const [dialog, setDialog] = React.useState<Dialog>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();
  const [reason, setReason] = React.useState("");
  const [detail, setDetail] = React.useState("");
  const [restock, setRestock] = React.useState(true);
  const [cod, setCod] = React.useState(true);
  const [refund, setRefund] = React.useState({ amount: String(p.total), method: "bKash", note: "" });
  const [courier, setCourier] = React.useState({ name: p.courier ?? "Steadfast", tracking: p.tracking ?? "" });

  const open = (d: Dialog) => {
    setError(null);
    setReason("");
    setDetail("");
    setDialog(d);
  };
  const run = (fn: () => Promise<{ success: boolean; error?: string }>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (!res.success) return setError((res as { error: string }).error);
      setDialog(null);
      router.refresh();
    });

  const primary: React.ReactNode =
    p.status === "pending" ? (
      <Button type="button" onClick={() => open("confirm")}>Confirm order</Button>
    ) : p.status === "confirmed" ? (
      <Button type="button" disabled={pending} onClick={() => run(() => setFulfillment(p.id, "packing"))}>Start packing</Button>
    ) : p.status === "processing" && p.fulfillment === "packing" ? (
      <Button type="button" disabled={pending} onClick={() => run(() => setFulfillment(p.id, "packed"))}>Mark packed</Button>
    ) : p.status === "processing" && p.shipment === "not_booked" ? (
      <Button type="button" onClick={() => open("courier")}>Book courier</Button>
    ) : p.status === "processing" ? (
      <Button type="button" onClick={() => open("ship")}>Hand over to courier</Button>
    ) : p.status === "shipped" ? (
      <Button type="button" onClick={() => open("deliver")}>Mark delivered</Button>
    ) : ["cancelled", "returned"].includes(p.status) && ["paid", "partial"].includes(p.payment) ? (
      <Button type="button" onClick={() => open("refund")}>Record refund</Button>
    ) : null;

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Link href={`/admin/orders/${p.id}/invoice`} target="_blank" className={buttonVariants({ variant: "secondary" })}>Print invoice</Link>
        {EDITABLE.includes(p.status) && <Link href={`/admin/orders/${p.id}/edit`} className={buttonVariants({ variant: "secondary" })}>Edit order</Link>}
        {["pending", "confirmed", "processing"].includes(p.status) && <Button type="button" variant="secondary" onClick={() => open("cancel")}>Cancel order</Button>}
        {["shipped", "delivered"].includes(p.status) && <Button type="button" variant="secondary" onClick={() => open("return")}>Record return</Button>}
        {p.status !== "pending" && ["unpaid", "pending", "failed"].includes(p.payment) && !["cancelled", "returned"].includes(p.status) && (
          <Button type="button" variant="secondary" disabled={pending} onClick={() => run(() => setPaymentStatus(p.id, "paid"))}>Mark paid</Button>
        )}
        {primary}
      </div>
      {error && !dialog && <p role="alert" className="w-full text-right text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}

      {dialog === "confirm" && (
        <Modal
          title={p.stockShort.length ? `${p.stockShort[0].name} is short on stock` : `Confirm order ${p.label}?`}
          onClose={() => setDialog(null)}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDialog(null)}>Back</Button>
              {p.stockShort.length ? (
                <Link href={`/admin/orders/${p.id}/edit`} className={buttonVariants({})}>Edit items</Link>
              ) : (
                <Button type="button" disabled={pending} onClick={() => run(() => changeOrderStatus(p.id, "confirmed"))}>{pending ? "Confirming…" : "Confirm order"}</Button>
              )}
            </>
          }
        >
          {p.stockShort.length ? (
            <div className="flex flex-col gap-2 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
              <p>The order can&apos;t be confirmed until every item is in stock:</p>
              <ul className="list-disc pl-5">{p.stockShort.map((s) => <li key={s.name}>{s.name}: {s.have} on hand, {s.need} ordered</li>)}</ul>
              <p>Receive stock in Inventory, replace or remove the item, or keep the order pending.</p>
            </div>
          ) : (
            <ul className="list-disc space-y-1 pl-5 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
              <li>Stock is reserved for every item (oldest batches first).</li>
              <li>Call {p.customerName ?? "the customer"} first if you haven&apos;t — most fake orders are caught here.</li>
              <li>{p.paymentMethod === "cod" ? `Cash on delivery · ${bdt(p.total)} to collect.` : `Paid by ${p.paymentMethod ?? "—"}: check the money has arrived.`}</li>
            </ul>
          )}
          {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
        </Modal>
      )}

      {dialog === "cancel" && (
        <Modal
          title={`Cancel order ${p.label}?`}
          onClose={() => setDialog(null)}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDialog(null)}>Keep order</Button>
              <Button type="button" variant="destructive" disabled={pending || !reason} onClick={() => run(() => changeOrderStatus(p.id, "cancelled", { reason, detail }))}>{pending ? "Cancelling…" : "Cancel order"}</Button>
            </>
          }
        >
          <Select label="Reason" value={reason} placeholder="Choose a reason" onChange={(e) => setReason(e.target.value)} options={CANCEL_REASONS.map((r) => ({ value: r, label: r }))} />
          <Textarea label="Details (optional)" rows={2} value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={500} />
          <ul className="list-disc space-y-1 pl-5 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            {p.status !== "pending" && <li>Reserved stock goes back to inventory.</li>}
            {["paid", "partial"].includes(p.payment) && <li>The customer has paid {bdt(p.total)} — record the refund after you send it.</li>}
            {p.shipment === "booked" && <li>Cancel the courier booking with {p.courier} too.</li>}
          </ul>
          {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
        </Modal>
      )}

      {dialog === "return" && (
        <Modal
          title={`Record a return for ${p.label}`}
          onClose={() => setDialog(null)}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDialog(null)}>Back</Button>
              <Button type="button" disabled={pending || !reason} onClick={() => run(() => changeOrderStatus(p.id, "returned", { reason, detail, restock }))}>{pending ? "Saving…" : "Mark returned"}</Button>
            </>
          }
        >
          <Select label="Why did it come back?" value={reason} placeholder="Choose a reason" onChange={(e) => setReason(e.target.value)} options={RETURN_REASONS.map((r) => ({ value: r, label: r }))} />
          <Textarea label="Details (optional)" rows={2} value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={500} />
          <label className="flex items-start gap-2 text-[length:var(--text-sm)]">
            <Checkbox checked={restock} onChange={(e) => setRestock(e.target.checked)} className="mt-0.5" />
            <span>Items are in sellable condition — put them back in stock<span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Untick for damaged items; they stay written off.</span></span>
          </label>
          {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
        </Modal>
      )}

      {dialog === "refund" && (
        <Modal
          title={`Refund ${p.customerName ?? "the customer"}`}
          onClose={() => setDialog(null)}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDialog(null)}>Back</Button>
              <Button type="button" disabled={pending} onClick={() => run(() => recordRefund(p.id, Number(refund.amount), refund.method, refund.note))}>{pending ? "Saving…" : "Record refund"}</Button>
            </>
          }
        >
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Send the money first (bKash, Nagad or bank), then record it here. Nothing is sent from the admin.</p>
          <div className="grid grid-cols-2 gap-[var(--spacing-md)]">
            <Input label="Amount (৳)" type="number" min={1} max={p.total} value={refund.amount} onChange={(e) => setRefund({ ...refund, amount: e.target.value })} />
            <Select label="Sent by" value={refund.method} onChange={(e) => setRefund({ ...refund, method: e.target.value })} options={["bKash", "Nagad", "Bank transfer", "Cash"].map((m) => ({ value: m, label: m }))} />
          </div>
          <Input label="Reference (optional)" value={refund.note} placeholder="e.g. bKash TrxID" onChange={(e) => setRefund({ ...refund, note: e.target.value })} maxLength={200} />
          {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
        </Modal>
      )}

      {dialog === "courier" && (
        <Modal
          title="Book courier"
          onClose={() => setDialog(null)}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDialog(null)}>Back</Button>
              <Button type="button" disabled={pending} onClick={() => run(() => bookCourier(p.id, courier.name, courier.tracking))}>{pending ? "Saving…" : "Save booking"}</Button>
            </>
          }
        >
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Courier APIs aren&apos;t connected yet — book in the courier&apos;s own panel, then add the consignment ID here.</p>
          <Select label="Courier" value={courier.name} onChange={(e) => setCourier({ ...courier, name: e.target.value })} options={COURIERS.map((c) => ({ value: c, label: c }))} />
          <Input label="Tracking / consignment ID" value={courier.tracking} onChange={(e) => setCourier({ ...courier, tracking: e.target.value })} maxLength={60} />
          {p.paymentMethod === "cod" && p.payment !== "paid" && <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">COD amount to collect: <strong>{bdt(p.total)}</strong></p>}
          {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
        </Modal>
      )}

      {dialog === "ship" && (
        <Modal
          title="Handed over to the courier?"
          onClose={() => setDialog(null)}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDialog(null)}>Back</Button>
              <Button type="button" disabled={pending} onClick={() => run(() => changeOrderStatus(p.id, "shipped"))}>Mark shipped</Button>
            </>
          }
        >
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{p.courier ? `${p.courier}${p.tracking ? ` · ${p.tracking}` : ""}` : "No courier recorded."} The order can&apos;t be edited or cancelled after this — only returned.</p>
          {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
        </Modal>
      )}

      {dialog === "deliver" && (
        <Modal
          title={`Mark ${p.label} delivered?`}
          onClose={() => setDialog(null)}
          footer={
            <>
              <Button type="button" variant="secondary" onClick={() => setDialog(null)}>Back</Button>
              <Button type="button" disabled={pending} onClick={() => run(() => changeOrderStatus(p.id, "delivered", { codCollected: cod }))}>Mark delivered</Button>
            </>
          }
        >
          {p.paymentMethod === "cod" && p.payment !== "paid" ? (
            <label className="flex items-start gap-2 text-[length:var(--text-sm)]">
              <Checkbox checked={cod} onChange={(e) => setCod(e.target.checked)} className="mt-0.5" />
              <span>The courier collected {bdt(p.total)} cash — mark the order paid<span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Untick if the courier hasn&apos;t settled yet; mark paid later.</span></span>
            </label>
          ) : (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">The customer can now write a verified review of these items.</p>
          )}
          {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
        </Modal>
      )}
    </>
  );
}

export function OrderNoteBox({ id }: { id: string }) {
  const router = useRouter();
  const [text, setText] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && text.trim() && (e.preventDefault(), start(async () => { const r = await addOrderNote(id, text); if (!r.success) setError(r.error); else { setText(""); router.refresh(); } }))}
          placeholder="Write a note for the team…"
          maxLength={1000}
          aria-label="Internal note"
          className="h-12 flex-1 rounded-full border border-[var(--color-border-default)] px-5 text-[length:var(--text-sm)] outline-none focus:border-[var(--color-brand-500)]"
        />
        <Button type="button" size="small" variant="secondary" disabled={!text.trim() || pending} onClick={() => start(async () => { const r = await addOrderNote(id, text); if (!r.success) setError(r.error); else { setText(""); router.refresh(); } })}>Add</Button>
      </div>
      {error && <p role="alert" className="text-[length:var(--text-xs)] text-[var(--color-error-500)]">{error}</p>}
    </div>
  );
}

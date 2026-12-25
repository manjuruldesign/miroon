"use client";

import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import { ProductThumb } from "@/components/admin/product-thumb";
import { useRouter } from "next/navigation";
import { More, TickCircle } from "@/lib/iconsax";
import { Button } from "@/components/ui/button";
import { bulkConfirm } from "@/lib/orders/actions";
import { FULFILLMENT_STATUS, ORDER_STATUS, PAYMENT_STATUS, orderNumber } from "@/lib/orders/types";
import type { OrderListRow } from "@/lib/orders/queries";
import { Pill, bdt } from "@/components/admin/orders/ui";
import { cn } from "@/lib/cn";

export function OrdersTable({ rows }: { rows: OrderListRow[] }) {
  const router = useRouter();
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [confirming, setConfirming] = React.useState(false);
  const [result, setResult] = React.useState<{ confirmed: number; failed: { id: string; label: string; error: string }[] } | null>(null);
  const [menu, setMenu] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();

  const pendingSelected = rows.filter((r) => selected.has(r.id) && r.status === "pending");
  const allOnPage = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const toggle = (id: string) => setSelected((s) => {
    const n = new Set(s);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  React.useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [menu]);

  const run = () =>
    start(async () => {
      const res = await bulkConfirm(pendingSelected.map((r) => r.id));
      setConfirming(false);
      setResult(res);
      setSelected(new Set());
      router.refresh();
    });

  return (
    <>
      {result && (
        <div role="status" className={cn("flex items-start justify-between gap-3 rounded-[var(--radius-2xl)] px-4 py-3 text-[length:var(--text-sm)]", result.failed.length ? "bg-[var(--color-warning-50)] text-[var(--color-warning-800)]" : "bg-[var(--color-success-50)] text-[var(--color-success-800)]")}>
          <div>
            <p className="font-medium">{result.confirmed} order{result.confirmed === 1 ? "" : "s"} confirmed{result.failed.length ? `, ${result.failed.length} still pending` : ""}</p>
            {result.failed.map((f) => (
              <p key={f.id} className="text-[length:var(--text-xs)]">
                <Link href={`/admin/orders/${f.id}`} className="font-medium underline">{f.label}</Link> · {f.error}
              </p>
            ))}
          </div>
          <button type="button" onClick={() => setResult(null)} className="text-[length:var(--text-xs)] font-medium">Dismiss</button>
        </div>
      )}

      {selected.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-2xl)] bg-[#181b25] px-4 py-2.5 text-white">
          <span className="text-[length:var(--text-sm)]">{selected.size} selected{pendingSelected.length !== selected.size ? ` · ${pendingSelected.length} pending` : ""}</span>
          <span className="flex gap-2">
            <button type="button" onClick={() => setSelected(new Set())} className="h-12 whitespace-nowrap rounded-full px-4 text-[length:var(--text-sm)] hover:bg-white/10">Clear</button>
            <a href={`/admin/orders/export?ids=${[...selected].join(",")}`} download className="inline-flex h-12 whitespace-nowrap items-center rounded-full px-4 text-[length:var(--text-sm)] hover:bg-white/10">Export selected</a>
            <button type="button" disabled={!pendingSelected.length} onClick={() => setConfirming(true)} className="h-12 whitespace-nowrap rounded-full bg-white px-5 text-[length:var(--text-sm)] font-medium text-[#181b25] disabled:opacity-40">
              Confirm {pendingSelected.length || ""} pending
            </button>
          </span>
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-left">
          <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
            <tr>
              <th className="w-10 pl-[var(--spacing-xl)]">
                <Checkbox aria-label="Select all on this page" checked={allOnPage} indeterminate={!allOnPage && rows.some((r) => selected.has(r.id))} onChange={() => setSelected(allOnPage ? new Set() : new Set(rows.map((r) => r.id)))} />
              </th>
              <th className="px-3 py-3 font-medium">Order</th>
              <th className="px-3 py-3 font-medium">Date</th>
              <th className="px-3 py-3 font-medium">Customer</th>
              <th className="px-3 py-3 text-right font-medium">Items</th>
              <th className="px-3 py-3 text-right font-medium">Total</th>
              <th className="px-3 py-3 font-medium">Payment</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-3 py-3 font-medium">Fulfilment</th>
              <th className="w-12 pr-[var(--spacing-xl)]" />
            </tr>
          </thead>
          <tbody className="text-[length:var(--text-sm)]">
            {rows.map((r) => (
              <tr key={r.id} className={cn("border-t border-[var(--color-border-default)] hover:bg-[var(--color-bg-secondary)]", selected.has(r.id) && "bg-[var(--color-brand-50)]/50")}>
                <td className="pl-[var(--spacing-xl)]">
                  <Checkbox aria-label={`Select ${orderNumber(r.orderNo, r.id)}`} checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
                </td>
                <td className="px-3 py-3">
                  <Link href={`/admin/orders/${r.id}`} className="flex items-center gap-3 font-medium hover:text-[var(--color-brand-text)]">
                    <ProductThumb src={r.imageUrl} />
                    #{orderNumber(r.orderNo, r.id)}
                  </Link>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-[var(--color-text-secondary)]">
                  {new Date(r.placedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </td>
                <td className="px-3 py-3">
                  {r.customerId ? (
                    <Link href={`/admin/customers/${r.customerId}`} className="font-medium hover:text-[var(--color-brand-text)]">{r.customerName ?? "Customer"}</Link>
                  ) : (
                    <span className="font-medium">{r.customerName ?? "Guest"}</span>
                  )}
                </td>
                <td className="px-3 py-3 text-right">{r.itemCount}</td>
                <td className="px-3 py-3 text-right font-medium">{bdt(r.total)}</td>
                <td className="px-3 py-3">
                  <Pill tone={PAYMENT_STATUS[r.paymentStatus].tone}>{PAYMENT_STATUS[r.paymentStatus].label}</Pill>
                </td>
                <td className="px-3 py-3"><Pill tone={ORDER_STATUS[r.status].tone} dot>{ORDER_STATUS[r.status].label}</Pill></td>
                <td className="px-3 py-3"><Pill tone={FULFILLMENT_STATUS[r.fulfillmentStatus].tone}>{FULFILLMENT_STATUS[r.fulfillmentStatus].label}</Pill></td>
                <td className="relative pr-[var(--spacing-xl)] text-right">
                  <button type="button" aria-label={`Actions for ${orderNumber(r.orderNo, r.id)}`} onClick={(e) => { e.stopPropagation(); setMenu(menu === r.id ? null : r.id); }} className="flex size-8 items-center justify-center rounded-full hover:bg-[var(--color-bg-secondary)]">
                    <More size={18} color="currentColor" />
                  </button>
                  {menu === r.id && (
                    <div className="absolute right-[var(--spacing-xl)] top-11 z-20 w-48 rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] p-1 text-left shadow-lg">
                      <Link href={`/admin/orders/${r.id}`} className="block rounded-[var(--radius-xl)] px-3 py-2 hover:bg-[var(--color-bg-secondary)]">Open order</Link>
                      <Link href={`/admin/orders/${r.id}/invoice`} target="_blank" className="block rounded-[var(--radius-xl)] px-3 py-2 hover:bg-[var(--color-bg-secondary)]">Print invoice</Link>
                      {["pending", "confirmed"].includes(r.status) && <Link href={`/admin/orders/${r.id}/edit`} className="block rounded-[var(--radius-xl)] px-3 py-2 hover:bg-[var(--color-bg-secondary)]">Edit order</Link>}
                      {r.customerId && <Link href={`/admin/customers/${r.customerId}`} className="block rounded-[var(--radius-xl)] px-3 py-2 hover:bg-[var(--color-bg-secondary)]">View customer</Link>}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => setConfirming(false)}>
          <div role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="flex w-full max-w-[520px] flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]">
            <h2 className="text-[length:var(--text-lg)] font-medium">Confirm {pendingSelected.length} order{pendingSelected.length === 1 ? "" : "s"}?</h2>
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
              Stock is reserved for each order. Any order without enough stock stays pending and is listed afterwards with the reason.
            </p>
            <ul className="max-h-48 overflow-y-auto rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] p-3 text-[length:var(--text-sm)]">
              {pendingSelected.map((r) => (
                <li key={r.id} className="flex justify-between py-1">
                  <span>#{orderNumber(r.orderNo, r.id)} · {r.customerName ?? "Guest"}</span>
                  <span className="font-medium">{bdt(r.total)}</span>
                </li>
              ))}
            </ul>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setConfirming(false)}>Cancel</Button>
              <Button type="button" disabled={pending} onClick={run}>
                <TickCircle size={18} color="currentColor" /> {pending ? "Confirming…" : "Confirm orders"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

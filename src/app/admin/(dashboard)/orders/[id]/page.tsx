import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderDetail } from "@/lib/orders/queries";
import {
  CHANNEL_LABEL,
  FULFILLMENT_STATUS,
  ORDER_STATUS,
  PAYMENT_METHOD_LABEL,
  PAYMENT_STATUS,
  SHIPMENT_STATUS,
  orderNumber,
} from "@/lib/orders/types";
import { CARD, Pill, bdt, when } from "@/components/admin/orders/ui";
import { OrderActionBar, OrderNoteBox } from "@/components/admin/orders/order-actions";
import { OnlinePaymentCard } from "@/components/admin/orders/online-payment-card";
import { getAdminMe } from "@/lib/settings/admin";
import { getPrintDetails } from "@/lib/orders/print-details";
import { PrintDetailsCard } from "@/components/admin/orders/print-details-card";
import { getGiftDetails } from "@/lib/orders/gift-details";
import { GiftDetailsCard } from "@/components/admin/orders/gift-details-card";

export const dynamic = "force-dynamic";

const STEPS = [
  { key: "placed", label: "Placed" },
  { key: "confirmed", label: "Confirmed" },
  { key: "packed", label: "Packed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

function stepIndex(status: string, fulfillment: string): number {
  if (status === "delivered" || status === "returned") return 4;
  if (status === "shipped") return 3;
  if (status === "processing") return fulfillment === "packed" || fulfillment === "fulfilled" ? 2 : 1;
  if (status === "confirmed") return 1;
  return 0;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { order } = await getOrderDetail(id);
  return { title: order ? `${orderNumber(order.orderNo, order.id)} · Orders` : "Order" };
}

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ order, error }, me, printDetails, giftDetails] = await Promise.all([getOrderDetail(id), getAdminMe(), getPrintDetails(id), getGiftDetails(id)]);
  if (error) {
    return <div className={CARD}><p role="alert" className="text-[var(--color-error-500)]">Couldn&apos;t load this order: {error}</p></div>;
  }
  if (!order) notFound();

  const label = orderNumber(order.orderNo, order.id);
  const s = ORDER_STATUS[order.status];
  const ended = order.status === "cancelled";
  const current = stepIndex(order.status, order.fulfillmentStatus);
  const itemCount = order.items.reduce((n, i) => n + i.quantity, 0);

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <Link href="/admin/orders" className="w-fit text-[length:var(--text-sm)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]">← Orders</Link>

      <header className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[length:var(--text-2xl)] font-medium">{label}</h1>
            <Pill tone={s.tone} dot>{s.label}</Pill>
          </div>
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
            {when(order.placedAt)} · {CHANNEL_LABEL[order.channel]} · {itemCount} {itemCount === 1 ? "item" : "items"} · {s.hint}
          </p>
        </div>
        <OrderActionBar
          id={order.id}
          label={label}
          status={order.status}
          payment={order.paymentStatus}
          paymentMethod={order.paymentMethod}
          fulfillment={order.fulfillmentStatus}
          shipment={order.shipmentStatus}
          total={order.total}
          customerName={order.customer?.name ?? null}
          courier={order.courier}
          tracking={order.trackingNumber}
          stockShort={order.stockShort}
        />
      </header>

      {order.stockShort.length > 0 && ["pending", "confirmed"].includes(order.status) && (
        <div role="alert" className="flex flex-col gap-1 rounded-[var(--radius-2xl)] border border-[var(--color-warning-300,#f5c26b)] bg-[var(--color-warning-50,#fff8eb)] p-[var(--spacing-lg)] text-[length:var(--text-sm)]">
          <p className="font-medium">Not enough stock to fulfil this order</p>
          <p className="text-[var(--color-text-secondary)]">
            {order.stockShort.map((x) => `${x.name} (${x.have} available, ${x.need} ordered)`).join(" · ")}.{" "}
            <Link href="/admin/inventory" className="underline">Check inventory</Link>
          </p>
        </div>
      )}

      {ended && order.cancelReason && (
        <div className="rounded-[var(--radius-2xl)] bg-[var(--color-status-error-bg-subtle)] p-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-status-error-text)]">
          Cancelled{order.cancelledAt ? ` ${when(order.cancelledAt)}` : ""} · {order.cancelReason}
        </div>
      )}

      <section aria-label="Status" className="grid grid-cols-2 gap-[var(--spacing-md)] lg:grid-cols-4">
        {[
          { title: "Order", pill: ORDER_STATUS[order.status] },
          { title: "Payment", pill: PAYMENT_STATUS[order.paymentStatus], sub: PAYMENT_METHOD_LABEL[order.paymentMethod ?? ""] ?? order.paymentMethod ?? "—" },
          { title: "Fulfilment", pill: FULFILLMENT_STATUS[order.fulfillmentStatus] },
          { title: "Shipment", pill: SHIPMENT_STATUS[order.shipmentStatus], sub: order.courier ? `${order.courier}${order.trackingNumber ? ` · ${order.trackingNumber}` : ""}` : undefined },
        ].map((c) => (
          <div key={c.title} className="flex flex-col gap-2 rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-lg)]">
            <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{c.title}</span>
            <Pill tone={c.pill.tone}>{c.pill.label}</Pill>
            {c.sub && <span className="truncate text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{c.sub}</span>}
          </div>
        ))}
      </section>

      <div className="grid gap-[var(--spacing-xl)] lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-[var(--spacing-xl)]">
          {!ended && (
            <section className={CARD} aria-label="Progress">
              <ol className="flex items-start">
                {STEPS.map((st, i) => {
                  const done = i <= current;
                  return (
                    <li key={st.key} className="flex flex-1 flex-col items-center gap-2 text-center">
                      <div className="flex w-full items-center">
                        <span className={`h-0.5 flex-1 ${i === 0 ? "opacity-0" : i <= current ? "bg-[var(--color-brand-bg)]" : "bg-[var(--color-border-default)]"}`} />
                        <span className={`flex size-6 items-center justify-center rounded-full text-[length:var(--text-xs)] font-medium ${done ? "bg-[var(--color-brand-bg)] text-white" : "border border-[var(--color-border-default)] text-[var(--color-text-tertiary)]"}`}>{done ? "✓" : i + 1}</span>
                        <span className={`h-0.5 flex-1 ${i === STEPS.length - 1 ? "opacity-0" : i < current ? "bg-[var(--color-brand-bg)]" : "bg-[var(--color-border-default)]"}`} />
                      </div>
                      <span className={`text-[length:var(--text-xs)] ${done ? "text-[var(--color-text-primary)]" : "text-[var(--color-text-tertiary)]"}`}>{st.label}</span>
                    </li>
                  );
                })}
              </ol>
              {order.status === "returned" && order.returnReason && <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Returned · {order.returnReason}</p>}
            </section>
          )}

          {printDetails && <PrintDetailsCard details={printDetails} />}
          {giftDetails.length > 0 && <GiftDetailsCard gifts={giftDetails} />}

          <section className={CARD} aria-label="Items">
            <h2 className="text-[length:var(--text-lg)] font-medium">Items</h2>
            <ul className="flex flex-col divide-y divide-[var(--color-border-default)]">
              {order.items.map((it) => {
                const available = it.onHand - it.reserved;
                const short = !it.madeToOrder && ["pending"].includes(order.status) && available < it.quantity;
                return (
                  <li key={it.id} className="flex items-center gap-[var(--spacing-md)] py-[var(--spacing-md)]">
                    <div className="size-14 shrink-0 overflow-hidden rounded-[var(--radius-lg)] bg-[var(--color-bg-secondary)]">
                      {it.image && <img src={it.image} alt="" className="size-full object-cover" />}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-[length:var(--text-sm)] font-medium">{it.productName}</span>
                      <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                        {[it.variantLabel, it.skuCode].filter(Boolean).join(" · ")}
                      </span>
                      <span className={`text-[length:var(--text-xs)] ${short ? "text-[var(--color-error-500)]" : "text-[var(--color-text-tertiary)]"}`}>
                        {it.madeToOrder ? "Made to order" : `${it.onHand} on hand · ${it.reserved} reserved${short ? " · short" : ""}`}
                      </span>
                    </div>
                    <div className="flex flex-col items-end text-[length:var(--text-sm)]">
                      <span className="text-[var(--color-text-secondary)]">{it.quantity} × {bdt(it.unitPrice)}</span>
                      <span className="font-medium">{bdt(it.lineTotal)}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
            <dl className="ml-auto flex w-full max-w-[300px] flex-col gap-1 text-[length:var(--text-sm)]">
              <div className="flex justify-between"><dt className="text-[var(--color-text-secondary)]">Subtotal</dt><dd>{bdt(order.subtotal)}</dd></div>
              {order.discount > 0 && <div className="flex justify-between"><dt className="text-[var(--color-text-secondary)]">Discount</dt><dd>−{bdt(order.discount)}</dd></div>}
              <div className="flex justify-between"><dt className="text-[var(--color-text-secondary)]">Delivery{order.deliveryZone ? ` (${order.deliveryZone})` : ""}</dt><dd>{bdt(order.shippingFee)}</dd></div>
              <div className="mt-1 flex justify-between border-t border-[var(--color-border-default)] pt-2 font-medium"><dt>Total</dt><dd>{bdt(order.total)}</dd></div>
              {order.refundAmount ? (
                <div className="flex justify-between text-[var(--color-text-secondary)]"><dt>Refunded{order.refundMethod ? ` · ${order.refundMethod}` : ""}</dt><dd>−{bdt(order.refundAmount)}</dd></div>
              ) : null}
            </dl>
          </section>

          <section className={CARD} aria-label="Activity">
            <h2 className="text-[length:var(--text-lg)] font-medium">Activity and notes</h2>
            <OrderNoteBox id={order.id} />
            {order.events.length === 0 ? (
              <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">Nothing logged yet.</p>
            ) : (
              <ol className="flex flex-col gap-[var(--spacing-md)]">
                {order.events.map((e) => (
                  <li key={e.id} className="flex gap-3">
                    <span className={`mt-1.5 size-2 shrink-0 rounded-full ${e.kind === "note" ? "bg-[var(--color-warning-500,#f59e0b)]" : "bg-[var(--color-border-strong,#c5c9d1)]"}`} aria-hidden />
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-[length:var(--text-sm)]">{e.summary}</span>
                      {e.detail && <span className="whitespace-pre-wrap text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{e.detail}</span>}
                      <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{e.actor} · {when(e.created_at)}</span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <aside className="flex flex-col gap-[var(--spacing-xl)]">
          <section className={CARD} aria-label="Customer">
            <h2 className="text-[length:var(--text-lg)] font-medium">Customer</h2>
            {order.customer ? (
              <div className="flex flex-col gap-1 text-[length:var(--text-sm)]">
                <Link href={`/admin/customers/${order.customer.id}`} className="font-medium hover:underline">{order.customer.name}</Link>
                {order.customer.phone && <a href={`tel:${order.customer.phone}`} className="text-[var(--color-text-secondary)] hover:underline">{order.customer.phone}</a>}
                {order.customer.email && <span className="break-all text-[var(--color-text-secondary)]">{order.customer.email}</span>}
                <span className="mt-1 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                  {order.customer.orders} {order.customer.orders === 1 ? "order" : "orders"} · {bdt(order.customer.spent)} spent
                </span>
              </div>
            ) : (
              <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No customer linked.</p>
            )}
          </section>

          <OnlinePaymentCard orderId={order.id} paymentMethod={order.paymentMethod ?? null} paymentStatus={order.paymentStatus} orderStatus={order.status} isOwner={me?.role === "admin"} />

          <section className={CARD} aria-label="Delivery">
            <h2 className="text-[length:var(--text-lg)] font-medium">Delivery</h2>
            <p className="whitespace-pre-wrap text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{order.shippingAddress || "No address recorded."}</p>
            <dl className="flex flex-col gap-1 text-[length:var(--text-sm)]">
              <div className="flex justify-between gap-2"><dt className="text-[var(--color-text-tertiary)]">Zone</dt><dd>{order.deliveryZone ?? "—"}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-[var(--color-text-tertiary)]">Courier</dt><dd>{order.courier ?? "Not booked"}</dd></div>
              {order.trackingNumber && <div className="flex justify-between gap-2"><dt className="text-[var(--color-text-tertiary)]">Tracking</dt><dd className="break-all text-right">{order.trackingNumber}</dd></div>}
            </dl>
          </section>

          {order.notes && (
            <section className={CARD} aria-label="Customer note">
              <h2 className="text-[length:var(--text-lg)] font-medium">Note from customer</h2>
              <p className="whitespace-pre-wrap text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{order.notes}</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}

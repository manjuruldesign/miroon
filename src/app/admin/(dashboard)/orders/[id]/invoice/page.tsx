import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderDetail } from "@/lib/orders/queries";
import { orderFormOptions } from "@/lib/orders/form-options";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS, orderNumber } from "@/lib/orders/types";
import { bdt } from "@/components/admin/orders/ui";
import { PrintButton } from "@/components/admin/orders/print-button";

export const dynamic = "force-dynamic";

const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 14mm; }
  body * { visibility: hidden !important; }
  #invoice, #invoice * { visibility: visible !important; }
  #invoice { position: absolute; inset: 0 auto auto 0; width: 100%; box-shadow: none !important; border-radius: 0 !important; padding: 0 !important; }
}`;

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ order }, { business }] = await Promise.all([getOrderDetail(id), orderFormOptions()]);
  if (!order) notFound();
  const label = orderNumber(order.orderNo, order.id);
  const date = new Date(order.placedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const due = order.paymentStatus === "paid" ? 0 : Math.max(0, order.total - (order.refundAmount ?? 0));
  const storeAddress = [business.address, business.city, business.postcode].filter(Boolean).join(", ");

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <style>{PRINT_CSS}</style>
      <div className="flex items-center justify-between gap-3">
        <Link href={`/admin/orders/${order.id}`} className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]">← {label}</Link>
        <PrintButton />
      </div>

      <article id="invoice" className="mx-auto flex w-full max-w-[794px] flex-col gap-8 rounded-[var(--radius-3xl)] bg-white p-10 text-[13px] text-[#0e121b]">
        <header className="flex items-start justify-between gap-6">
          <div className="flex flex-col gap-2">
            <img src="/miroon-logo.svg" alt="MIROON" className="h-10 w-auto self-start" />
            <div className="text-[#525866]">
              {storeAddress && <p>{storeAddress}</p>}
              <p>{[business.phone, business.email].filter(Boolean).join(" · ")}</p>
              {business.trade_licence && <p>Trade licence: {business.trade_licence}</p>}
            </div>
          </div>
          <div className="text-right">
            <h1 className="text-[22px] font-medium">Invoice</h1>
            <p className="font-medium">{label}</p>
            <p className="text-[#525866]">{date}</p>
          </div>
        </header>

        <section className="grid grid-cols-2 gap-6">
          <div>
            <h2 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-[#99A0AE]">Deliver to</h2>
            <p className="font-medium">{order.customer?.name ?? "Customer"}</p>
            {order.customer?.phone && <p>{order.customer.phone}</p>}
            <p className="whitespace-pre-wrap text-[#525866]">{order.shippingAddress}</p>
          </div>
          <div className="text-right">
            <h2 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-[#99A0AE]">Payment</h2>
            <p>{PAYMENT_METHOD_LABEL[order.paymentMethod ?? ""] ?? order.paymentMethod ?? "—"}</p>
            <p className="text-[#525866]">{PAYMENT_STATUS[order.paymentStatus].label}</p>
            {order.courier && <p className="mt-2 text-[#525866]">{order.courier}{order.trackingNumber ? ` · ${order.trackingNumber}` : ""}</p>}
          </div>
        </section>

        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-[#e1e4ea] text-left text-[11px] uppercase tracking-wide text-[#99A0AE]">
              <th className="py-2 font-medium">Item</th>
              <th className="py-2 text-right font-medium">Qty</th>
              <th className="py-2 text-right font-medium">Price</th>
              <th className="py-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((it) => (
              <tr key={it.id} className="border-b border-[#f2f3f5] align-top">
                <td className="py-2.5 pr-3">
                  <p>{it.productName}</p>
                  <p className="text-[11px] text-[#99A0AE]">{[it.variantLabel, it.skuCode].filter(Boolean).join(" · ")}</p>
                </td>
                <td className="py-2.5 text-right">{it.quantity}</td>
                <td className="py-2.5 text-right">{bdt(it.unitPrice)}</td>
                <td className="py-2.5 text-right">{bdt(it.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto flex w-full max-w-[280px] flex-col gap-1.5">
          <div className="flex justify-between"><dt className="text-[#525866]">Subtotal</dt><dd>{bdt(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between"><dt className="text-[#525866]">Discount</dt><dd>−{bdt(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-[#525866]">Delivery</dt><dd>{bdt(order.shippingFee)}</dd></div>
          <div className="flex justify-between border-t border-[#e1e4ea] pt-2 text-[15px] font-medium"><dt>Total</dt><dd>{bdt(order.total)}</dd></div>
          {order.paymentMethod === "cod" && due > 0 && (
            <div className="mt-1 flex justify-between rounded-lg bg-[#f5f7fa] px-3 py-2 font-medium"><dt>Collect on delivery</dt><dd>{bdt(due)}</dd></div>
          )}
        </dl>

        <footer className="mt-auto border-t border-[#e1e4ea] pt-4 text-center text-[11px] text-[#99A0AE]">
          Thank you for shopping with MIROON.{business.phone ? ` Questions? Call ${business.phone}.` : ""}
        </footer>
      </article>
    </div>
  );
}

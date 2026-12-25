import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrderDetail, listSellableVariants } from "@/lib/orders/queries";
import { orderFormOptions } from "@/lib/orders/form-options";
import { EDITABLE, orderNumber } from "@/lib/orders/types";
import { OrderForm } from "@/components/admin/orders/order-form";
import { CARD } from "@/components/admin/orders/ui";

export const dynamic = "force-dynamic";

export default async function EditOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ order }, variants, opts] = await Promise.all([getOrderDetail(id), listSellableVariants(), orderFormOptions()]);
  if (!order) notFound();
  const label = orderNumber(order.orderNo, order.id);
  const back = <Link href={`/admin/orders/${order.id}`} className="w-fit text-[length:var(--text-sm)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]">← {label}</Link>;

  if (!EDITABLE.includes(order.status)) {
    return (
      <div className="flex flex-col gap-[var(--spacing-xl)]">
        {back}
        <div className={CARD}>
          <h1 className="text-[length:var(--text-xl)] font-medium">{label} can&apos;t be edited</h1>
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Orders can only be changed while pending or confirmed. Once packing starts, cancel or record a return instead.</p>
        </div>
      </div>
    );
  }

  // Match the stored zone label back to a configured zone key.
  const zone = opts.zones.find((z) => z.label === order.deliveryZone || z.key === order.deliveryZone);
  const zones = zone || !order.deliveryZone ? opts.zones : [...opts.zones, { key: order.deliveryZone, label: order.deliveryZone, fee: order.shippingFee }];

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      {back}
      <h1 className="text-[length:var(--text-2xl)] font-medium">Edit {label}</h1>
      <OrderForm
        mode="edit"
        orderId={order.id}
        orderLabel={label}
        variants={variants}
        zones={zones}
        paymentMethods={opts.paymentMethods}
        freeDeliveryMin={opts.freeDeliveryMin}
        confirmed={order.status === "confirmed"}
        initial={{
          lines: order.items.map((i) => ({ variantId: i.variantId, label: `${i.productName}${i.variantLabel ? ` · ${i.variantLabel}` : ""}`, sku: i.skuCode, quantity: i.quantity, unitPrice: i.unitPrice })),
          address: order.shippingAddress ?? "",
          zone: zone?.key ?? order.deliveryZone ?? opts.zones[0]?.key ?? "",
          shippingFee: order.shippingFee,
          discount: order.discount,
          customerName: order.customer?.name ?? "No customer linked",
        }}
      />
    </div>
  );
}

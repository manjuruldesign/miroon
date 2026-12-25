import "server-only";
import { getAllSettings } from "@/lib/settings/admin";
import { PAYMENT_LABEL, type PaymentMethodKey } from "@/lib/settings/types";

/** Delivery zones and enabled payment methods for the admin order form. */
export async function orderFormOptions() {
  const { settings } = await getAllSettings();
  const zones = settings.delivery.zones.filter((z) => z.active).map((z) => ({ key: z.key, label: z.label, fee: Number(z.fee) || 0 }));
  const paymentMethods = (Object.keys(PAYMENT_LABEL) as PaymentMethodKey[])
    .filter((k) => settings.payments[k]?.enabled)
    .map((k) => ({ value: k, label: PAYMENT_LABEL[k] }));
  return {
    zones,
    paymentMethods: paymentMethods.length ? paymentMethods : [{ value: "cod", label: PAYMENT_LABEL.cod }],
    freeDeliveryMin: Number(settings.delivery.free_delivery_min) || 0,
    business: settings.business,
  };
}

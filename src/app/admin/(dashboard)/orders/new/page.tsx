import { customerOptions, listSellableVariants } from "@/lib/orders/queries";
import { orderFormOptions } from "@/lib/orders/form-options";
import { OrderForm } from "@/components/admin/orders/order-form";
import { RouteDrawer } from "@/components/admin/route-drawer";
import OrdersPage from "../page";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create order · Orders" };

export default async function NewOrderPage() {
  const [variants, customers, opts] = await Promise.all([listSellableVariants(), customerOptions(), orderFormOptions()]);
  return (
    <>
      <OrdersPage searchParams={Promise.resolve({})} />
      <RouteDrawer title="Create order" description="For orders taken by phone, Messenger, WhatsApp or in person." closeHref="/admin/orders">
        <OrderForm mode="create" variants={variants} customers={customers} zones={opts.zones} paymentMethods={opts.paymentMethods} freeDeliveryMin={opts.freeDeliveryMin} />
      </RouteDrawer>
    </>
  );
}

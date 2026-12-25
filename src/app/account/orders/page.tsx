import { PageHeader } from "@/components/storefront/account/ui";
import { OrdersList } from "@/components/storefront/account/orders-list";
import { getCustomerOrders } from "@/lib/storefront/customer-orders";

export default async function MyOrdersPage() {
  const realOrders = await getCustomerOrders();
  return (
    <>
      <PageHeader title="আমার অর্ডার" subtitle="ডেলিভারি ট্র্যাক করুন আর পছন্দের পণ্য আবার অর্ডার করুন।" />
      <OrdersList realOrders={realOrders} />
    </>
  );
}

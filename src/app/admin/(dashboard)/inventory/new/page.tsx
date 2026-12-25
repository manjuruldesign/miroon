import { listSuppliers, listVariantOptions } from "@/lib/inventory/queries";
import { ReceiveStockForm } from "@/components/admin/inventory/receive-stock-form";
import { RouteDrawer } from "@/components/admin/route-drawer";
import InventoryPage from "../page";

export const metadata = { title: "Receive stock · Inventory" };

export default async function ReceiveStockPage() {
  const [{ rows: variants }, { rows: suppliers }] = await Promise.all([listVariantOptions(), listSuppliers()]);
  return (
    <>
      <InventoryPage searchParams={Promise.resolve({})} />
      <RouteDrawer title="Receive stock" description="Log a new inventory batch and its landed cost." closeHref="/admin/inventory">
        <ReceiveStockForm variants={variants} suppliers={suppliers} />
      </RouteDrawer>
    </>
  );
}

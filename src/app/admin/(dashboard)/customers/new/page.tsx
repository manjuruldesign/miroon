import { CustomerForm } from "@/components/admin/customers/customer-form";
import { RouteDrawer } from "@/components/admin/route-drawer";
import CustomersListPage from "../page";

export const metadata = { title: "Add customer · Customers" };

export default function NewCustomerPage() {
  return (
    <>
      <CustomersListPage searchParams={Promise.resolve({})} />
      <RouteDrawer
        title="Add customer"
        description="For phone, social media or walk-in customers. Website customers are created automatically at checkout."
        closeHref="/admin/customers"
      >
        <CustomerForm mode="create" inDrawer />
      </RouteDrawer>
    </>
  );
}

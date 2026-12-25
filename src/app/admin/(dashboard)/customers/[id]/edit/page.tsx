import { redirect } from "next/navigation";

/** Editing happens in the customer drawer's edit view. */
export default async function EditCustomerRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/admin/customers?customer=${encodeURIComponent(id)}&ctab=edit`);
}

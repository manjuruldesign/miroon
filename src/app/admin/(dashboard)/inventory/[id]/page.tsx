import { redirect } from "next/navigation";

/** Batch details open in a drawer over the Inventory list; old links land there. */
export default async function BatchRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/admin/inventory?batch=${encodeURIComponent(id)}`);
}

import { notFound, redirect } from "next/navigation";
import { getCustomerDetail } from "@/lib/customers/queries";

/** Customer profiles open in a drawer over the Customers list; old links (and ?tab, ?created, ?saved) land there. */
export default async function CustomerRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string; created?: string; saved?: string }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const c = await getCustomerDetail(id);
  if (!c) notFound();
  const target = c.row.status === "merged" && c.mergedInto ? c.mergedInto : id;
  const p = new URLSearchParams({ customer: target });
  if (sp.tab) p.set("ctab", sp.tab);
  if (sp.created) p.set("notice", "created");
  else if (sp.saved) p.set("notice", "saved");
  redirect(`/admin/customers?${p.toString()}`);
}

import { notFound } from "next/navigation";
import { getCustomerDetail, type CustomerDetail } from "@/lib/customers/queries";
import { SOURCE_LABEL } from "@/lib/customers/types";
import { MergeForm, type MergeSide } from "@/components/admin/customers/merge-form";

const side = (c: CustomerDetail): MergeSide => ({
  id: c.row.id,
  code: c.row.code,
  name: c.row.name,
  phone: c.row.phone,
  altPhone: c.altPhone,
  email: c.row.email,
  meta: `Created ${new Date(c.row.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · ${
    c.row.source === "website" ? "website account" : `${SOURCE_LABEL[c.row.source]}${c.createdByName ? ` by ${c.createdByName}` : ""}`
  } · ${c.orders.length} order${c.orders.length === 1 ? "" : "s"}`,
  isWebsite: c.row.source === "website",
  orders: c.orders.length,
  netSpent: c.row.netSpent,
  addresses: c.addresses.map((a) => a.label),
  notes: c.notes.length,
});

export default async function ComparePage({ params }: { params: Promise<{ a: string; b: string }> }) {
  const { a, b } = await params;
  const [left, right] = await Promise.all([getCustomerDetail(a), getCustomerDetail(b)]);
  if (!left || !right || left.row.status !== "active" || right.row.status !== "active") notFound();
  return <MergeForm left={side(left)} right={side(right)} />;
}

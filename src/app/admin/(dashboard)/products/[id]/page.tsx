import { notFound, redirect } from "next/navigation";
import { getProductDetail, listCategories } from "@/lib/catalog/queries";

/**
 * Product details open in a drawer over their category's list. Old links to
 * /admin/products/[id] (orders, notifications, after creating a product) land there.
 */
export default async function ProductDetailRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ product, error }, { rows: categories }] = await Promise.all([getProductDetail(id), listCategories()]);
  if (error || !product) notFound();
  const slug = categories.find((c) => c.id === product.category_id)?.slug ?? "uncategorised";
  redirect(`/admin/products?category=${encodeURIComponent(slug)}&product=${product.id}`);
}

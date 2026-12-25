import { notFound, redirect } from "next/navigation";
import { getProductDetail, listCategories } from "@/lib/catalog/queries";

/** Reviews live in the product drawer's Reviews tab; old links land there. */
export default async function ProductReviewsRedirect({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ product, error }, { rows: categories }] = await Promise.all([getProductDetail(id), listCategories()]);
  if (error || !product) notFound();
  const slug = categories.find((c) => c.id === product.category_id)?.slug ?? "uncategorised";
  redirect(`/admin/products?category=${encodeURIComponent(slug)}&product=${product.id}&tab=reviews`);
}

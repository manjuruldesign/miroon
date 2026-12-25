import { listCategories } from "@/lib/catalog/queries";
import { ProductForm } from "@/components/admin/products/product-form";
import { RouteDrawer } from "@/components/admin/route-drawer";
import ProductsPage from "../page";

export const metadata = { title: "Add product · Products" };

export default async function NewProductPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const [{ category }, { rows: categories }] = await Promise.all([searchParams, listCategories()]);
  const defaultCategoryId = categories.find((c) => c.slug === category)?.id;
  const listParams = category ? { category } : {};
  return (
    <>
      <ProductsPage searchParams={Promise.resolve(listParams)} />
      <RouteDrawer
        title="Add product"
        description="Create a new product and its sellable variants."
        closeHref={category ? `/admin/products?category=${encodeURIComponent(category)}` : "/admin/products"}
      >
        <ProductForm mode="create" categories={categories} defaultCategoryId={defaultCategoryId} />
      </RouteDrawer>
    </>
  );
}

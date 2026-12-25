import { redirect } from "next/navigation";

/** Reorder categories opens as a drawer over the Products page; old links land there. */
export default function CategoriesRedirect() {
  redirect("/admin/products?reorder=1");
}

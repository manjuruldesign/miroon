import Link from "next/link";
import { Add, ArrowLeft2, ArrowRight2, Box1 } from "@/lib/iconsax";
import { ListBody, ListPagination, paginate } from "@/components/admin/list-frame";
import {
  countPendingReviews,
  getCategoryCards,
  getProductDetail,
  listCategories,
  listProductReviews,
  listProducts,
  type CategoryCard,
  type ProductStatus,
} from "@/lib/catalog/queries";
import { cn } from "@/lib/cn";
import { getProductCosts } from "@/lib/finance/costing";
import { financeAccess } from "@/lib/finance/queries";
import { formatTaka } from "@/lib/finance/types";
import { LinkButton } from "@/components/ui/button";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/admin/empty-state";
import { RouteDrawer } from "@/components/admin/route-drawer";
import { ProductForm } from "@/components/admin/products/product-form";
import { ReviewManager } from "@/components/admin/products/review-manager";
import { listCategoryMenu } from "@/lib/catalog/category-menu";
import { CategoryMenuManager } from "@/components/admin/products/category-menu-manager";
import { NewCategoryForm } from "@/components/admin/products/new-category-form";
import { ProductsToolbar } from "@/components/admin/products/products-toolbar";
import { CategoryCardView, priceRange } from "@/components/admin/products/category-card";

export const metadata = { title: "Products" };

const STATUS_TONE: Record<ProductStatus, BadgeTone> = { draft: "neutral", active: "success", archived: "warning" };
const STATUS_LABEL: Record<ProductStatus, string> = { draft: "Draft", active: "Active", archived: "Archived" };
const STATUSES: ProductStatus[] = ["active", "draft", "archived"];

type Sp = { create?: string; reorder?: string; q?: string; status?: string; category?: string; page?: string; product?: string; tab?: string };

function listHref(category: string, sp: Pick<Sp, "q" | "status" | "page">, extra: Record<string, string> = {}) {
  const p = new URLSearchParams({ category });
  if (sp.q) p.set("q", sp.q);
  if (sp.status && sp.status !== "all") p.set("status", sp.status);
  if (sp.page && sp.page !== "1") p.set("page", sp.page);
  for (const [k, v] of Object.entries(extra)) p.set(k, v);
  return `/admin/products?${p.toString()}`;
}

export default async function AdminProductsPage({ searchParams }: { searchParams: Promise<Sp> }) {
  const sp = await searchParams;
  const { cards, error } = await getCategoryCards();

  // Search from the cards view looks across every category.
  if (!sp.category && sp.q?.trim()) return <CategoryList sp={{ ...sp, category: "all" }} cards={cards} />;
  if (sp.category) return <CategoryList sp={sp} cards={cards} />;

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)]">Products</h1>
          <p className="mt-1 max-w-[640px] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            Your catalogue, organised the way customers browse it.
          </p>
        </div>
        <div className="flex gap-[var(--spacing-md)]">
          <LinkButton href="/admin/products?reorder=1" scroll={false} size="small" variant="secondary">
            Reorder categories
          </LinkButton>
          <LinkButton href="/admin/products?create=category" scroll={false} size="small">
            <Add size={18} color="currentColor" /> Add new category
          </LinkButton>
        </div>
      </div>

      {error ? (
        <section className="rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
          <EmptyState icon={Box1} title="Couldn't load products" description={error} />
        </section>
      ) : cards.length === 0 ? (
        <section className="rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
          <EmptyState icon={Box1} title="No categories yet" description="Create your first category, then add products to it." actionLabel="Add new category" actionHref="/admin/products?create=category" />
        </section>
      ) : (
        <ul className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {cards.map((c) => (
            <li key={c.id}>
              <CategoryCardView card={c} />
            </li>
          ))}
        </ul>
      )}

      {sp.reorder ? <ReorderDrawer /> : null}
      {sp.create === "category" ? (
        <RouteDrawer title="Add new category" description="Group related products. You'll add products to it next." closeHref="/admin/products">
          <NewCategoryForm cancelHref="/admin/products" />
        </RouteDrawer>
      ) : null}
    </div>
  );
}

async function CategoryList({ sp, cards }: { sp: Sp; cards: CategoryCard[] }) {
  const searchingAll = sp.category === "all";
  const card = searchingAll ? null : cards.find((c) => c.slug === sp.category || c.id === sp.category) ?? null;
  const status = (STATUSES.includes(sp.status as ProductStatus) ? sp.status : "all") as ProductStatus | "all";
  const q = (sp.q ?? "").trim();

  if (!searchingAll && !card) {
    return (
      <div className="flex flex-col gap-[var(--spacing-xl)]">
        <BackLink />
        <section className="rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
          <EmptyState icon={Box1} title="Category not found" description="It may have been renamed or removed." actionLabel="All categories" actionHref="/admin/products" />
        </section>
      </div>
    );
  }

  const categoryKey = searchingAll ? "all" : card!.slug;
  const [{ rows: all, error }, drawer] = await Promise.all([
    listProducts({ search: q, categoryId: searchingAll ? "all" : card!.id }),
    sp.product ? loadDrawer(sp.product, sp.tab === "reviews") : Promise.resolve(null),
  ]);
  const rows = status === "all" ? all : all.filter((r) => r.status === status);
  const { page, pages, total, rows: shown } = paginate(rows, sp.page);
  const statusCount = (s: ProductStatus) => all.filter((r) => r.status === s).length;
  const base = { q, status, page: String(page) };
  const title = searchingAll ? `Results for “${q}”` : card!.name;
  const closeHref = listHref(categoryKey, base);
  const addHref = card && card.id !== "none" ? `/admin/products/new?category=${card.slug}` : "/admin/products/new";

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <BackLink />
      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)]">{title}</h1>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            {searchingAll
              ? `${all.length} product${all.length === 1 ? "" : "s"} across all categories`
              : `${card!.products} product${card!.products === 1 ? "" : "s"} · ${card!.active} active · ${card!.stock} units in stock`}
          </p>
        </div>
        <div className="flex gap-[var(--spacing-md)]">
          <LinkButton href="/admin/products?reorder=1" size="small" variant="secondary">
            Reorder categories
          </LinkButton>
          <LinkButton href={addHref} size="small">
            <Add size={18} color="currentColor" /> Add product
          </LinkButton>
        </div>
      </div>

      <section className="flex flex-col overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
        <ProductsToolbar
          key={`${categoryKey}|${q}|${status}`}
          category={categoryKey}
          q={q}
          status={status}
          placeholder={searchingAll ? "Search all products" : `Search in ${card!.name}`}
          statusOptions={[
            { value: "all", label: `All statuses (${all.length})` },
            ...STATUSES.map((s) => ({ value: s, label: `${STATUS_LABEL[s]} (${statusCount(s)})` })),
          ]}
        />
        <ListBody empty={Boolean(error) || shown.length === 0}>
          {error ? (
            <EmptyState icon={Box1} title="Couldn't load products" description={error} />
          ) : shown.length === 0 ? (
            <EmptyState
              icon={Box1}
              title={q || status !== "all" ? "No products match" : `No products in ${card?.name ?? "this category"} yet`}
              description={q || status !== "all" ? "Try another search or status." : "Add the first product to this category."}
              actionLabel={q || status !== "all" ? undefined : "Add product"}
              actionHref={q || status !== "all" ? undefined : addHref}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] table-fixed text-left">
                <colgroup>
                  <col />
                  {searchingAll ? <col className="w-[160px]" /> : null}
                  <col className="w-[120px]" />
                  <col className="w-[120px]" />
                  <col className="w-[160px]" />
                  <col className="w-[110px]" />
                  <col className="w-[56px]" />
                </colgroup>
                <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-[var(--spacing-xl)] py-3 font-medium">Product</th>
                    {searchingAll ? <th className="px-3 py-3 font-medium">Category</th> : null}
                    <th className="px-3 py-3 font-medium">Status</th>
                    <th className="px-3 py-3 font-medium">Variants</th>
                    <th className="px-3 py-3 text-right font-medium">Price</th>
                    <th className="px-3 py-3 text-right font-medium">Stock</th>
                    <th className="pr-[var(--spacing-xl)]" />
                  </tr>
                </thead>
                <tbody className="text-[length:var(--text-sm)]">
                  {shown.map((p) => {
                    const open = sp.product === p.id;
                    return (
                      <tr
                        key={p.id}
                        className={cn(
                          "relative border-t border-[var(--color-border-default)] hover:bg-[var(--color-bg-secondary)]",
                          open && "bg-[var(--color-brand-50)]/60"
                        )}
                      >
                        <td className="px-[var(--spacing-xl)] py-3">
                          <Link
                            href={listHref(categoryKey, base, { product: p.id })}
                            scroll={false}
                            className="flex items-center gap-3 after:absolute after:inset-0 after:content-['']"
                          >
                            <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-lg)] bg-[var(--color-bg-tertiary)] text-[var(--color-text-tertiary)]">
                              {p.imageUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element -- admin thumbnail
                                <img src={p.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                              ) : (
                                <Box1 size={18} variant="Bulk" color="currentColor" />
                              )}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate font-medium text-[var(--color-text-primary)]">{p.name}</span>
                            </span>
                          </Link>
                        </td>
                        {searchingAll ? <td className="truncate px-3 py-3 text-[var(--color-text-secondary)]">{p.categoryName ?? "Uncategorised"}</td> : null}
                        <td className="px-3 py-3">
                          <Badge tone={STATUS_TONE[p.status]}>{STATUS_LABEL[p.status]}</Badge>
                        </td>
                        <td className="px-3 py-3 text-[var(--color-text-secondary)]">
                          {p.activeVariantCount}/{p.variantCount} active
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-[var(--color-text-primary)]">{priceRange(p.minPrice, p.maxPrice)}</td>
                        <td className={cn("px-3 py-3 text-right tabular-nums", p.stockOnHand <= 0 ? "text-[var(--color-error-500)]" : "text-[var(--color-text-primary)]")}>
                          {p.stockOnHand}
                        </td>
                        <td className="pr-[var(--spacing-xl)] text-right text-[var(--color-text-tertiary)]">
                          <ArrowRight2 size={16} color="currentColor" className="inline" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </ListBody>
        <ListPagination page={page} pages={pages} total={total} noun="product" hrefFor={(n) => listHref(categoryKey, { ...base, page: String(n) })} />
      </section>

      {drawer ? (
        <RouteDrawer title={drawer.product.name} description={`/${drawer.product.slug}`} closeHref={closeHref}>
          <div className="flex flex-col gap-[var(--spacing-lg)]">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border-default)]">
              <nav aria-label="Product sections" className="flex gap-[var(--spacing-xs)]">
                {(["details", "costs", "reviews"] as const).map((t) => {
                  const active = (sp.tab === "reviews" || sp.tab === "costs" ? sp.tab : "details") === t;
                  return (
                    <Link
                      key={t}
                      href={listHref(categoryKey, base, { product: drawer.product.id, ...(t !== "details" ? { tab: t } : {}) })}
                      scroll={false}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "-mb-px flex items-center gap-2 border-b-2 px-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-sm)] font-medium transition-colors",
                        active ? "border-[var(--color-brand-bg)] text-[var(--color-text-primary)]" : "border-transparent text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]"
                      )}
                    >
                      {t === "details" ? "Details" : t === "costs" ? "Costs" : "Reviews"}
                      {t === "reviews" && drawer.pendingReviews > 0 ? (
                        <span className="rounded-full bg-[var(--color-warning-50)] px-2 py-0.5 text-[length:var(--text-xs)] text-[var(--color-warning-700)]">{drawer.pendingReviews} pending</span>
                      ) : null}
                    </Link>
                  );
                })}
              </nav>
              <Link href={`/product/${drawer.product.slug}`} target="_blank" className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline">
                View on site
              </Link>
            </div>
            {sp.tab === "costs" ? (
              <ProductCostsPanel productId={drawer.product.id} />
            ) : sp.tab === "reviews" ? (
              drawer.reviews?.error ? (
                <p className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">Couldn&apos;t load reviews: {drawer.reviews.error}</p>
              ) : (
                <ReviewManager
                  key={drawer.product.id}
                  productId={drawer.product.id}
                  productName={drawer.product.name}
                  variants={drawer.product.variants.map((v) => v.variant_label).filter((l): l is string => !!l)}
                  reviews={drawer.reviews?.rows ?? []}
                />
              )
            ) : (
              <ProductForm
                key={drawer.product.id}
                mode="edit"
                product={drawer.product}
                categories={drawer.categories}
                cancelHref={closeHref}
                savedHref={closeHref}
              />
            )}
          </div>
        </RouteDrawer>
      ) : null}
    </div>
  );
}

async function loadDrawer(id: string, withReviews: boolean) {
  const [{ product, error }, { rows: categories }, pendingReviews, reviews] = await Promise.all([
    getProductDetail(id),
    listCategories(),
    countPendingReviews(id),
    withReviews ? listProductReviews(id) : Promise.resolve(null),
  ]);
  if (error || !product) return null;
  return { product, categories, pendingReviews, reviews };
}

async function ProductCostsPanel({ productId }: { productId: string }) {
  const { allowed } = await financeAccess();
  if (!allowed) return <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Only the owner can see product costs.</p>;
  const { rows, hasDefaults } = await getProductCosts({ productId });
  const th = "px-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-xs)] font-medium text-[var(--color-text-secondary)] text-right first:text-left whitespace-nowrap";
  const td = "px-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-sm)] tabular-nums text-right first:text-left";
  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
        Cost per unit for each variant, from received stock and {hasDefaults ? "your order costs" : "landed cost only (order costs aren't set yet)"}.
      </p>
      <div className="overflow-x-auto rounded-[var(--radius-2xl)] border border-[var(--color-border-subtle)]">
        <table className="w-full min-w-[560px]">
          <thead>
            <tr className="border-b border-[var(--color-border-default)]">
              <th className={th}>Variant</th>
              <th className={th}>Price</th>
              <th className={th}>Main cost</th>
              <th className={th}>Total cost</th>
              <th className={th}>Profit</th>
              <th className={th}>Margin</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.variantId} className="border-b border-[var(--color-border-default)] last:border-b-0">
                <td className={td}>
                  <Link href={`/admin/finance/costing/products?variant=${r.variantId}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                    {r.label ?? r.sku}
                  </Link>
                </td>
                <td className={td}>{formatTaka(r.price)}</td>
                <td className={td}>{r.landed.total > 0 ? formatTaka(r.landed.total) : "Not received"}</td>
                <td className={td}>{r.landed.total > 0 ? formatTaka(r.estimate.totalCost) : "—"}</td>
                <td className={`${td} ${r.landed.total > 0 && r.estimate.profit < 0 ? "text-[#D54033]" : ""}`}>{r.landed.total > 0 ? formatTaka(r.estimate.profit) : "—"}</td>
                <td className={td}>{r.landed.total > 0 && r.estimate.marginPct !== null ? `${r.estimate.marginPct.toFixed(1)}%` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Link href="/admin/finance/costing/products" className="w-fit text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline">
        Open the pricing calculator
      </Link>
    </div>
  );
}

function BackLink() {
  return (
    <Link href="/admin/products" className="flex w-fit items-center gap-1 text-[length:var(--text-sm)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]">
      <ArrowLeft2 size={16} color="currentColor" /> All categories
    </Link>
  );
}

async function ReorderDrawer() {
  const { rows, error } = await listCategoryMenu();
  return (
    <RouteDrawer
      title="Reorder categories"
      description="Choose which categories appear in the store menu, what they're called and in what order."
      closeHref="/admin/products"
    >
      <div className="flex flex-col gap-[var(--spacing-lg)]">
        {error ? (
          <p role="alert" className="rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)] text-[var(--color-error-500)]">
            Couldn&apos;t load categories: {error}
          </p>
        ) : (
          <CategoryMenuManager initial={rows} />
        )}
      </div>
    </RouteDrawer>
  );
}

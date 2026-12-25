import Link from "next/link";
import { Add, Archive, ArrowRight2 } from "@/lib/iconsax";
import { ListBody, ListPagination, paginate } from "@/components/admin/list-frame";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { RouteDrawer } from "@/components/admin/route-drawer";
import { AdjustBatchForm } from "@/components/admin/inventory/adjust-batch-form";
import { getBatchDetail, listBatches, listSuppliers, listVariantOptions, type BatchRow } from "@/lib/inventory/queries";
import { LinkButton } from "@/components/ui/button";
import { ProductThumb } from "@/components/admin/product-thumb";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/admin/empty-state";
import { formatBDT } from "@/lib/dashboard/format";
import { cn } from "@/lib/cn";

export const metadata = { title: "Inventory" };

type Sp = { q?: string; stock?: string; low?: string; variant?: string; supplier?: string; from?: string; to?: string; sort?: string; page?: string; batch?: string };

const STOCK = {
  in_stock: { label: "In stock", test: (b: BatchRow) => b.remainingQuantity > 0 && !b.lowStock },
  low: { label: "Low stock", test: (b: BatchRow) => b.remainingQuantity > 0 && b.lowStock },
  sold_out: { label: "Sold out", test: (b: BatchRow) => b.remainingQuantity <= 0 },
  damaged: { label: "Has damage", test: (b: BatchRow) => b.damagedQuantity > 0 },
} as const;
type StockKey = keyof typeof STOCK;

const SORTS: Record<string, { label: string; fn: (a: BatchRow, b: BatchRow) => number }> = {
  newest: { label: "Newest first", fn: (a, b) => b.purchaseDate.localeCompare(a.purchaseDate) },
  oldest: { label: "Oldest first", fn: (a, b) => a.purchaseDate.localeCompare(b.purchaseDate) },
  value_high: { label: "Stock value: high to low", fn: (a, b) => b.stockValue - a.stockValue },
  remaining_low: { label: "Remaining: low to high", fn: (a, b) => a.remainingQuantity - b.remainingQuantity },
};
const DEFAULTS: Record<string, string> = { stock: "all", variant: "all", supplier: "all", sort: "newest", page: "1" };

const fmtDate = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default async function AdminInventoryPage({ searchParams }: { searchParams: Promise<Sp> }) {
  const sp = await searchParams;
  const variantId = sp.variant ?? "all";
  const supplierId = sp.supplier ?? "all";
  // `low=1` is the old "Low stock only" checkbox link.
  const stockParam = sp.stock ?? (sp.low === "1" ? "low" : undefined);
  const stock = (stockParam && stockParam in STOCK ? stockParam : "all") as StockKey | "all";
  const sort = sp.sort && sp.sort in SORTS ? sp.sort : "newest";
  const q = (sp.q ?? "").trim().toLowerCase();
  const from = sp.from ?? "";
  const to = sp.to ?? "";

  const [{ rows: all, error }, { rows: variants }, { rows: suppliers }, drawer] = await Promise.all([
    listBatches({ variantId, supplierId }),
    listVariantOptions(),
    listSuppliers(),
    sp.batch ? getBatchDetail(sp.batch) : Promise.resolve(null),
  ]);

  // Search and dates narrow the set; the status dropdown counts within it.
  const base = all.filter(
    (b) =>
      (!q || `${b.productName} ${b.variantLabel ?? ""} ${b.skuCode} ${b.supplierName ?? ""}`.toLowerCase().includes(q)) &&
      (!from || b.purchaseDate.slice(0, 10) >= from) &&
      (!to || b.purchaseDate.slice(0, 10) <= to)
  );
  const rows = (stock === "all" ? base : base.filter(STOCK[stock].test)).sort(SORTS[sort].fn);
  const { page, pages, total, rows: shown } = paginate(rows, sp.page);

  const totalValue = all.reduce((t, b) => t + b.stockValue, 0);
  const lowCount = all.filter(STOCK.low.test).length;
  const filtered = Boolean(q || from || to || variantId !== "all" || supplierId !== "all" || stock !== "all");

  const params: Record<string, string> = { q: sp.q ?? "", stock, variant: variantId, supplier: supplierId, from, to, sort };
  const href = (extra: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, page: String(page), ...extra })) if (v && v !== DEFAULTS[k]) p.set(k, v);
    const s = p.toString();
    return `/admin/inventory${s ? `?${s}` : ""}`;
  };
  const closeHref = href({});

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)] text-[var(--color-text-primary)]">Inventory</h1>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            {all.length} batch{all.length === 1 ? "" : "es"} · stock worth {formatBDT(totalValue)}
            {lowCount ? ` · ${lowCount} running low` : ""}
          </p>
        </div>
        <LinkButton href="/admin/inventory/new" size="small">
          <Add size={18} color="currentColor" /> Receive stock
        </LinkButton>
      </div>

      <section className="flex flex-col overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
        <ListToolbar
          key={JSON.stringify(params)}
          basePath="/admin/inventory"
          params={params}
          searchPlaceholder="Product, SKU or supplier"
          statusKey="stock"
          statusOptions={[
            { value: "all", label: `All batches (${base.length})` },
            ...(Object.keys(STOCK) as StockKey[]).map((k) => ({ value: k, label: `${STOCK[k].label} (${base.filter(STOCK[k].test).length})` })),
          ]}
          filters={[
            { key: "from", label: "Received from", type: "date" },
            { key: "to", label: "Received to", type: "date" },
            { key: "variant", label: "Variant", type: "select", defaultValue: "all", options: [{ value: "all", label: "All variants" }, ...variants.map((v) => ({ value: v.id, label: v.label }))] },
            { key: "supplier", label: "Supplier", type: "select", defaultValue: "all", options: [{ value: "all", label: "All suppliers" }, ...suppliers.map((s) => ({ value: s.id, label: s.name }))] },
            { key: "sort", label: "Sort by", type: "select", defaultValue: "newest", options: Object.entries(SORTS).map(([value, s]) => ({ value, label: s.label })) },
          ]}
        />
        <ListBody empty={Boolean(error) || shown.length === 0}>
          {error ? (
            <EmptyState icon={Archive} title="Couldn't load inventory" description={error} />
          ) : shown.length === 0 ? (
            <EmptyState
              icon={Archive}
              title={filtered ? "No batches match" : "No inventory yet"}
              description={filtered ? "Try another search, status or filter." : "Receive your first batch of stock to start tracking inventory."}
              actionLabel={filtered ? undefined : "Receive stock"}
              actionHref={filtered ? undefined : "/admin/inventory/new"}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] table-fixed text-left">
                <colgroup>
                  <col />
                  <col className="w-[110px]" />
                  <col className="w-[150px]" />
                  <col className="w-[110px]" />
                  <col className="w-[150px]" />
                  <col className="w-[90px]" />
                  <col className="w-[120px]" />
                  <col className="w-[130px]" />
                  <col className="w-[52px]" />
                </colgroup>
                <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-[var(--spacing-xl)] py-3 font-medium">Product</th>
                    <th className="px-3 py-3 font-medium">Received</th>
                    <th className="px-3 py-3 font-medium">Supplier</th>
                    <th className="px-3 py-3 text-right font-medium">Purchased</th>
                    <th className="px-3 py-3 font-medium">Remaining</th>
                    <th className="px-3 py-3 text-right font-medium">Damaged</th>
                    <th className="px-3 py-3 text-right font-medium">Landed cost</th>
                    <th className="px-3 py-3 text-right font-medium">Stock value</th>
                    <th className="pr-[var(--spacing-xl)]" />
                  </tr>
                </thead>
                <tbody className="text-[length:var(--text-sm)]">
                  {shown.map((b) => (
                    <tr
                      key={b.id}
                      className={cn(
                        "relative border-t border-[var(--color-border-default)] hover:bg-[var(--color-bg-secondary)]",
                        sp.batch === b.id && "bg-[var(--color-brand-50)]/60"
                      )}
                    >
                      <td className="px-[var(--spacing-xl)] py-3">
                        <Link href={href({ batch: b.id })} scroll={false} className="flex items-center gap-3 after:absolute after:inset-0 after:content-['']">
                          <ProductThumb src={b.imageUrl} />
                          <span className="truncate font-medium text-[var(--color-text-primary)]">
                            {b.productName}
                            {b.variantLabel ? ` · ${b.variantLabel}` : ""}
                          </span>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[var(--color-text-secondary)]">{fmtDate(b.purchaseDate)}</td>
                      <td className="truncate px-3 py-3 text-[var(--color-text-secondary)]">{b.supplierName ?? "—"}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-[var(--color-text-secondary)]">{b.purchaseQuantity}</td>
                      <td className="px-3 py-3">
                        <span className="flex items-center gap-2 tabular-nums">
                          <span className={cn("font-medium", b.remainingQuantity <= 0 ? "text-[var(--color-error-500)]" : "text-[var(--color-text-primary)]")}>{b.remainingQuantity}</span>
                          {b.remainingQuantity <= 0 ? <Badge tone="neutral">Sold out</Badge> : b.lowStock ? <Badge tone="warning">Low</Badge> : null}
                        </span>
                      </td>
                      <td className={cn("px-3 py-3 text-right tabular-nums", b.damagedQuantity > 0 ? "text-[var(--color-warning-700)]" : "text-[var(--color-text-tertiary)]")}>{b.damagedQuantity}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-[var(--color-text-secondary)]">{formatBDT(b.landedUnitCost)}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-[var(--color-text-primary)]">{formatBDT(b.stockValue)}</td>
                      <td className="pr-[var(--spacing-xl)] text-right text-[var(--color-text-tertiary)]">
                        <ArrowRight2 size={16} color="currentColor" className="inline" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ListBody>
        <ListPagination page={page} pages={pages} total={total} noun="batch" hrefFor={(n) => href({ page: String(n) })} />
      </section>

      {drawer?.batch ? (
        <RouteDrawer
          title={drawer.batch.variantLabel}
          description={`Batch received ${fmtDate(drawer.batch.purchaseDate)}${drawer.batch.supplierName ? ` from ${drawer.batch.supplierName}` : ""}`}
          closeHref={closeHref}
        >
          <AdjustBatchForm key={drawer.batch.id} batch={drawer.batch} closeHref={closeHref} />
        </RouteDrawer>
      ) : null}
    </div>
  );
}

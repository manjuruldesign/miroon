import Link from "next/link";
import { ArrowRight2, Box1 } from "@/lib/iconsax";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";
import { formatBDT } from "@/lib/dashboard/format";
import type { CategoryCard } from "@/lib/catalog/queries";

export function priceRange(min: number | null, max: number | null) {
  if (min === null || max === null) return "—";
  if (min === max) return formatBDT(min);
  return `${formatBDT(min)} – ${formatBDT(max)}`;
}

/** A category on the Products landing page: photos, counts, stock and price range. Opens its product list. */
export function CategoryCardView({ card: c }: { card: CategoryCard }) {
  return (
    <Link
      href={`/admin/products?category=${c.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-3xl)] border border-transparent bg-[var(--color-bg-primary)] transition-[border-color,box-shadow] hover:border-[var(--color-brand-200)] hover:shadow-[var(--shadow-lg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]"
    >
      <div className="grid aspect-[16/9] grid-cols-3 grid-rows-[minmax(0,1fr)] gap-[2px] overflow-hidden bg-[var(--color-bg-secondary)]">
        {c.images.length ? (
          c.images.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- admin thumbnails from storage or /public
            <img key={src} src={src} alt="" loading="lazy" className={cn("h-full min-h-0 w-full object-cover", c.images.length === 1 && "col-span-3 object-contain", c.images.length === 2 && i === 0 && "col-span-2")} />
          ))
        ) : (
          <span className="col-span-3 flex items-center justify-center text-[var(--color-text-tertiary)]">
            <Box1 size={32} variant="Bulk" color="currentColor" />
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-[var(--spacing-md)] p-[var(--spacing-xl)]">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="truncate text-[length:var(--text-lg)] font-medium text-[var(--color-text-primary)]">{c.name}</h2>
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
              {c.products} product{c.products === 1 ? "" : "s"} · {c.active} active
            </p>
          </div>
          <ArrowRight2 size={20} color="currentColor" className="mt-1 shrink-0 text-[var(--color-text-tertiary)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--color-brand-text)]" />
        </div>
        <dl className="mt-auto grid grid-cols-2 gap-[var(--spacing-md)] border-t border-[var(--color-border-default)] pt-[var(--spacing-md)] text-[length:var(--text-xs)]">
          <div>
            <dt className="text-[var(--color-text-tertiary)]">In stock</dt>
            <dd className="text-[length:var(--text-sm)] font-medium tabular-nums text-[var(--color-text-primary)]">{c.stock} units</dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-tertiary)]">Price range</dt>
            <dd className="truncate text-[length:var(--text-sm)] font-medium tabular-nums text-[var(--color-text-primary)]">{priceRange(c.minPrice, c.maxPrice)}</dd>
          </div>
        </dl>
        {c.hidden || c.drafts || c.outOfStock ? (
          <div className="flex flex-wrap gap-1.5">
            {c.outOfStock ? <Badge tone="warning">{c.outOfStock} out of stock</Badge> : null}
            {c.drafts ? <Badge tone="neutral">{c.drafts} draft{c.drafts === 1 ? "" : "s"}</Badge> : null}
            {c.hidden ? <Badge tone="neutral">Hidden from menu</Badge> : null}
          </div>
        ) : null}
      </div>
    </Link>
  );
}

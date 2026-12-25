import Link from "next/link";
import { cn } from "@/lib/cn";
import { buttonVariants } from "@/components/ui/button";

/**
 * Standard for every admin list (orders, products, customers, transactions…):
 * 8 rows per page, a body that keeps the same height whether the page is full, part-full
 * or empty, and a pagination bar that's always there (Previous / Next disabled when
 * there's nowhere to go).
 */
export const LIST_PAGE_SIZE = 8;

/** Table header (~44px) + 8 rows (up to 64px each), so a full page and an empty one match. */
const BODY_MIN_H = "min-h-[556px]";

export function paginate<T>(rows: T[], pageParam: string | number | undefined, size = LIST_PAGE_SIZE) {
  const total = rows.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(pages, Math.max(1, Number(pageParam) || 1));
  return { page, pages, total, rows: rows.slice((page - 1) * size, page * size) };
}

/** Wraps the table or the empty state so both take the height of a full page. */
export function ListBody({ children, empty = false, className }: { children: React.ReactNode; empty?: boolean; className?: string }) {
  return (
    <div className={cn("flex flex-col", BODY_MIN_H, empty && "items-center justify-center [&>*]:w-full", className)}>
      {children}
    </div>
  );
}

const pagerBtn = cn(buttonVariants({ variant: "secondary", size: "xsmall" }));

function PagerLink({ href, disabled, children }: { href: string; disabled: boolean; children: React.ReactNode }) {
  if (disabled)
    return (
      <span aria-disabled="true" className={cn(pagerBtn, "pointer-events-none cursor-not-allowed opacity-40")}>
        {children}
      </span>
    );
  return (
    <Link href={href} scroll={false} className={pagerBtn}>
      {children}
    </Link>
  );
}

export function ListPagination({
  page,
  pages,
  total,
  hrefFor,
  size = LIST_PAGE_SIZE,
  noun = "result",
  extra,
  className,
}: {
  page: number;
  pages: number;
  total: number;
  hrefFor: (page: number) => string;
  size?: number;
  /** Singular noun for the count, e.g. "order". */
  noun?: string;
  /** Optional text after the count (e.g. a total). */
  extra?: React.ReactNode;
  className?: string;
}) {
  const from = total === 0 ? 0 : (page - 1) * size + 1;
  const to = Math.min(page * size, total);
  return (
    <nav
      aria-label="Pagination"
      className={cn("flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border-default)] px-[var(--spacing-xl)] py-3", className)}
    >
      <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
        {total === 0 ? `No ${noun}s` : `Showing ${from}–${to} of ${total} ${noun}${total === 1 ? "" : "s"}`}
        {extra}
      </p>
      <div className="flex items-center gap-2">
        <PagerLink href={hrefFor(page - 1)} disabled={page <= 1}>
          Previous
        </PagerLink>
        <span className="min-w-[48px] text-center text-[length:var(--text-sm)] tabular-nums text-[var(--color-text-secondary)]">
          {page} / {pages}
        </span>
        <PagerLink href={hrefFor(page + 1)} disabled={page >= pages}>
          Next
        </PagerLink>
      </div>
    </nav>
  );
}

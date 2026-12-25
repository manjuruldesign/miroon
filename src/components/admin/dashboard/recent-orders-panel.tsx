"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/button";
import { Bag, ArrowDown2 } from "@/lib/iconsax";
import { ProductThumb } from "@/components/admin/product-thumb";
import { Skeleton } from "@/components/admin/dashboard/skeleton";
import { PanelErrorState } from "@/components/admin/dashboard/panel-error-state";
import type { PanelState } from "@/components/admin/dashboard/sales-trend-chart";
import { formatBDT, formatOrderStatus, formatRelativeTime, type RecentOrderRow } from "@/lib/dashboard/format";

const STATUS_CLASSES: Record<string, string> = {
  pending: "bg-[var(--color-status-warning-bg-subtle)] text-[var(--color-status-warning-text)]",
  confirmed: "bg-[var(--color-status-success-bg-subtle)] text-[var(--color-status-success-text)]",
  shipped: "bg-[var(--color-status-success-bg-subtle)] text-[var(--color-status-success-text)]",
  delivered: "bg-[var(--color-status-success-bg-subtle)] text-[var(--color-status-success-text)]",
  cancelled: "bg-[var(--color-status-error-bg-subtle)] text-[var(--color-status-error-text)]",
  returned: "bg-[var(--color-status-error-bg-subtle)] text-[var(--color-status-error-text)]",
};

export function RecentOrdersPanel({
  state,
  page,
  onPageChange,
  onRetry,
  onShowLast7Days,
}: {
  state: PanelState<{ rows: RecentOrderRow[]; page: number; pageCount: number }>;
  page: number;
  onPageChange: (page: number) => void;
  onRetry: () => void;
  onShowLast7Days: () => void;
}) {
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)] shadow-[var(--shadow-xs)]">
      <div className="flex items-center justify-between">
        <h3 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">Recent orders</h3>
        <Link
          href="/admin/orders"
          className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline"
        >
          View all
        </Link>
      </div>

      {state.status === "loading" ? (
        <div className="flex flex-col gap-[var(--spacing-md)]">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : state.status === "error" ? (
        <PanelErrorState
          title="Couldn't load recent orders"
          description="Try again, or open Orders to see the full list."
          onRetry={onRetry}
        />
      ) : state.status === "empty" ? (
        <div className="flex flex-col items-center justify-center gap-[var(--spacing-lg)] py-[var(--spacing-5xl)] text-center">
          <span className="flex size-12 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-brand-50)] text-[var(--color-brand-text)]">
            <Bag variant="Bold" size={24} color="currentColor" />
          </span>
          <div>
            <p className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">No new orders today</p>
            <p className="mt-1 max-w-[320px] text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--color-text-secondary)]">
              Switch to 7 days to see recent orders, or add a phone order by hand.
            </p>
          </div>
          <Button variant="secondary" size="small" onClick={onShowLast7Days}>
            Show last 7 days
          </Button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-[length:var(--text-sm)]">
              <thead>
                <tr className="border-b border-[var(--color-border-subtle)] text-[var(--color-text-tertiary)]">
                  <th className="py-[var(--spacing-md)] font-medium">Customer</th>
                  <th className="py-[var(--spacing-md)] font-medium">Items</th>
                  <th className="py-[var(--spacing-md)] font-medium">Total</th>
                  <th className="py-[var(--spacing-md)] font-medium">Status</th>
                  <th className="py-[var(--spacing-md)] font-medium">Placed</th>
                </tr>
              </thead>
              <tbody>
                {state.data.rows.map((order) => (
                  <tr key={order.id} className="border-b border-[var(--color-border-subtle)] last:border-b-0">
                    <td className="py-[var(--spacing-md)] text-[var(--color-text-primary)]">
                      <span className="flex items-center gap-3">
                        <ProductThumb src={order.imageUrl} />
                        {order.customerName}
                      </span>
                    </td>
                    <td className="py-[var(--spacing-lg)] text-[var(--color-text-secondary)]">{order.itemCount}</td>
                    <td className="py-[var(--spacing-lg)] font-medium text-[var(--color-text-primary)]">
                      {formatBDT(order.total)}
                    </td>
                    <td className="py-[var(--spacing-lg)]">
                      <span
                        className={cn(
                          "rounded-[var(--radius-full)] px-[var(--spacing-lg)] py-1 text-[length:var(--text-xs)] font-medium",
                          STATUS_CLASSES[order.status]
                        )}
                      >
                        {formatOrderStatus(order.status)}
                      </span>
                    </td>
                    <td className="py-[var(--spacing-lg)] whitespace-nowrap text-[var(--color-text-tertiary)]">
                      {formatRelativeTime(order.placedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {state.data.pageCount > 1 ? (
            <div className="flex items-center justify-between pt-[var(--spacing-md)]">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => onPageChange(page - 1)}
                className="flex items-center gap-1 rounded-[var(--radius-md)] px-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-secondary)] disabled:pointer-events-none disabled:opacity-40"
              >
                <ArrowDown2 variant="Linear" size={16} color="currentColor" className="rotate-90" />
                Previous
              </button>
              <span className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
                Page {page + 1} of {state.data.pageCount}
              </span>
              <button
                type="button"
                disabled={page + 1 >= state.data.pageCount}
                onClick={() => onPageChange(page + 1)}
                className="flex items-center gap-1 rounded-[var(--radius-md)] px-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-secondary)] disabled:pointer-events-none disabled:opacity-40"
              >
                Next
                <ArrowDown2 variant="Linear" size={16} color="currentColor" className="-rotate-90" />
              </button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

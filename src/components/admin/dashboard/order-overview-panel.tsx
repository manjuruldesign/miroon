"use client";

import { cn } from "@/lib/cn";
import { Skeleton } from "@/components/admin/dashboard/skeleton";
import { PanelErrorState } from "@/components/admin/dashboard/panel-error-state";
import type { PanelState } from "@/components/admin/dashboard/sales-trend-chart";
import type { OrderOverviewRow, OrderStatus } from "@/lib/dashboard/format";

const ROW_COLOR: Record<string, string> = {
  pending: "bg-[var(--color-status-warning-solid)]",
  confirmed: "bg-[var(--color-brand-300)]",
  shipped: "bg-[var(--color-brand-400)]",
  delivered: "bg-[var(--color-status-success-solid)]",
  "cancelled / returned": "bg-[var(--color-status-error-solid)]",
};

export function OrderOverviewPanel({
  state,
  onRetry,
}: {
  state: PanelState<{ rows: OrderOverviewRow[]; total: number }>;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)] shadow-[var(--shadow-xs)]">
      <h3 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">Order overview</h3>

      {state.status === "loading" ? (
        <div className="flex flex-col gap-[var(--spacing-lg)]">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      ) : state.status === "error" ? (
        <PanelErrorState
          title="Couldn't load order overview"
          description="Try again, or open Orders to see the full list."
          onRetry={onRetry}
        />
      ) : state.status === "empty" ? (
        <p className="py-[var(--spacing-3xl)] text-center text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
          No orders in this range yet.
        </p>
      ) : (
        <div className="flex flex-col gap-[var(--spacing-lg)]">
          {state.data.rows.map((row) => {
            const pct = state.data.total > 0 ? (row.count / state.data.total) * 100 : 0;
            return (
              <div key={row.label} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-[length:var(--text-sm)]">
                  <span className="text-[var(--color-text-secondary)]">{row.label}</span>
                  <span className="font-medium text-[var(--color-text-primary)]">{row.count}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-[var(--radius-full)] bg-[var(--color-bg-tertiary)]">
                  <div
                    className={cn("h-full rounded-[var(--radius-full)]", ROW_COLOR[row.label.toLowerCase()])}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export type { OrderStatus };

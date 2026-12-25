"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { DollarCircle } from "@/lib/iconsax";
import { Skeleton } from "@/components/admin/dashboard/skeleton";
import { PanelErrorState } from "@/components/admin/dashboard/panel-error-state";
import { formatBDT, type SalesTrendPoint } from "@/lib/dashboard/format";

export type PanelState<T> =
  | { status: "loading" }
  | { status: "error" }
  | { status: "empty" }
  | { status: "success"; data: T };

export function SalesTrendChart({
  state,
  onRetry,
}: {
  state: PanelState<SalesTrendPoint[]>;
  onRetry: () => void;
}) {
  const [hovered, setHovered] = React.useState<number | null>(null);

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)] shadow-[var(--shadow-xs)]">
      <h3 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">Sales trend</h3>

      {state.status === "loading" ? (
        <div className="flex h-56 items-end gap-2">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="w-full" style={{ height: `${30 + ((i * 17) % 60)}%` }} />
          ))}
        </div>
      ) : state.status === "error" ? (
        <PanelErrorState
          title="Sales trend unavailable"
          description="We couldn't reach the sales service. Try again in a moment."
          onRetry={onRetry}
        />
      ) : state.status === "empty" ? (
        <div className="flex flex-col items-center justify-center gap-[var(--spacing-lg)] py-[var(--spacing-5xl)] text-center">
          <span className="flex size-12 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-brand-50)] text-[var(--color-brand-text)]">
            <DollarCircle variant="Bold" size={24} color="currentColor" />
          </span>
          <div>
            <p className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">No sales today yet</p>
            <p className="mt-1 max-w-[320px] text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--color-text-secondary)]">
              The last order came in yesterday. Today&apos;s hourly sales will show here.
            </p>
          </div>
        </div>
      ) : (
        <SalesBars points={state.data} hovered={hovered} onHover={setHovered} />
      )}
    </div>
  );
}

function SalesBars({
  points,
  hovered,
  onHover,
}: {
  points: SalesTrendPoint[];
  hovered: number | null;
  onHover: (i: number | null) => void;
}) {
  const max = Math.max(1, ...points.map((p) => p.value));
  // Thin out labels when there are many bars (30-day view) so they don't collide.
  const labelStride = points.length > 14 ? Math.ceil(points.length / 10) : 1;

  return (
    <div className="relative">
      <div className="flex h-56 items-end gap-1.5 border-b border-[var(--color-border-subtle)]">
        {points.map((p, i) => {
          const heightPct = Math.max(2, (p.value / max) * 100);
          return (
            <div
              key={i}
              className="group relative flex h-full flex-1 items-end"
              onMouseEnter={() => onHover(i)}
              onMouseLeave={() => onHover(null)}
            >
              <div
                className={cn(
                  "w-full rounded-t-[var(--radius-xs)] transition-colors",
                  p.isToday
                    ? "bg-[var(--color-brand-bg)]"
                    : "bg-[var(--color-brand-bg-subtle)] group-hover:bg-[var(--color-brand-bg-hover)]"
                )}
                style={{ height: `${heightPct}%` }}
              />
              {hovered === i ? (
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--color-neutral-900)] px-[var(--spacing-md)] py-[var(--spacing-xs)] text-[length:var(--text-xs)] font-medium text-[var(--color-neutral-0)] shadow-[var(--shadow-md)]">
                  {formatBDT(p.value)}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <div className="mt-[var(--spacing-md)] flex gap-1.5">
        {points.map((p, i) => (
          <div key={i} className="flex-1 text-center text-[length:var(--text-xxs)] text-[var(--color-text-tertiary)]">
            {i % labelStride === 0 ? p.label : ""}
          </div>
        ))}
      </div>
    </div>
  );
}

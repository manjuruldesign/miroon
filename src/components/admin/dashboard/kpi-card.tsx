import type { Icon } from "iconsax-react";
import { Skeleton } from "@/components/admin/dashboard/skeleton";

export interface KpiCardProps {
  label: string;
  icon: Icon;
  state: "loading" | "error" | "success";
  value?: string;
  deltaPct?: number | null;
  deltaLabel?: string;
  /** For costs and liabilities a fall is good news, so the delta pill flips colour. */
  goodWhenDown?: boolean;
}

// deltaPct, deltaLabel and goodWhenDown are still accepted so callers needn't change; cards no longer show comparisons.
export function KpiCard({ label, icon: Icon, state, value }: KpiCardProps) {
  return (
    <div className="flex min-h-[148px] flex-1 flex-col justify-between gap-[var(--spacing-2xl)] self-stretch rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]">
      <div className="flex items-start justify-between gap-[var(--spacing-md)]">
        <span className="text-[length:var(--text-sm)] font-medium leading-[var(--leading-sm)] text-[var(--color-text-secondary)]">{label}</span>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-neutral-200)] bg-[var(--color-bg-primary)] text-[var(--color-brand-500)] shadow-[0px_1px_2px_rgba(16,24,40,0.06)]">
          <Icon size={20} color="currentColor" variant="Bold" />
        </span>
      </div>

      {state === "loading" ? (
        <Skeleton className="h-9 w-28" />
      ) : state === "error" ? (
        <span className="text-[30px] leading-[38px] text-[var(--color-text-disabled)]">—</span>
      ) : (
        <span className="text-[30px] leading-[38px] tabular-nums text-[var(--color-text-primary)]">{value}</span>
      )}
    </div>
  );
}

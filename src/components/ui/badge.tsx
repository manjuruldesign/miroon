import { cn } from "@/lib/cn";

/**
 * Status pill — same visual family as the dashboard KPI delta pill and
 * Alert's status colors, generalized for table rows (product status,
 * order status, stock level, etc).
 */
export type BadgeTone = "brand" | "success" | "warning" | "error" | "neutral";

const TONE_CLASSES: Record<BadgeTone, string> = {
  brand: "bg-[var(--color-brand-50)] text-[var(--color-brand-600)]",
  success: "bg-[var(--color-success-100)] text-[var(--color-success-900)]",
  warning: "bg-[var(--color-warning-100)] text-[var(--color-warning-800)]",
  error: "bg-[var(--color-status-error-bg-subtle)] text-[var(--color-status-error-text)]",
  neutral: "bg-[var(--color-neutral-100)] text-[var(--color-neutral-700)]",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1 rounded-[var(--radius-full)] px-[var(--spacing-md)] py-[var(--spacing-xxs)] text-[length:var(--text-xs)] font-medium leading-[var(--leading-xs)] whitespace-nowrap",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

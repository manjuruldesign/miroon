// Server-safe building blocks for Finance pages, built on the existing admin card and type styles.
import Link from "next/link";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/finance/types";

export const FCARD = "flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-[var(--spacing-lg)]">
      <div>
        <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)] text-[var(--color-text-primary)]">
          {title}
        </h1>
        <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{description}</p>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-[var(--spacing-md)]">{actions}</div> : null}
    </div>
  );
}

export function CardTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-[var(--spacing-md)]">
      <h2 className="text-[length:var(--text-md)] font-medium leading-[var(--leading-md)] text-[var(--color-text-primary)]">{children}</h2>
      {action}
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline">
      {children}
    </Link>
  );
}

/** Statement line: label on the left, amount on the right. `level` controls emphasis. */
export function StatementLine({
  label,
  amount,
  previous,
  level = "item",
  deduct,
  note,
}: {
  label: React.ReactNode;
  amount: number;
  previous?: number;
  level?: "item" | "subtotal" | "total";
  deduct?: boolean;
  note?: string;
}) {
  const show = (n: number) => (deduct && n !== 0 ? `(${formatTaka(Math.abs(n))})` : formatTaka(n));
  return (
    <div
      className={cn(
        "grid grid-cols-[1fr_auto] items-baseline gap-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-sm)] leading-[var(--leading-sm)] sm:grid-cols-[1fr_140px_140px]",
        level === "item" && "pl-[var(--spacing-xl)] text-[var(--color-text-secondary)]",
        level === "subtotal" && "border-t border-[var(--color-border-subtle)] font-medium text-[var(--color-text-primary)]",
        level === "total" && "border-t-2 border-[var(--color-border-default)] text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]"
      )}
    >
      <span>
        {label}
        {note ? <span className="block text-[length:var(--text-xs)] font-normal text-[var(--color-text-tertiary)]">{note}</span> : null}
      </span>
      <span className={cn("text-right tabular-nums", amount < 0 && level !== "item" && "text-[var(--color-status-error-text)]")}>{show(amount)}</span>
      {previous !== undefined ? (
        <span className="hidden text-right tabular-nums text-[var(--color-text-tertiary)] sm:block">{show(previous)}</span>
      ) : (
        <span className="hidden sm:block" />
      )}
    </div>
  );
}

/** Info card: label top left, optional icon top right, value bottom left. `hint` is accepted but not shown. */
export function MetricTile({ label, value, icon: Icon }: { label: string; value: string; hint?: string; icon?: import("@/lib/iconsax").Icon }) {
  return (
    <div className="flex h-full min-h-[132px] flex-col justify-between gap-[var(--spacing-xl)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]">
      <div className="flex items-start justify-between gap-[var(--spacing-md)]">
        <span className="text-[length:var(--text-sm)] font-medium leading-[var(--leading-sm)] text-[var(--color-text-secondary)]">{label}</span>
        {Icon ? (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-neutral-200)] text-[var(--color-brand-500)] shadow-[0px_1px_2px_rgba(16,24,40,0.06)]">
            <Icon size={18} color="currentColor" variant="Bold" />
          </span>
        ) : null}
      </div>
      <span className="text-[30px] leading-[38px] tabular-nums text-[var(--color-text-primary)]">{value}</span>
    </div>
  );
}

export function TableShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
      <table className="w-full min-w-[720px] text-left">{children}</table>
    </div>
  );
}

export const TH = "px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-xs)] font-medium text-[var(--color-text-secondary)] whitespace-nowrap";
export const TD = "px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]";
export const TR = "border-b border-[var(--color-border-default)] last:border-b-0 hover:bg-[var(--color-bg-secondary)]";

export function NoAccess() {
  return (
    <div className={cn(FCARD, "items-center py-[var(--spacing-8xl)] text-center")}>
      <p className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">Finance is owner-only</p>
      <p className="max-w-[360px] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
        Ask the store owner if you need to record an expense or see a report.
      </p>
    </div>
  );
}

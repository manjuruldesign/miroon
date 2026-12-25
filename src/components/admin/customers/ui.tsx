import Link from "next/link";
import type { Icon } from "iconsax-react";
import { cn } from "@/lib/cn";
import { SEGMENT_LABEL, type Segment } from "@/lib/customers/types";
import { CustomersViewSelect } from "@/components/admin/customers/view-select";

export const CARD = "rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]";
export const H1 =
  "text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)] text-[var(--color-text-primary)]";

export const bdt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;
export const shortDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });

export type CustomersTab = "overview" | "list" | "segments" | "duplicates" | "archived";

/** Page title, subtitle, a view dropdown (All customers · Segments · Duplicates · Archived) and actions. */
export function CustomersHeader({
  title,
  subtitle,
  actions,
  active,
  counts,
}: {
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
  active: CustomersTab;
  counts: { customers: number; duplicates: number; archived: number };
}) {
  const withCount = (label: string, n: number) => (n > 0 ? `${label} (${n})` : label);
  const views = [
    { value: "list", label: withCount("All customers", counts.customers), href: "/admin/customers" },
    { value: "segments", label: "Segments", href: "/admin/customers/segments" },
    { value: "duplicates", label: withCount("Duplicates", counts.duplicates), href: "/admin/customers/duplicates" },
    { value: "archived", label: withCount("Archived", counts.archived), href: "/admin/customers/archived" },
  ];
  return (
    <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
      <div>
        <h1 className={H1}>{title}</h1>
        <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{subtitle}</p>
      </div>
      <div className="flex flex-wrap items-center gap-[var(--spacing-md)]">
        <CustomersViewSelect value={active === "overview" ? "list" : active} options={views} />
        {actions}
      </div>
    </div>
  );
}

export function StatCard({
  icon: IconComp,
  label,
  value,
  href,
  hrefLabel,
  dot,
}: {
  icon?: Icon;
  label: string;
  value: React.ReactNode;
  caption?: string;
  href?: string;
  hrefLabel?: string;
  dot?: boolean;
}) {
  return (
    <div className={cn(CARD, "flex min-h-[148px] flex-col justify-between gap-[var(--spacing-2xl)] p-[var(--spacing-2xl)]")}>
      <div className="flex items-start justify-between gap-2">
        <span className="flex items-center gap-2 text-[length:var(--text-sm)] font-medium text-[var(--color-text-secondary)]">
          {label}
          {dot && <span className="size-2 rounded-full bg-[var(--color-warning-500)]" aria-hidden />}
        </span>
        {IconComp ? (
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[var(--color-neutral-200)] text-[var(--color-brand-500)] shadow-[0px_1px_2px_rgba(16,24,40,0.06)]">
            <IconComp size={20} color="currentColor" variant="Bold" />
          </span>
        ) : null}
      </div>
      <div className="flex items-end justify-between gap-[var(--spacing-md)]">
        <span className="text-[30px] leading-[38px] text-[var(--color-text-primary)]">{value}</span>
        <span className="flex flex-col items-end gap-0.5 text-right">
          {href && hrefLabel && (
            <Link href={href} className="text-[length:var(--text-xs)] font-medium text-[var(--color-warning-700)] hover:underline">
              {hrefLabel}
            </Link>
          )}
        </span>
      </div>
    </div>
  );
}

const SEGMENT_STYLE: Record<Segment, string> = {
  vip: "bg-[var(--color-brand-50)] text-[var(--color-brand-600)]",
  inactive: "bg-[var(--color-warning-100)] text-[var(--color-warning-800)]",
  returning: "bg-[var(--color-success-100)] text-[var(--color-success-900)]",
  new: "border border-[var(--color-border-default)] text-[var(--color-text-primary)]",
  one_order: "border border-[var(--color-border-default)] text-[var(--color-text-secondary)]",
  no_orders: "bg-[var(--color-neutral-100)] text-[var(--color-neutral-700)]",
};

export function SegmentBadge({ segment }: { segment: Segment }) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center rounded-full px-[var(--spacing-md)] py-[var(--spacing-xxs)] text-[length:var(--text-xs)] font-medium whitespace-nowrap",
        SEGMENT_STYLE[segment]
      )}
    >
      {SEGMENT_LABEL[segment]}
    </span>
  );
}

export function Initials({ name, size = 36 }: { name: string; size?: number }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
  return (
    <span
      style={{ width: size, height: size }}
      className="flex shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-50)] text-[length:var(--text-xs)] font-medium text-[var(--color-brand-600)]"
      aria-hidden
    >
      {letters || "?"}
    </span>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn(CARD, "flex flex-col gap-[var(--spacing-lg)] p-[var(--spacing-xl)]", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">{title}</h2>
          {subtitle && <p className="mt-0.5 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export const smallBtn =
  "inline-flex h-12 items-center justify-center rounded-full border border-[var(--color-border-default)] px-5 text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-bg-secondary)]";

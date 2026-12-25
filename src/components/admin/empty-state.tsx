import Link from "next/link";
import type { Icon } from "iconsax-react";

/**
 * Generic "nothing here yet" state for list pages — mirrors PanelErrorState's
 * shape. Deliberately a plain Server Component (Link instead of a Button +
 * onClick) so list pages that are themselves server components can render
 * it with no client-boundary needed.
 */
export function EmptyState({
  icon: IconComp,
  title,
  description,
  actionLabel,
  actionHref,
}: {
  icon: Icon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] py-[var(--spacing-8xl)] text-center">
      <span className="flex size-12 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-brand-50)] text-[var(--color-brand-500)]">
        <IconComp variant="Bulk" size={24} color="currentColor" />
      </span>
      <div>
        <p className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">{title}</p>
        <p className="mt-1 max-w-[320px] text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--color-text-secondary)]">
          {description}
        </p>
      </div>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-neutral-0)] bg-[var(--color-brand-bg)] px-[var(--spacing-xl)] text-[length:var(--text-sm)] leading-[var(--leading-sm)] font-medium text-[var(--color-brand-on-brand)] shadow-[0px_2px_6px_0px_rgba(183,183,183,0.3)] transition-colors hover:bg-[var(--color-brand-bg-hover)]"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

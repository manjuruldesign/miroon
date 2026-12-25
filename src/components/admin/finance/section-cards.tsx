import Link from "next/link";
import type { Icon } from "@/lib/iconsax";
import { ArrowRight2 } from "@/lib/iconsax";
import { cn } from "@/lib/cn";

export interface SectionCard {
  href: string;
  title: string;
  description: string;
  icon: Icon;
  /** Key figure for the page, e.g. "৳12,400 payable" or "3 due". */
  stat?: string;
  /** Draws attention when something needs doing. */
  alert?: boolean;
}

/** Landing grid for a section with several pages: one card per page, like the product category cards. */
export function SectionCards({ cards, label }: { cards: SectionCard[]; label: string }) {
  return (
    <nav aria-label={label} className="grid grid-cols-1 gap-[var(--spacing-md)] sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((c) => (
        <Link
          key={c.href}
          href={c.href}
          className="group flex items-start gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)] outline-none transition-shadow hover:shadow-[var(--shadow-sm)] focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-brand-50)] text-[var(--color-brand-text)]">
            <c.icon variant="Bulk" size={22} color="currentColor" />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-[var(--spacing-xxs)]">
            <span className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)] group-hover:text-[var(--color-brand-text)]">{c.title}</span>
            <span className="text-[length:var(--text-xs)] leading-[var(--leading-xs)] text-[var(--color-text-secondary)]">{c.description}</span>
            {c.stat ? (
              <span
                className={cn(
                  "mt-[var(--spacing-xs)] w-fit rounded-full px-2.5 py-0.5 text-[length:var(--text-xs)] font-medium tabular-nums",
                  c.alert ? "bg-[var(--color-warning-50)] text-[var(--color-warning-800)]" : "bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)]"
                )}
              >
                {c.stat}
              </span>
            ) : null}
          </span>
          <ArrowRight2 size={16} color="currentColor" className="mt-1 shrink-0 text-[var(--color-icon-secondary)]" />
        </Link>
      ))}
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

/** Pill tabs for a Finance sub-section. The first tab is the section root and matches only exactly, unless `exact: false`. */
export function SectionTabs({ label, tabs }: { label: string; tabs: { href: string; label: string; exact?: boolean }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="-mx-1 flex print:hidden gap-[var(--spacing-xs)] overflow-x-auto px-1 pb-1">
      {tabs.map((t, i) => {
        const active = (t.exact ?? i === 0) ? pathname === t.href : pathname === t.href || pathname.startsWith(`${t.href}/`);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "shrink-0 whitespace-nowrap rounded-[var(--radius-full)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] font-medium leading-[var(--leading-sm)] tracking-[-0.1px] transition-colors",
              active
                ? "bg-[var(--color-brand-50)] text-[var(--color-brand-text)]"
                : "bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]"
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}

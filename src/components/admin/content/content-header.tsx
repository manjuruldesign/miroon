import Link from "next/link";
import { cn } from "@/lib/cn";

export type ContentTab = "overview" | "homepage" | "banners" | "pages" | "sharing" | "media";

export function ContentHeader({
  title,
  subtitle,
  active,
  actions,
  counts,
}: {
  title: string;
  subtitle: string;
  active: ContentTab;
  actions?: React.ReactNode;
  counts?: Partial<Record<ContentTab, number>>;
}) {
  const tabs: { key: ContentTab; label: string; href: string }[] = [
    { key: "overview", label: "Overview", href: "/admin/content" },
    { key: "homepage", label: "Homepage", href: "/admin/content/homepage" },
    { key: "banners", label: "Banners", href: "/admin/content/banners" },
    { key: "pages", label: "Pages & SEO", href: "/admin/content/pages" },
    { key: "sharing", label: "Social sharing", href: "/admin/content/sharing" },
    { key: "media", label: "Media", href: "/admin/content/media" },
  ];
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)] text-[var(--color-text-primary)]">{title}</h1>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{subtitle}</p>
        </div>
        {actions && <div className="flex flex-wrap gap-[var(--spacing-md)]">{actions}</div>}
      </div>
      <nav aria-label="Content sections" className="flex gap-1 overflow-x-auto rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] px-[var(--spacing-xl)]">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={active === t.key ? "page" : undefined}
            className={cn(
              "-mb-px flex shrink-0 items-center gap-2 border-b-2 px-[var(--spacing-lg)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] font-medium",
              active === t.key ? "border-[var(--color-brand-bg)] text-[var(--color-brand-text)]" : "border-transparent text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]"
            )}
          >
            {t.label}
            {counts?.[t.key] ? (
              <span className="rounded-full bg-[var(--color-neutral-100)] px-1.5 text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{counts[t.key]}</span>
            ) : null}
          </Link>
        ))}
      </nav>
    </div>
  );
}

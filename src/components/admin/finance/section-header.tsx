"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft2 } from "@/lib/iconsax";

export interface SectionPage {
  href: string;
  title: string;
  /** Short subtitle, a few words. */
  subtitle: string;
}

/**
 * Header for a section whose landing page is a grid of cards. On the landing page it shows the
 * section title; on a page inside it, a link back to the section and that page's own title.
 */
export function SectionHeader({ root, pages, backOnly = false }: { root: SectionPage; pages: SectionPage[]; /** Pages draw their own titles; only add the back link inside the section. */ backOnly?: boolean }) {
  const pathname = usePathname();
  const page = pathname === root.href ? null : [...pages].sort((a, b) => b.href.length - a.href.length).find((p) => pathname === p.href || pathname.startsWith(`${p.href}/`));
  const current = page ?? root;
  if (backOnly && !page) return null;
  return (
    <div className="flex flex-col gap-[var(--spacing-sm)] print:hidden">
      {page ? (
        <Link href={root.href} className="flex w-fit items-center gap-1 text-[length:var(--text-sm)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]">
          <ArrowLeft2 size={16} color="currentColor" /> {root.title}
        </Link>
      ) : null}
      {backOnly ? null : (
      <div>
        <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)] text-[var(--color-text-primary)]">{current.title}</h1>
        <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{current.subtitle}</p>
      </div>
      )}
    </div>
  );
}

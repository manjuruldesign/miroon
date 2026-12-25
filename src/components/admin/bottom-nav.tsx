"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { MOBILE_TABS } from "@/components/admin/nav-items";
import { HambergerMenu } from "@/lib/iconsax";

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function BottomNav({ onMoreClick }: { onMoreClick: () => void }) {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-[var(--color-border-default)] bg-[var(--color-bg-primary)] pb-[env(safe-area-inset-bottom)] lg:hidden">
      {MOBILE_TABS.map((item) => {
        const Icon = item.icon;
        const active = isActive(pathname, item.href);
        if (item.disabled) {
          return (
            <span
              key={item.href}
              className="flex flex-1 flex-col items-center gap-0.5 py-[var(--spacing-md)] text-[length:var(--text-xxs)] text-[var(--color-text-disabled)]"
              title="Coming soon"
            >
              <Icon variant="Bulk" size={20} color="currentColor" />
              {item.label}
            </span>
          );
        }
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 py-[var(--spacing-md)] text-[length:var(--text-xxs)]",
              active ? "text-[var(--color-brand-text)]" : "text-[var(--color-text-secondary)]"
            )}
          >
            <Icon variant="Bulk" size={20} color="currentColor" />
            {item.label}
          </Link>
        );
      })}
      <button
        type="button"
        onClick={onMoreClick}
        className="flex flex-1 flex-col items-center gap-0.5 py-[var(--spacing-md)] text-[length:var(--text-xxs)] text-[var(--color-text-secondary)]"
      >
        <HambergerMenu variant="Linear" size={20} color="currentColor" />
        More
      </button>
    </nav>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logout } from "@/lib/iconsax";
import { PRIMARY_NAV, SECONDARY_NAV, navForRole, withNavBadges } from "@/components/admin/nav-items";
import { AdminNavButton, AdminNavGroup, AdminNavLink, isNavActive } from "@/components/admin/admin-nav-item";
import type { NavBadgeCounts } from "@/components/admin/admin-shell";

/** Admin brand row — Figma 4208:81440. The asset is the exported 224×40 brand frame, used as-is. */
export function AdminBrand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link href="/admin" onClick={onNavigate} aria-label="MIROON admin overview" className="flex h-10 w-full shrink-0 items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/admin/brand.svg" alt="MIROON" width={224} height={40} className="h-10 w-[224px] max-w-full" />
    </Link>
  );
}

/** Admin sidebar — Figma 4208:81439. 256px wide, 16px × 24px padding, 24px between brand, nav and log out. */
export function Sidebar({
  onLogoutClick,
  navBadges,
  isOwner,
}: {
  onLogoutClick: () => void;
  navBadges?: NavBadgeCounts;
  isOwner: boolean;
}) {
  const pathname = usePathname();
  const nav = [...navForRole(withNavBadges(PRIMARY_NAV, navBadges), isOwner), ...SECONDARY_NAV];

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col gap-[var(--spacing-3xl)] overflow-y-auto bg-[var(--color-bg-primary)] px-[var(--spacing-xl)] py-[var(--spacing-3xl)] lg:flex">
      <AdminBrand />

      <nav aria-label="Admin" className="flex w-full flex-col gap-[var(--spacing-xs)]">
        {nav.map((item) => (
          item.children ? (
            <AdminNavGroup key={item.href} item={item} pathname={pathname} />
          ) : (
            <AdminNavLink key={item.href} item={item} active={isNavActive(pathname, item.href)} />
          )
        ))}
      </nav>

      <div className="min-h-0 flex-1" aria-hidden />

      <AdminNavButton icon={Logout} label="Log out" onClick={onLogoutClick} />
    </aside>
  );
}

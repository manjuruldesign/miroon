"use client";

import { usePathname } from "next/navigation";
import { XClose } from "@/components/ui/x-close";
import { Logout } from "@/lib/iconsax";
import { PRIMARY_NAV, SECONDARY_NAV, navForRole, withNavBadges } from "@/components/admin/nav-items";
import { AdminNavButton, AdminNavGroup, AdminNavLink, isNavActive } from "@/components/admin/admin-nav-item";
import { AdminBrand } from "@/components/admin/sidebar";
import type { NavBadgeCounts } from "@/components/admin/admin-shell";

/** Mobile version of the Figma sidebar (4208:81439), same rows, in a slide-over. */
export function MobileDrawer({
  open,
  onClose,
  onLogoutClick,
  navBadges,
  isOwner,
}: {
  open: boolean;
  onClose: () => void;
  onLogoutClick: () => void;
  navBadges?: NavBadgeCounts;
  isOwner: boolean;
}) {
  const pathname = usePathname();
  const nav = [...navForRole(withNavBadges(PRIMARY_NAV, navBadges), isOwner), ...SECONDARY_NAV];
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden">
      <div className="absolute inset-0 bg-[var(--color-neutral-950)]/40" onClick={onClose} />
      <div className="relative flex h-full w-64 max-w-[85vw] flex-col gap-[var(--spacing-3xl)] overflow-y-auto bg-[var(--color-bg-primary)] px-[var(--spacing-xl)] py-[var(--spacing-3xl)] shadow-[var(--shadow-2xl)]">
        <div className="relative">
          <AdminBrand onNavigate={onClose} />
          <XClose onClick={onClose} label="Close navigation menu" className="absolute right-0 top-1/2 -translate-y-1/2" />
        </div>
        <nav aria-label="Admin" className="flex w-full flex-col gap-[var(--spacing-xs)]">
          {nav.map((item) => (
            item.children ? (
            <AdminNavGroup key={item.href} item={item} pathname={pathname} onNavigate={onClose} />
          ) : (
            <AdminNavLink key={item.href} item={item} active={isNavActive(pathname, item.href)} onNavigate={onClose} />
          )
          ))}
        </nav>
        <div className="min-h-0 flex-1" aria-hidden />
        <AdminNavButton
          icon={Logout}
          label="Log out"
          onClick={() => {
            onClose();
            onLogoutClick();
          }}
        />
      </div>
    </div>
  );
}

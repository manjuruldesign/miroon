"use client";

import * as React from "react";
import { Sidebar } from "@/components/admin/sidebar";
import { TopBar, type AdminUser } from "@/components/admin/top-bar";
import { MobileDrawer } from "@/components/admin/mobile-drawer";
import { BottomNav } from "@/components/admin/bottom-nav";
import { LogoutConfirmDialog } from "@/components/admin/logout-confirm-dialog";

export interface NavBadgeCounts {
  orders: number;
  inventory: number;
}

export function AdminShell({
  user,
  navBadges,
  children,
}: {
  user: AdminUser;
  navBadges?: NavBadgeCounts;
  children: React.ReactNode;
}) {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [logoutOpen, setLogoutOpen] = React.useState(false);

  // Figma 4208:81438: linear, top to bottom, #FFF9FB 0% → #FDF1F4 100%, pinned to the viewport so long pages keep the full fade.
  return (
    <div className="admin-ui flex min-h-screen bg-[#F7F7F5]">
      <Sidebar onLogoutClick={() => setLogoutOpen(true)} navBadges={navBadges} isOwner={user.role === "admin"} />

      <div className="flex min-h-screen w-full min-w-0 flex-col">
        <TopBar user={user} onLogoutClick={() => setLogoutOpen(true)} onMenuClick={() => setDrawerOpen(true)} />
        <main className="flex-1 px-[var(--spacing-xl)] py-[var(--spacing-2xl)] pb-24 lg:px-[var(--spacing-3xl)] lg:py-[var(--spacing-3xl)] lg:pb-[var(--spacing-3xl)]">
          <div className="mx-auto w-full max-w-[1152px]">{children}</div>
        </main>
      </div>

      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onLogoutClick={() => setLogoutOpen(true)}
        navBadges={navBadges}
        isOwner={user.role === "admin"}
      />
      <BottomNav onMoreClick={() => setDrawerOpen(true)} />
      <LogoutConfirmDialog open={logoutOpen} onClose={() => setLogoutOpen(false)} />
    </div>
  );
}

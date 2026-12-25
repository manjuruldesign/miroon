"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Award, Bag2, Headphone, Heart, Location, Logout, Setting2, User } from "@/lib/iconsax";
import type { Icon } from "iconsax-react";
import { LogoutConfirm } from "../logout-confirm";
import { ACCOUNT_ORDERS, formatNumber, POINTS, POINTS_ENABLED } from "@/lib/storefront/account";
import { useBag } from "@/components/storefront/bag-store";
import { usePoints } from "./points-store";
import { usePlacedOrders } from "./orders-store";
import { UserAvatar } from "../user-avatar";

type Item = { href: string; label: string; icon: Icon; count?: string };

/** Figma "Sidebar" (4474:10801) — shared by every account page. */
export function AccountSidebar({ fullName }: { fullName: string }) {
  const pathname = usePathname();
  const { balance } = usePoints();
  const { wishlist } = useBag();
  const placed = usePlacedOrders();
  const inFlight = [...placed, ...ACCOUNT_ORDERS].filter(
    (o) => o.status !== "delivered" && o.status !== "returned"
  ).length;
  const tier = POINTS.tier === "Member" ? "MIROON member" : `${POINTS.tier} member`;

  const items: Item[] = [
    { href: "/account", label: "আমার অ্যাকাউন্ট", icon: User },
    { href: "/account/orders", label: "আমার অর্ডার", icon: Bag2, count: inFlight ? String(inFlight) : undefined },
    ...(POINTS_ENABLED ? [{ href: "/account/points", label: "MIROON points", icon: Award, count: formatNumber(balance) }] : []),
    { href: "/account/addresses", label: "ঠিকানা", icon: Location },
    { href: "/account/wishlist", label: "উইশলিস্ট", icon: Heart, count: wishlist.length ? String(wishlist.length) : undefined },
    { href: "/account/settings", label: "সেটিংস", icon: Setting2 },
    { href: "/account/help", label: "সাহায্য", icon: Headphone },
  ];

  const [confirmOut, setConfirmOut] = useState(false);
  const logOut = () => setConfirmOut(true);

  const itemBase =
    "flex shrink-0 items-center gap-2 rounded-full px-4 py-3 text-sm font-medium leading-5 tracking-[-0.1px] transition-colors lg:w-full";

  return (
    <aside className="flex w-full flex-col gap-5 rounded-3xl border border-[#e1e4ea] bg-white p-4 shadow-[0px_2px_4px_0px_rgba(27,28,29,0.04)] md:p-6 lg:w-[300px] lg:shrink-0">
      <div className="flex items-center gap-3 rounded-2xl border border-[#f2a39e] bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,#fff5f0_57.75%),linear-gradient(90deg,#fff_0%,#fff_100%)] p-4">
        <UserAvatar size={40} />
        <div className="flex min-w-0 flex-col gap-0.5 tracking-[-0.1px]">
          <p className="truncate text-base font-medium leading-6 text-[#181b25]">{fullName}</p>
          <div className="flex items-center gap-1 text-[#750d2e]">
            {/* eslint-disable-next-line @next/next/no-img-element -- exact supplied SVG */}
            <img src="/icons/star-brand.svg" alt="" width={12} height={12} className="size-3 shrink-0" />
            <p className="truncate text-xs leading-4">
              {POINTS_ENABLED ? `${tier} · ${formatNumber(balance)} points` : "MIROON সদস্য"}
            </p>
          </div>
        </div>
      </div>

      <nav aria-label="অ্যাকাউন্ট" className="-mx-1 flex gap-1 overflow-x-auto px-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
        {items.map((item) => {
          const active = item.href === "/account" ? pathname === "/account" : pathname.startsWith(item.href);
          const IconC = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`${itemBase} ${
                active ? "bg-[#fdf1f4] text-[#750d2e]" : "text-[#525866] hover:bg-[#f9f9fb] hover:text-[#181b25]"
              }`}
            >
              <IconC size={20} variant="Bulk" className="shrink-0" />
              <span className="whitespace-nowrap lg:flex-1">{item.label}</span>
              {item.count && (
                <span className="rounded-full bg-[#f2f5f8] px-1.5 py-0.5 text-xs font-medium leading-4 text-[#525866]">
                  {item.count}
                </span>
              )}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={logOut}
          className={`${itemBase} text-[#525866] hover:bg-[#f9f9fb] hover:text-[#181b25]`}
        >
          <Logout size={20} variant="Bulk" className="shrink-0" />
          <span className="whitespace-nowrap text-left lg:flex-1">লগআউট</span>
        </button>
      </nav>
      <LogoutConfirm open={confirmOut} onClose={() => setConfirmOut(false)} redirectTo="/login" />
    </aside>
  );
}

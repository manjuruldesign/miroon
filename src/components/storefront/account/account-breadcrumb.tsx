"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LABELS: Record<string, string> = {
  orders: "আমার অর্ডার",
  addresses: "ঠিকানা",
  points: "MIROON points",
  wishlist: "উইশলিস্ট",
  settings: "সেটিংস",
  help: "সাহায্য",
};

export function AccountBreadcrumb() {
  const pathname = usePathname();
  const sub = pathname.split("/")[2];
  const crumbs: { label: string; href?: string }[] = [{ label: "হোম", href: "/" }];
  if (sub && LABELS[sub]) {
    crumbs.push({ label: "আমার অ্যাকাউন্ট", href: "/account" }, { label: LABELS[sub] });
  } else {
    crumbs.push({ label: "আমার অ্যাকাউন্ট" });
  }
  return (
    <nav aria-label="Breadcrumb" className="flex items-start gap-2 whitespace-nowrap text-sm leading-5 tracking-[-0.1px]">
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
        return (
          <span key={c.label} className="flex items-center gap-2">
            {c.href && !last ? (
              <Link href={c.href} className="text-[#717784] transition-colors hover:text-[#181b25]">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className={`text-[#181b25] ${crumbs.length > 2 ? "font-medium" : ""}`}>
                {c.label}
              </span>
            )}
            {!last && <span className="text-[#717784]">/</span>}
          </span>
        );
      })}
    </nav>
  );
}

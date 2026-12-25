"use client";

import { StorePhone, useStoreConfig } from "@/components/storefront/store-config";
import { XClose } from "@/components/ui/x-close";

import Link from "next/link";
import { WHOLESALE_LIVE } from "@/lib/storefront/partners";
import { CUSTOM_FRAME_LABEL, CUSTOM_FRAME_PATH, NIKAHNAMA_LABEL, NIKAHNAMA_PATH } from "@/lib/storefront/custom-frames-shared";
import { GIFT_BUILDER_LABEL, GIFT_BUILDER_PATH } from "@/lib/gifts/shared";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight2, Bag, HambergerMenu, Headphone, Heart, User} from "@/lib/iconsax";
import type { ListingCategory } from "@/lib/storefront/listing";

const GIFT_PRINT_LINKS = [
  { href: CUSTOM_FRAME_PATH, label: CUSTOM_FRAME_LABEL },
  { href: NIKAHNAMA_PATH, label: NIKAHNAMA_LABEL },
];

const ACCOUNT = [
  { href: "/account", label: "আমার অ্যাকাউন্ট", icon: User },
  { href: "/account/orders", label: "আমার অর্ডার", icon: Bag },
  { href: "/account/wishlist", label: "উইশলিস্ট", icon: Heart },
  { href: "/account/help", label: "সাহায্য", icon: Headphone },
];

/** Hamburger + slide-in drawer replacing the mega menu below the lg breakpoint. */
export function MobileNav({ categories = [] }: { categories?: ListingCategory[] }) {
  const { menu, giftBuilder } = useStoreConfig();
  const giftLinks = giftBuilder ? [{ href: GIFT_BUILDER_PATH, label: GIFT_BUILDER_LABEL }, ...GIFT_PRINT_LINKS] : GIFT_PRINT_LINKS;
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Close whenever the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        aria-label="মেনু খুলুন"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className="flex size-10 items-center justify-center rounded-full bg-[#f9f9f9] text-[#0c0a20] lg:hidden"
      >
        <HambergerMenu size={20} variant="Linear" />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[80] lg:hidden" role="dialog" aria-modal="true" aria-label="মেনু">
            <div className="absolute inset-0 animate-[fadeIn_150ms_ease-out] bg-[rgba(12,10,32,0.5)]" onClick={() => setOpen(false)} />
            <nav className="absolute inset-y-0 right-0 flex w-[min(360px,88vw)] animate-[drawerIn_200ms_ease-out] flex-col overflow-y-auto bg-white shadow-[0px_24px_56px_0px_rgba(26,5,15,0.25)]">
              <div className="flex items-center justify-between border-b border-[#f3f3f4] px-5 py-4">
                <p className="text-base font-medium text-[#181b25]">মেনু</p>
                <XClose label="মেনু বন্ধ করুন" onClick={() => setOpen(false)} />
              </div>

              <div className="flex flex-col px-3 py-3">
                <p className="px-2 pb-1 pt-2 text-xs font-medium uppercase tracking-[0.08em] text-[#717784]">কেনাকাটা</p>
                {menu.map((n) => {
                  const count = categories.find((c) => c.slug === n.slug)?.count;
                  const active = pathname === `/category/${n.slug}`;
                  return (
                    <Fragment key={n.slug}>
                    <Link
                      href={`/category/${n.slug}`}
                      className={`flex items-center justify-between rounded-xl px-3 py-3 text-base ${
                        active ? "bg-[#fdf1f4] font-medium text-[#750d2e]" : "text-[#181b25] hover:bg-[#f9f9fb]"
                      }`}
                    >
                      <span>{n.label}</span>
                      <span className="flex items-center gap-2 text-sm text-[#717784]">
                        {count !== undefined && count}
                        <ArrowRight2 data-motion="slide" size={16} variant="Linear" />
                      </span>
                    </Link>
                    {n.slug === "gift-box" &&
                      giftLinks.map((l) => {
                        const subActive = pathname.startsWith(l.href);
                        return (
                          <Link
                            key={l.href}
                            href={l.href}
                            className={`ml-4 flex items-center justify-between rounded-xl px-3 py-2.5 text-[15px] ${
                              subActive ? "bg-[#fdf1f4] font-medium text-[#750d2e]" : "text-[#525866] hover:bg-[#f9f9fb] hover:text-[#181b25]"
                            }`}
                          >
                            <span>{l.label}</span>
                            <ArrowRight2 data-motion="slide" size={16} variant="Linear" />
                          </Link>
                        );
                      })}
                    </Fragment>
                  );
                })}
              </div>

              <div className="mx-5 h-px bg-[#f3f3f4]" />

              <div className="flex flex-col px-3 py-3">
                <p className="px-2 pb-1 pt-2 text-xs font-medium uppercase tracking-[0.08em] text-[#717784]">অ্যাকাউন্ট</p>
                {ACCOUNT.map((a) => {
                  const IconC = a.icon;
                  return (
                    <Link key={a.href} href={a.href} className="flex items-center gap-3 rounded-xl px-3 py-3 text-base text-[#525866] hover:bg-[#f9f9fb] hover:text-[#181b25]">
                      <IconC size={20} variant="Linear" />
                      {a.label}
                    </Link>
                  );
                })}
              </div>

              <div className="mt-auto flex flex-col gap-2 border-t border-[#f3f3f4] p-5 text-sm text-[#717784]">
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <Link href="/our-story" className="hover:text-[#181b25]">আমাদের গল্প</Link>
                  <Link href="/faqs" className="hover:text-[#181b25]">সাধারণ জিজ্ঞাসা</Link>
                  <Link href="/contact" className="hover:text-[#181b25]">যোগাযোগ</Link>
                  {WHOLESALE_LIVE && <Link href="/partner-with-us/wholesale" className="hover:text-[#181b25]">হোলসেল</Link>}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1">
                  <Link href="/privacy-policy" className="hover:text-[#181b25]">প্রাইভেসি</Link>
                  <Link href="/returns-exchanges" className="hover:text-[#181b25]">রিটার্ন</Link>
                  <Link href="/terms" className="hover:text-[#181b25]">শর্তাবলি</Link>
                </div>
                <StorePhone className="text-[#181b25]" />
              </div>
            </nav>
          </div>,
          document.body
        )}
    </>
  );
}

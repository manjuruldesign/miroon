"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight2, Minus, Truck } from "@/lib/iconsax";
import { BagIcon, HeartIcon } from "./nav-icons";
import { useNavPopover } from "./nav-popover";
import {
  cartCount,
  cartSubtotal,
  moveWishlistToCart,
  lineKey,
  removeLine,
  removeFromWishlist,
  syncBag,
  useBag,
} from "./bag-store";
import { type BagSeed } from "@/lib/storefront/bag";
import { useDeliveryRules } from "@/components/storefront/store-config";
import { formatBDT } from "@/lib/storefront/account";
import { giftEditHref, giftSummary } from "@/lib/gifts/shared";

/**
 * Navbar wishlist + cart previews (Figma 4476:136455 → 4433:10635, 4433:10888).
 * Clicking the heart or bag opens a 380px preview under the icon; one navbar
 * popover is open at a time.
 */
export function NavBag({ signedIn, seed }: { signedIn: boolean; seed: BagSeed }) {
  useEffect(() => syncBag(signedIn, seed), [signedIn, seed]);
  return (
    <>
      <WishlistPreview signedIn={signedIn} />
      <CartPreview signedIn={signedIn} />
    </>
  );
}

/* ------------------------------------------------------------------ shell */

function usePopover(id: string) {
  const [open, setOpen] = useState(false);
  const [top, setTop] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useNavPopover(id, open, close, ref);
  const toggle = () => {
    const r = ref.current?.getBoundingClientRect();
    setTop(r ? r.bottom + 8 : null);
    setOpen((o) => !o);
  };
  return { open, close, toggle, ref, top };
}

function Trigger({
  label,
  count,
  open,
  onClick,
  children,
}: {
  label: string;
  count: number;
  open: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const text = count > 9 ? "9+" : String(count);
  // Pop the badge when the count changes after mount (not on every page load).
  const prev = useRef(count);
  const [bump, setBump] = useState(0);
  useEffect(() => {
    if (prev.current !== count) {
      prev.current = count;
      setBump((b) => b + 1);
    }
  }, [count]);
  return (
    <button
      type="button"
      aria-label={`${label} (${count})`}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={onClick}
      className={`flex size-10 shrink-0 items-center justify-center rounded-full text-[#0c0a20] transition-colors ${
        open ? "bg-[#f2f2f3]" : "bg-[#f9f9f9] hover:bg-[#f2f2f3]"
      }`}
    >
      <span className="relative flex size-5 items-center justify-center">
        {children}
        <span
          key={bump}
          aria-hidden
          className={`absolute -right-1 -top-1 flex h-3 ${bump ? "animate-[badgePop_320ms_cubic-bezier(0.2,0.8,0.2,1)]" : ""} items-center justify-center rounded-full bg-[#b84050] text-[7px] font-semibold leading-none text-white ${
            text.length > 1 ? "min-w-3 px-[2px]" : "w-3"
          }`}
        >
          {text}
        </span>
      </span>
    </button>
  );
}

function Panel({ label, top, children }: { label: string; top: number | null; children: ReactNode }) {
  return (
    <div
      role="dialog"
      aria-label={label}
      style={{ ["--pop-top" as string]: top !== null ? `${top}px` : "120px" }}
      className="fixed inset-x-3 top-[var(--pop-top)] z-[60] flex animate-[modalIn_150ms_ease-out] flex-col gap-1 overflow-hidden rounded-[20px] border border-[#f3f3f4] bg-[#f9f9f9] shadow-[0px_40px_96px_-8px_rgba(88,92,95,0.2)] sm:absolute sm:inset-x-auto sm:right-0 sm:top-[calc(100%+4px)] sm:w-[380px]"
    >
      {children}
    </div>
  );
}

const card = "bg-white shadow-[0px_3px_8px_0px_rgba(0,0,0,0.05)]";

function Header({ title, sub, action }: { title: string; sub: string; action?: ReactNode }) {
  return (
    <div className={`${card} flex items-center gap-2 p-5`}>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 tracking-[-0.1px]">
        <p className="text-lg font-medium leading-7 text-[#181b25]">{title}</p>
        <p className="text-sm leading-5 text-[#717784]">{sub}</p>
      </div>
      {action}
    </div>
  );
}

function Thumb({ src, alt }: { src: string | null; alt: string }) {
  return (
    <div className="relative size-[60px] shrink-0 overflow-hidden rounded-xl bg-[#f9f9f9]">
      {src && <Image src={src} alt={alt} fill sizes="60px" className="object-cover" />}
    </div>
  );
}

const secondaryBtn =
  "flex h-11 flex-1 items-center justify-center rounded-full border border-[#e1e4ea] bg-white px-4 text-sm font-medium leading-5 tracking-[-0.1px] text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f5f7fa]";
const primaryBtn =
  "flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#89122e] px-4 text-sm font-medium leading-5 tracking-[-0.1px] text-white transition-colors hover:bg-[#750d2e] disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]";
const linkCls = "shrink-0 text-sm font-medium leading-5 tracking-[-0.1px] text-[#750d2e] underline underline-offset-2 hover:text-[#89122e]";

function Empty({ title, text, icon, children }: { title: string; text: string; icon?: ReactNode; children: ReactNode }) {
  return (
    <>
      <div className={`${card} flex flex-col items-center gap-1 px-5 py-8 text-center tracking-[-0.1px]`}>
        {icon && (
          <span aria-hidden className="mb-3 flex size-14 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
            {icon}
          </span>
        )}
        <p className="text-base font-medium leading-6 text-[#181b25]">{title}</p>
        <p className="max-w-[280px] text-sm leading-5 text-[#717784]">{text}</p>
      </div>
      <div className={`${card} flex gap-2.5 px-5 py-4`}>{children}</div>
    </>
  );
}

/* --------------------------------------------------------------- wishlist */

function WishlistPreview({ signedIn }: { signedIn: boolean }) {
  const { wishlist } = useBag();
  const { open, close, toggle, ref, top } = usePopover("wishlist");
  const shown = wishlist.slice(0, 3);
  const n = wishlist.length;

  return (
    <div ref={ref} className="sm:relative">
      <Trigger label="উইশলিস্ট" count={n} open={open} onClick={toggle}>
        <HeartIcon />
      </Trigger>
      {open && (
        <Panel label="উইশলিস্ট" top={top}>
          {!signedIn ? (
            <Empty icon={<HeartIcon size={26} />} title="পছন্দের পণ্য সেভ করুন" text="উইশলিস্ট রাখতে লগইন করুন। সেভ করা পণ্যে ছাড় এলে আমরা জানাব।">
              <Link href="/login?next=/account/wishlist" onClick={close} className={secondaryBtn}>লগইন</Link>
              <Link href="/signup?next=/account/wishlist" onClick={close} className={primaryBtn}>অ্যাকাউন্ট খুলুন</Link>
            </Empty>
          ) : n === 0 ? (
            <Empty icon={<HeartIcon size={26} />} title="উইশলিস্ট খালি" text="যেকোনো পণ্যের হার্ট চাপুন, পরে দেখার জন্য এখানে থাকবে।">
              <Link href="/search" onClick={close} className={primaryBtn}>পণ্য দেখুন</Link>
            </Empty>
          ) : (
            <>
              <Header
                title="উইশলিস্ট"
                sub={`${n}টি পণ্য সেভ করা`}
                action={<Link href="/account/wishlist" onClick={close} className={linkCls}>সব দেখুন</Link>}
              />
              <ul className={`${card} flex flex-col px-5 py-2`}>
                {shown.map((w, i) => (
                  <li key={w.slug} className={`flex items-center gap-3.5 py-3 ${i > 0 ? "border-t border-[#f2f5f8]" : ""}`}>
                    <Link href={`/product/${w.slug}`} onClick={close} className="flex min-w-0 flex-1 items-center gap-3.5">
                      <Thumb src={w.image} alt={w.name} />
                      <div className="flex min-w-0 flex-1 flex-col gap-1 tracking-[-0.1px]">
                        <p className="truncate text-base font-medium leading-6 text-[#181b25]">{w.name}</p>
                        {w.price !== null && (
                          <p className="flex items-center gap-1.5 whitespace-nowrap">
                            {w.compareAt !== null && w.compareAt > w.price ? (
                              <>
                                <span className="text-sm font-medium leading-5 text-[#d54033]">{formatBDT(w.price)}</span>
                                <span className="text-xs leading-4 text-[#99a0ae] line-through">{formatBDT(w.compareAt)}</span>
                              </>
                            ) : (
                              <span className="text-sm font-medium leading-5 text-[#d54033]">{formatBDT(w.price)}</span>
                            )}
                          </p>
                        )}
                      </div>
                    </Link>
                    <button
                      type="button"
                      aria-label={`${w.name} উইশলিস্ট থেকে সরান`}
                      onClick={() => removeFromWishlist(w.slug)}
                      className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#89122e] text-white transition-colors hover:bg-[#750d2e]"
                    >
                      <Minus size={18} variant="Linear" color="currentColor" />
                    </button>
                  </li>
                ))}
              </ul>
              <div className={`${card} flex gap-2.5 px-5 py-4`}>
                <Link href="/account/wishlist" onClick={close} className={secondaryBtn}>উইশলিস্ট দেখুন</Link>
                <button type="button" onClick={moveWishlistToCart} className={primaryBtn}>সব কার্টে যোগ করুন</button>
              </div>
            </>
          )}
        </Panel>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------- cart */

function CartPreview({ signedIn }: { signedIn: boolean }) {
  const rules = useDeliveryRules();
  const { cart } = useBag();
  const { open, close, toggle, ref, top } = usePopover("cart");
  useEffect(() => {
    const onOpen = () => {
      if (!open) toggle();
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("miroon:open-cart", onOpen);
    return () => window.removeEventListener("miroon:open-cart", onOpen);
  }, [open, toggle]);
  const count = cartCount(cart);
  const subtotal = cartSubtotal(cart);
  const FREE_DELIVERY_MIN = Math.max(1, rules.freeMin);
  const remaining = Math.max(0, FREE_DELIVERY_MIN - subtotal);
  const progress = Math.min(1, subtotal / FREE_DELIVERY_MIN);

  return (
    <div ref={ref} className="sm:relative">
      <Trigger label="কার্ট" count={count} open={open} onClick={toggle}>
        <BagIcon />
      </Trigger>
      {open && (
        <Panel label="কার্ট" top={top}>
          {cart.length === 0 ? (
            <Empty icon={<BagIcon size={26} />} title="কার্ট খালি" text="পছন্দের পণ্য যোগ করুন, এখানে অপেক্ষা করবে।">
              <Link href="/search" onClick={close} className={primaryBtn}>পণ্য দেখুন</Link>
            </Empty>
          ) : (
            <>
              <Header
                title="আপনার কার্ট"
                sub={`${count}টি পণ্য`}
                action={<Link href="/cart" onClick={close} className={linkCls}>কার্ট এডিট করুন</Link>}
              />
              <ul className={`${card} flex max-h-[270px] flex-col overflow-y-auto px-5 py-2`}>
                {cart.map((l, i) => (
                  <li key={lineKey(l)} className={`flex items-center gap-3.5 py-3 ${i > 0 ? "border-t border-[#f2f5f8]" : ""}`}>
                    <Link href={l.gift ? giftEditHref(l) : `/product/${l.slug}`} onClick={close} className="flex min-w-0 flex-1 items-center gap-3.5">
                      <Thumb src={l.image} alt={l.name} />
                      <div className="flex min-w-0 flex-1 flex-col gap-1 tracking-[-0.1px]">
                        <p className="truncate text-base font-medium leading-6 text-[#181b25]">{l.name}</p>
                        <p className="truncate text-sm leading-5 text-[#717784]">
                          {[l.variant, l.gift && giftSummary(l.gift), `Qty ${l.qty}`].filter(Boolean).join("  ·  ")}
                        </p>
                      </div>
                    </Link>
                    <div className="flex shrink-0 flex-col items-end gap-1.5 whitespace-nowrap font-medium">
                      <span className="text-base leading-6 tracking-[-0.1px] text-[#d54033]">{formatBDT(l.price * l.qty)}</span>
                      <button
                        type="button"
                        onClick={() => removeLine(l)}
                        aria-label={`${l.name} কার্ট থেকে সরান`}
                        className="text-xs leading-4 tracking-[-0.1px] text-[#717784] underline underline-offset-2 hover:text-[#d54033]"
                      >
                        সরান
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              <div className={`${card} flex flex-col gap-3.5 px-5 py-4`}>
                {rules.hasFreeDelivery && (
                <div className="flex flex-col gap-2 rounded-xl bg-[#fdf1f4] px-3 py-2.5">
                  <p className="flex items-center gap-2 text-xs leading-4 tracking-[-0.1px] text-[#181b25]">
                    <Truck size={16} variant="Linear" color="#750d2e" className="shrink-0" />
                    {remaining > 0 ? (
                      <span>
                        আর <span className="font-medium text-[#d54033]">{formatBDT(remaining)}</span> কিনলে ডেলিভারি ফ্রি · {rules.freeLabel}
                      </span>
                    ) : (
                      <span>ডেলিভারি ফ্রি পাচ্ছেন · {rules.freeLabel}</span>
                    )}
                  </p>
                  <div className="h-1 w-full overflow-hidden rounded-[2px] bg-white">
                    <div className="h-1 rounded-[2px] bg-[#89122e] transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
                  </div>
                </div>
                )}
                <div className="flex items-center justify-between gap-3 tracking-[-0.1px]">
                  <div className="flex flex-col gap-0.5">
                    <p className="text-base font-medium leading-6 text-[#181b25]">সাবটোটাল</p>
                    <p className="text-xs leading-4 text-[#717784]">ডেলিভারি চার্জ চেকআউটে যোগ হবে</p>
                  </div>
                  <p className="text-lg font-medium leading-7 text-[#d54033]">{formatBDT(subtotal)}</p>
                </div>
                <div className="flex gap-2.5 border-t border-[#f2f5f8] pt-3.5">
                  <Link href="/cart" onClick={close} className={secondaryBtn}>কার্ট দেখুন</Link>
                  <Link href="/checkout" onClick={close} className={primaryBtn}>
                    চেকআউট
                    <ArrowRight2 data-motion="slide" size={18} variant="Linear" color="currentColor" />
                  </Link>
                </div>
              </div>
            </>
          )}
        </Panel>
      )}
    </div>
  );
}

"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight2, Award, Box, Truck } from "@/lib/iconsax";
import { cartCount, cartSubtotal, useBag } from "@/components/storefront/bag-store";
import { useDeliveryRules } from "@/components/storefront/store-config";
import { bdt, btnPrimary, btnSecondary, CloseButton, Dialog } from "./shared";

export type AddedItem = { name: string; meta: string; qty: number; price: number; compareAt: number | null; image: string | null };

/** Figma "Added to your bag" (4419:28358). */
export function AddedToCartModal({ item, onClose }: { item: AddedItem; onClose: () => void }) {
  const { cart } = useBag();
  const count = cartCount(cart);
  const subtotal = cartSubtotal(cart);
  const rules = useDeliveryRules();
  const FREE_DELIVERY_MIN = Math.max(1, rules.freeMin);
  const remaining = Math.max(0, FREE_DELIVERY_MIN - subtotal);
  const points = rules.pointsEarned(subtotal);

  return (
    <Dialog open onClose={onClose} label="Added to your cart" className="max-w-[480px]">
      <div className="flex items-center gap-3 py-5 pl-6 pr-4">
        <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
          <circle cx="14" cy="14" r="14" fill="#3d8b2f" />
          <path d="M8.5 14.5l3.5 3.5 7.5-8" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <h2 className="flex-1 text-lg font-medium leading-7 tracking-[-0.1px] text-[#181b25]">কার্টে যোগ হয়েছে</h2>
        <CloseButton onClick={onClose} className="!size-8 !bg-[#f3f3f4]" />
      </div>
      <div className="h-px w-full bg-[#f2f5f8]" />
      <div className="flex flex-col gap-5 overflow-y-auto p-6">
        <div className="flex items-center gap-4">
          <span className="relative size-[88px] shrink-0 overflow-hidden rounded-[14px] bg-[#f9f9f9]">
            {item.image && <Image src={item.image} alt="" fill sizes="88px" className="object-cover" />}
          </span>
          <div className="flex min-w-0 flex-1 flex-col items-start gap-1 tracking-[-0.1px]">
            <p className="w-full truncate text-base font-medium leading-6 text-[#181b25]">{item.name}</p>
            {item.meta && <p className="text-sm leading-5 text-[#717784]">{item.meta}</p>}
            <span className="rounded-[6px] bg-[#f5f7fa] px-2 py-0.5 text-xs font-medium leading-4 text-[#525866]">Qty {item.qty}</span>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-0.5 whitespace-nowrap tracking-[-0.1px]">
            <span className="text-base font-medium leading-6 text-[#d54033]">{bdt(item.price * item.qty)}</span>
            {item.compareAt !== null && item.compareAt > item.price && <s className="text-xs leading-4 text-[#99a0ae]">{bdt(item.compareAt * item.qty)}</s>}
          </div>
        </div>

        {rules.hasFreeDelivery && (
        <div className="flex flex-col gap-2.5 rounded-[14px] bg-[#fdf1f4] px-4 py-3.5">
          <p className="flex items-center gap-2.5 text-sm leading-5 tracking-[-0.1px] text-[#181b25]">
            <Truck size={18} variant="Linear" color="#750d2e" className="shrink-0" />
            {remaining > 0 ? (
              <span>
                আর <span className="font-medium text-[#d54033]">{bdt(remaining)}</span> কিনলে ডেলিভারি ফ্রি · {rules.freeLabel}
              </span>
            ) : (
              <span>ডেলিভারি ফ্রি পাচ্ছেন · {rules.freeLabel}</span>
            )}
          </p>
          <span className="h-1.5 w-full overflow-hidden rounded-[3px] bg-white">
            <span className="block h-1.5 rounded-[3px] bg-[#89122e]" style={{ width: `${Math.min(1, subtotal / FREE_DELIVERY_MIN) * 100}%` }} />
          </span>
        </div>
        )}

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between tracking-[-0.1px]">
            <span className="text-base leading-6 text-[#525866]">
              কার্ট সাবটোটাল ({count}টি পণ্য)
            </span>
            <span className="text-lg font-medium leading-7 text-[#d54033]">{bdt(subtotal)}</span>
          </div>
          {points > 0 && (
            <p className="flex items-center gap-1.5 text-sm font-medium leading-5 tracking-[-0.1px] text-[#750d2e]">
              <Award size={16} variant="Linear" color="currentColor" />
              এই কার্টে {points} MIROON পয়েন্ট পাবেন
            </p>
          )}
        </div>
      </div>
      <div className="flex gap-3 px-6 pb-6">
        <button type="button" onClick={onClose} className={btnSecondary}>
          কেনাকাটা চালিয়ে যান
        </button>
        <Link href="/cart" className={btnPrimary}>
          কার্ট দেখুন
          <ArrowRight2 data-motion="slide" size={20} variant="Linear" color="currentColor" />
        </Link>
      </div>
      <div className="flex justify-center pb-5">
        <Link href="/checkout" className="text-sm font-medium leading-5 tracking-[-0.1px] text-[#181b25] underline underline-offset-2">
          অথবা এখনই চেকআউট করুন
        </Link>
      </div>
    </Dialog>
  );
}

/* ---------------------------------------------------------------- share */

function Logo({ name }: { name: string }) {
  const s = { width: 20, height: 20 };
  switch (name) {
    case "WhatsApp":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-hidden>
          <path fill="#25D366" d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2z" />
          <path fill="#fff" d="M16.9 14.4c-.3-.1-1.6-.8-1.8-.9s-.4-.1-.6.1-.7.9-.8 1-.3.2-.6.1a6.8 6.8 0 01-3.4-3c-.3-.4.3-.4.7-1.4a.5.5 0 000-.5l-.8-2c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.6 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.2 2.2 2.2 0 00.1-1.2c0-.2-.3-.3-.5-.4z" />
        </svg>
      );
    case "Messenger":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-hidden>
          <defs>
            <linearGradient id="msg" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor="#0099FF" />
              <stop offset=".6" stopColor="#A033FF" />
              <stop offset="1" stopColor="#FF5280" />
            </linearGradient>
          </defs>
          <path fill="url(#msg)" d="M12 2C6.4 2 2 6.1 2 11.6c0 2.9 1.2 5.4 3.2 7.1V22l3-1.7c.9.3 1.8.4 2.8.4 5.6 0 10-4.1 10-9.6S17.6 2 12 2z" />
          <path fill="#fff" d="M6 14.6l3-4.7a1.5 1.5 0 012.2-.4l2.4 1.8a.6.6 0 00.7 0l3.2-2.4c.4-.3 1 .2.7.6l-3 4.7a1.5 1.5 0 01-2.2.4l-2.4-1.8a.6.6 0 00-.7 0L6.7 15.2c-.4.3-1-.2-.7-.6z" />
        </svg>
      );
    case "Facebook":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="12" r="10" fill="#1877F2" />
          <path fill="#fff" d="M13.4 22v-7.1h2.4l.4-2.8h-2.8v-1.8c0-.8.2-1.4 1.4-1.4h1.5V6.4a20 20 0 00-2.2-.1c-2.2 0-3.6 1.3-3.6 3.7v2.1H8v2.8h2.5V22z" />
        </svg>
      );
    case "Instagram":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-hidden>
          <defs>
            <linearGradient id="ig" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor="#FFD600" />
              <stop offset=".5" stopColor="#FF0069" />
              <stop offset="1" stopColor="#7638FA" />
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#ig)" />
          <circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" strokeWidth="1.8" />
          <circle cx="17.3" cy="6.7" r="1.2" fill="#fff" />
        </svg>
      );
    case "X/Twitter":
      return (
        <svg {...s} viewBox="0 0 24 24" aria-hidden>
          <circle cx="12" cy="12" r="9" fill="#000" />
          <path fill="#fff" d="M13.1 11.3l3.6-4.1h-.9l-3.1 3.6-2.5-3.6H7.3l3.8 5.5-3.8 4.4h.9l3.3-3.8 2.6 3.8h2.9zm-1.2 1.4l-.4-.5-3-4.4h1.3l2.5 3.5.4.5 3.2 4.6h-1.3z" />
        </svg>
      );
    default:
      return (
        <svg {...s} viewBox="0 0 24 24" aria-hidden>
          <rect x="2" y="2" width="20" height="20" rx="3" fill="#0A66C2" />
          <path fill="#fff" d="M7.2 9.6h2.3V17H7.2zm1.1-3.6a1.3 1.3 0 110 2.6 1.3 1.3 0 010-2.6zM11 9.6h2.2v1h.1a2.4 2.4 0 012.2-1.2c2.3 0 2.8 1.5 2.8 3.5V17H16v-3.6c0-.9 0-2-1.2-2s-1.4 1-1.4 2V17H11z" />
        </svg>
      );
  }
}

export type ShareProduct = { slug: string; name: string; price: number | null; compareAt: number | null; image: string | null; rating: number; reviews: number };

/** Figma "Share this product" (4419:28619). */
export function ShareModal({ product, onClose }: { product: ShareProduct; onClose: () => void }) {
  const url = `https://miroon.example.com/product/${product.slug}`;
  const [copied, setCopied] = useState(false);
  const text = `MIROON-এ ${product.name}`;
  const enc = encodeURIComponent;
  const targets: { name: string; href?: string; copy?: boolean }[] = [
    { name: "WhatsApp", href: `https://wa.me/?text=${enc(`${text}, ${url}`)}` },
    { name: "Messenger", href: `fb-messenger://share/?link=${enc(url)}` },
    { name: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${enc(url)}` },
    { name: "Instagram", copy: true },
    { name: "X/Twitter", href: `https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}` },
    { name: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}` },
  ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked */
    }
  }
  const onSale = product.compareAt !== null && product.price !== null && product.compareAt > product.price;

  return (
    <Dialog open onClose={onClose} label="Share this product" className="max-w-[540px]">
      <div className="flex flex-col gap-5 overflow-y-auto p-6">
        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 tracking-[-0.1px]">
            <h2 className="text-lg font-medium leading-7 text-[#181b25]">শেয়ার করুন</h2>
            <p className="text-sm leading-5 text-[#717784]">যার ভালো লাগবে, তাকে পাঠান</p>
          </div>
          <CloseButton onClick={onClose} className="!size-8 !bg-[#f3f3f4]" />
        </div>

        <div className="flex items-center gap-3.5 rounded-3xl bg-[#f5f7fa] p-3">
          <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-white">
            {product.image && <Image src={product.image} alt="" fill sizes="64px" className="object-cover" />}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1 tracking-[-0.1px]">
            <p className="truncate text-base font-medium leading-6 text-[#181b25]">{product.name}</p>
            {product.price !== null && (
              <p className="flex items-center gap-2">
                <span className={`text-sm font-medium leading-5 text-[#d54033]`}>{bdt(product.price)}</span>
                {onSale && <s className="text-xs leading-4 text-[#99a0ae]">{bdt(product.compareAt!)}</s>}
              </p>
            )}
            {product.reviews > 0 && (
              <p className="flex items-center gap-1 text-xs leading-4 text-[#525866]">
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden>
                  <path fill="#89122e" d="M12 2.5l2.95 5.98 6.6.96-4.78 4.65 1.13 6.57L12 17.56l-5.9 3.1 1.13-6.57L2.45 9.44l6.6-.96L12 2.5z" />
                </svg>
                {product.rating.toFixed(1)} · {product.reviews} {product.reviews === 1 ? "review" : "reviews"}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm font-medium leading-5 tracking-[-0.1px] text-[#181b25]">পণ্যের লিংক</span>
          <div className="flex h-14 items-center gap-2.5 rounded-full border border-[#e1e4ea] pl-5 pr-2">
            <span className="min-w-0 flex-1 truncate text-base leading-6 text-[#525866]">miroon.example.com/product/{product.slug}</span>
            <button type="button" onClick={copy} className="h-10 shrink-0 rounded-full bg-[#89122e] px-4 text-sm font-medium text-white hover:bg-[#750d2e]">
              {copied ? "কপি হয়েছে" : "লিংক কপি করুন"}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-[#f2f5f8]" />
          <span className="text-sm leading-5 text-[#717784]">অথবা শেয়ার করুন</span>
          <span className="h-px flex-1 bg-[#f2f5f8]" />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {targets.map((t) =>
            t.copy ? (
              <button
                key={t.name}
                type="button"
                onClick={copy}
                title="ইনস্টাগ্রামে সরাসরি শেয়ার হয় না। লিংক কপি হয়েছে, স্টোরি বা মেসেজে পেস্ট করুন"
                className="flex h-14 whitespace-nowrap items-center justify-center gap-2 rounded-full border border-[#e1e4ea] bg-white px-6 text-base font-medium text-[#181b25] hover:border-[#cacfd8]"
              >
                <Logo name={t.name} />
                {t.name}
              </button>
            ) : (
              <a
                key={t.name}
                href={t.href}
                target="_blank"
                rel="noreferrer"
                className="flex h-14 whitespace-nowrap items-center justify-center gap-2 rounded-full border border-[#e1e4ea] bg-white px-6 text-base font-medium text-[#181b25] hover:border-[#cacfd8]"
              >
                <Logo name={t.name} />
                {t.name}
              </a>
            )
          )}
        </div>

        <p className="flex items-start gap-2.5 rounded-xl bg-[#fdf1f4] px-3.5 py-3 text-sm font-medium leading-5 tracking-[-0.1px] text-[#750d2e]">
          <Box size={18} variant="Linear" color="currentColor" className="shrink-0" />
          উপহার দেবেন? কার্ট থেকে সিগনেচার গিফট বক্স যোগ করুন।
        </p>
      </div>
    </Dialog>
  );
}

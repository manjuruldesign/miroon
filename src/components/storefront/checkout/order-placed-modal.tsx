"use client";

import { StorePhone } from "@/components/storefront/store-config";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight2, Award, Location, Money, Truck } from "@/lib/iconsax";
import { formatBDT } from "@/lib/storefront/account";
import { Modal, ProductThumb } from "@/components/storefront/account/ui";
import type { PlacedOrder } from "@/components/storefront/account/orders-store";

/** Arch badge with a check and confetti dots (Figma 4476:137721). */
function PlacedBadge() {
  return (
    <svg width="136" height="96" viewBox="0 0 136 96" aria-hidden>
      <path d="M40 40a28 28 0 0 1 56 0v48a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8z" fill="#89122e" />
      <path d="M57 52l8 8 15-16" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22" cy="28" r="3.5" fill="#e7c15c" />
      <circle cx="112" cy="70" r="3.5" fill="#e7c15c" />
      <circle cx="30" cy="62" r="2.5" fill="#89122e" />
      <circle cx="108" cy="20" r="2.5" fill="#89122e" />
      <circle cx="44" cy="6" r="2.5" fill="#3d8b2f" />
      <circle cx="84" cy="10" r="3" fill="#e7c15c" />
    </svg>
  );
}

function Row({ icon, label, title, sub }: { icon: React.ReactNode; label: string; title: string; sub: string }) {
  return (
    <div className="flex items-start gap-3 border-t border-[#f2f5f8] px-4 py-[11px] tracking-[-0.1px]">
      <span className="shrink-0 text-[#89122e]">{icon}</span>
      <span className="hidden w-32 shrink-0 text-sm leading-5 text-[#717784] sm:block">{label}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-sm font-medium leading-5 text-[#181b25]">{title}</span>
        <span className="text-xs leading-4 text-[#525866]">{sub}</span>
      </span>
    </div>
  );
}

/** Figma "Checkout - Succesfully Order" (4476:137633). */
export function OrderPlacedModal({ order }: { order: PlacedOrder }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const first = order.name.split(/\s+/)[0];
  const cod = order.payment === "Cash on delivery";

  async function copy() {
    try {
      await navigator.clipboard.writeText(order.id);
      setCopied(true);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <Modal open onClose={() => router.push("/")} labelledBy="order-placed-title" className="max-w-[520px] border border-[#e4e3e5]" closeOffset="right-5 top-5">
      <div className="flex flex-col items-center gap-3 bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,#fff5f0_57.75%),linear-gradient(90deg,#fff_0%,#fff_100%)] px-8 pb-5 pt-7 text-center tracking-[-0.1px]">
        <PlacedBadge />
        <h2 id="order-placed-title" className="text-[26px] font-medium leading-[34px] text-[#181b25] md:text-[30px] md:leading-[38px]">
          আপনার অর্ডার হয়েছে
        </h2>
        <p className="text-base leading-6 text-[#525866]">
          JazakAllahu khayran, {first}. We’ll call to confirm, then send updates by SMS.
        </p>
      </div>

      <div className="flex max-h-[60vh] flex-col gap-3 overflow-y-auto px-6 py-5">
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[#e1e4ea]">
          <div className="flex items-center gap-3.5 px-4 py-3.5">
            <div className="relative h-14 w-28 shrink-0">
              {order.images.slice(0, 3).map((src, i) => (
                <span
                  key={i}
                  className="absolute top-0.5 block size-[52px] overflow-hidden rounded-xl border-2 border-white bg-[#f9f9f9]"
                  style={{ left: i * 28 }}
                >
                  {src ? <Image src={src} alt="" fill sizes="52px" className="object-cover" /> : <ProductThumb name={order.thumbs[i] ?? ""} size={48} />}
                </span>
              ))}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1 tracking-[-0.1px]">
              <p className="flex items-center gap-2 whitespace-nowrap font-medium">
                <span className="truncate text-base leading-6 text-[#181b25]">Order {order.id}</span>
                <button type="button" onClick={copy} className="text-xs leading-4 text-[#750d2e] underline underline-offset-2">
                  {copied ? "কপি হয়েছে" : "কপি"}
                </button>
              </p>
              <p className="text-sm leading-5 text-[#717784]">
                {order.itemCount} {order.itemCount === 1 ? "item" : "items"}  ·  {order.placedOn}
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-0.5 tracking-[-0.1px]">
              <span className="text-xs leading-4 text-[#717784]">মোট</span>
              <span className="text-lg font-medium leading-7 text-[#d54033]">{formatBDT(order.total)}</span>
            </div>
          </div>
          <Row
            icon={<Money size={20} variant="Linear" color="currentColor" />}
            label="পেমেন্ট"
            title={order.payment}
            sub={cod ? `Pay ${formatBDT(order.total)} when it arrives` : "We’ll confirm payment when we call"}
          />
          <Row
            icon={<Location size={20} variant="Linear" color="currentColor" />}
            label="ডেলিভারি ঠিকানা"
            title={`${order.name}  ·  ${order.phone}`}
            sub={order.address}
          />
          <Row icon={<Truck size={20} variant="Linear" color="currentColor" />} label="সম্ভাব্য ডেলিভারি" title={order.eta} sub={order.zone} />
        </div>

        {order.pointsToEarn > 0 && (
          <p className="flex items-center gap-2.5 rounded-xl bg-[#fdf1f4] px-4 py-3 text-sm font-medium leading-5 tracking-[-0.1px] text-[#750d2e]">
            <Award size={18} variant="Linear" color="currentColor" className="shrink-0" />
            অর্ডার ডেলিভারি হলে {order.pointsToEarn} MIROON পয়েন্ট পাবেন
          </p>
        )}

        <div className="flex gap-3">
          <Link
            href="/"
            className="flex flex-1 items-center justify-center h-14 whitespace-nowrap rounded-full border border-[#e1e4ea] bg-white px-5 text-base font-medium leading-6 text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f5f7fa]"
          >
            কেনাকাটা চালিয়ে যান
          </Link>
          <Link
            href="/account/orders"
            className="flex flex-1 items-center justify-center gap-2 h-14 whitespace-nowrap rounded-full bg-[#89122e] px-5 text-base font-medium leading-6 text-white transition-colors hover:bg-[#750d2e]"
          >
            অর্ডার ট্র্যাক করুন
            <ArrowRight2 data-motion="slide" size={20} variant="Linear" color="currentColor" />
          </Link>
        </div>
        <p className="flex flex-wrap justify-center gap-1 text-sm leading-5 tracking-[-0.1px] text-[#717784]">
          কিছু বদলাতে চান?
          <StorePhone prefix="কল করুন " className="font-medium text-[#181b25] underline underline-offset-2" />
        </p>
      </div>
    </Modal>
  );
}

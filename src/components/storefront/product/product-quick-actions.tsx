"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Heart } from "@/lib/iconsax";
import { isViewerSignedIn, toggleWishlist, useBag } from "@/components/storefront/bag-store";
import { ShareModal } from "@/components/storefront/product/bag-modals";

export type QuickActionsProduct = {
  slug: string;
  name: string;
  price: number | null;
  compareAt: number | null;
  image: string | null;
  rating: number;
  reviews: number;
};

/**
 * Share + wishlist buttons. Sits beside the title on desktop and floats on the
 * photo's top-right corner on mobile (variant "overlay"), so it doesn't squeeze the title.
 */
export function ProductQuickActions({ product, variant = "inline" }: { product: QuickActionsProduct; variant?: "inline" | "overlay" }) {
  const router = useRouter();
  const { wishlist } = useBag();
  const [sharing, setSharing] = useState(false);
  const liked = wishlist.some((w) => w.slug === product.slug);
  const overlay = variant === "overlay";
  const size = overlay ? "size-10" : "size-12";
  const idle = overlay
    ? "bg-white/90 text-[#181b25] shadow-[0_2px_8px_rgba(27,28,29,0.08)] hover:bg-white"
    : "border border-[#e1e4ea] bg-white text-[#181b25] hover:bg-[#f5f7fa]";

  function onLike() {
    if (!isViewerSignedIn()) return router.push(`/login?next=${encodeURIComponent(`/product/${product.slug}`)}`);
    toggleWishlist({ slug: product.slug, name: product.name, price: product.price, compareAt: product.compareAt, image: product.image });
  }

  return (
    <div className="flex shrink-0 gap-2">
      <button type="button" onClick={() => setSharing(true)} aria-label="শেয়ার করুন" className={`flex ${size} items-center justify-center rounded-full ${idle}`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- exact supplied SVG (Figma 4455:21098) */}
        <img src="/icons/share.svg" alt="" width={20} height={20} className="size-5" />
      </button>
      <button
        type="button"
        onClick={onLike}
        aria-pressed={liked}
        aria-label={liked ? "উইশলিস্ট থেকে সরান" : "উইশলিস্টে রাখুন"}
        className={`flex ${size} items-center justify-center rounded-full ${liked ? "bg-[#89122e] text-white hover:bg-[#750d2e]" : `${idle} hover:text-[#89122e]`}`}
      >
        <Heart size={20} variant={liked ? "Bold" : "Linear"} color="currentColor" />
      </button>
      {sharing && <ShareModal product={product} onClose={() => setSharing(false)} />}
    </div>
  );
}

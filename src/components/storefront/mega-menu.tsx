"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Add, Bag2, BagHappy, Candle, ColorSwatch, Crown1, Diamonds, DocumentText, Drop, Edit2, Gift, Heart, MagicStar, Moon, ShoppingBag, Star1, Watch, ArrowDown2 } from "@/lib/iconsax";
import { CUSTOM_FRAME_LABEL, CUSTOM_FRAME_PATH, NIKAHNAMA_LABEL, NIKAHNAMA_PATH } from "@/lib/storefront/custom-frames-shared";
import { GIFT_BUILDER_LABEL, GIFT_BUILDER_PATH } from "@/lib/gifts/shared";
import type { Icon } from "iconsax-react";
import type { ListingCategory } from "@/lib/storefront/listing";
import { useStoreConfig } from "@/components/storefront/store-config";
import { StarRating } from "@/components/ui/star-rating";

/** href defaults to the category page. */
type SubItem = { label: string; icon: Icon; href?: string };

import type { MegaFeatured } from "@/lib/storefront/mega-featured";

type MegaMenuEntry = {
  subItems: SubItem[];
};

/**
 * Dropdown content per category. A dropdown shows only when it is switched on for that
 * category in Admin → Products → Store menu ("Dropdown"); otherwise the header shows a plain link.
 */
const MEGA_MENU: Record<string, MegaMenuEntry> = {
  panjabi: {
    subItems: [
      { label: "ঈদ কালেকশন", icon: Star1 },
      { label: "প্রতিদিনের পাঞ্জাবি", icon: ShoppingBag },
      { label: "প্রিমিয়াম পাঞ্জাবি", icon: Crown1 },
      { label: "বিয়ের পাঞ্জাবি", icon: Diamonds },
      { label: "বাচ্চাদের পাঞ্জাবি", icon: Bag2 },
    ],
  },
  watches: {
    subItems: [
      { label: "স্টিল বেল্ট", icon: Watch },
      { label: "লেদার বেল্ট", icon: ColorSwatch },
      { label: "মিনিমাল ঘড়ি", icon: Diamonds },
      { label: "ঘড়ির গিফট সেট", icon: Gift },
    ],
  },
  attar: {
    subItems: [
      { label: "উদ আতর", icon: Drop },
      { label: "ফ্লোরাল আতর", icon: Candle },
      { label: "মাস্ক আতর", icon: Moon },
      { label: "আতর গিফট সেট", icon: Gift },
    ],
  },
  "gift-box": {
    subItems: [
      { label: CUSTOM_FRAME_LABEL, icon: Edit2, href: CUSTOM_FRAME_PATH },
      { label: NIKAHNAMA_LABEL, icon: DocumentText, href: NIKAHNAMA_PATH },
      { label: "ঈদ গিফট বক্স", icon: Star1 },
      { label: "বিয়ের গিফট বক্স", icon: Diamonds },
      { label: "পাঞ্জাবি + ঘড়ি কম্বো", icon: Gift },
      { label: "আতর কম্বো", icon: Drop },
    ],
  },
};

function formatBDT(value: number) {
  return `৳${value.toLocaleString("en-US")}`;
}


/** Featured product rating with the Figma star icon (partial stars for decimals). */
function Rating({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-1">
      <StarRating value={value} size={16} gap={0} />
      <span className="text-xs font-medium text-[#0c0a20]">{value.toFixed(1)}</span>
    </div>
  );
}

export function MegaMenuNav({
  featured = {},
}: {
  categories?: ListingCategory[];
  featured?: Record<string, MegaFeatured | undefined>;
}) {
  const { menu, giftBuilder } = useStoreConfig();
  const [open, setOpen] = useState<string | null>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function scheduleClose() {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpen(null), 120);
  }

  function openNow(slug: string) {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpen(slug);
  }

  return (
    <nav
      className="relative hidden items-center lg:flex"
      onMouseLeave={scheduleClose}
    >
      {menu.map((item) => {
        const isOpen = open === item.slug;
        const base = item.dropdown ? MEGA_MENU[item.slug] : undefined;
        const entry =
          base && giftBuilder && item.slug === "gift-box"
            ? { subItems: [{ label: GIFT_BUILDER_LABEL, icon: MagicStar, href: GIFT_BUILDER_PATH }, ...base.subItems] }
            : base;
        const feat = featured[item.slug];
        return (
          <div key={item.slug} className="relative" onMouseEnter={() => openNow(item.slug)}>
            <Link
              href={`/category/${item.slug}`}
              className={`flex items-center gap-[2px] whitespace-nowrap rounded-xl px-3 py-2.5 text-sm xl:px-4 tracking-[-0.12px] transition-colors ${
                isOpen ? "bg-[#f5f7fa] text-[#181b25]" : "text-[#525866] hover:bg-[#f9f9f9] hover:text-[#181b25]"
              }`}
            >
              {item.label}
              {entry && (
                <ArrowDown2
                  size={16}
                  variant="Linear"
                  className={`transition-transform ${isOpen ? "rotate-180" : ""}`}
                />
              )}
            </Link>

            {isOpen && entry && (
              <div
                className="absolute left-0 top-[calc(100%+14px)] z-50 flex w-[572px] items-start gap-4 rounded-[32px] border-[0.3px] border-[#e1e4ea] bg-white px-2 pb-4 pt-2 shadow-[0px_40px_96px_-8px_rgba(88,92,95,0.2)]"
                onMouseEnter={() => openNow(item.slug)}
              >
                <div className="flex min-w-0 flex-1 flex-col items-start">
                  {entry.subItems.map((sub) => {
                    const SubIcon = sub.icon;
                    return (
                      <Link
                        key={sub.label}
                        href={sub.href ?? `/category/${item.slug}`}
                        onClick={() => setOpen(null)}
                        className="flex w-full items-center gap-2 rounded-2xl p-4 text-[#525866] transition-colors hover:bg-[#f5f7fa] hover:text-[#181b25]"
                      >
                        <SubIcon size={16} variant="Linear" className="shrink-0" />
                        <span className="text-base leading-6 tracking-[-0.1px]">{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>

                {feat && <FeaturedCard product={feat} onNavigate={() => setOpen(null)} />}
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}

function FeaturedCard({ product, onNavigate }: { product: MegaFeatured; onNavigate: () => void }) {
  const [liked, setLiked] = useState(false);
  const onSale = product.compareAtPrice !== null && product.price !== null && product.compareAtPrice > product.price;
  const off = onSale ? Math.round((1 - product.price! / product.compareAtPrice!) * 100) : 0;
  const href = `/product/${product.slug}`;
  return (
    <div className="flex w-[248px] shrink-0 flex-col gap-3">
      <div className="relative size-[248px] overflow-hidden rounded-[24px] bg-[#f9f9f9]">
        <Link href={href} onClick={onNavigate} aria-label={product.name} className="group absolute inset-0">
          {product.image ? (
            <Image src={product.image} alt={product.name} fill sizes="248px" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          ) : (
            <span className="flex size-full items-center justify-center text-[#cacfd8]">
              <BagHappy size={48} variant="Linear" />
            </span>
          )}
        </Link>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
          {onSale ? (
            <span className="flex h-7 items-center rounded-full bg-[#89122e] px-3 text-sm font-medium text-white">{off}% off</span>
          ) : (
            <span />
          )}
          <button
            type="button"
            aria-pressed={liked}
            aria-label={liked ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            onClick={() => setLiked((v) => !v)}
            className="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-[#e4e3e5] bg-white text-[#0c0a20] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.1)] hover:text-[#89122e]"
          >
            <Heart size={20} variant={liked ? "Bold" : "Linear"} className={liked ? "text-[#89122e]" : ""} />
          </button>
        </div>
      </div>
      <div className="flex w-full flex-col gap-2 px-1">
        <Link href={href} onClick={onNavigate} className="truncate px-0.5 text-base font-medium leading-6 text-[#0c0a20] hover:text-[#750d2e]">
          {product.name}
        </Link>
        {typeof product.rating === "number" && <Rating value={product.rating} />}
        <div className="flex items-center justify-between pl-0.5 pr-1">
          <div className="flex items-center gap-2 tracking-[-0.1px]">
            <span className="text-lg font-medium leading-7 text-[#d54033]">
              {product.price !== null ? formatBDT(product.price) : "-"}
            </span>
            {onSale && <s className="text-sm leading-5 text-[#99a0ae]">{formatBDT(product.compareAtPrice!)}</s>}
          </div>
          <Link
            href={href}
            onClick={onNavigate}
            aria-label={`Choose options for ${product.name}`}
            className="flex size-8 items-center justify-center rounded-full border border-[#e4e3e5] bg-white text-[#0c0a20] transition-colors hover:border-[#89122e] hover:text-[#89122e]"
          >
            <Add size={18} variant="Linear" />
          </Link>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight2, BagHappy, Heart } from "@/lib/iconsax";
import type { ListingProduct } from "@/lib/storefront/listing";

const bdt = (n: number) => `৳${n.toLocaleString("en-US")}`;

/** Figma "Pairs well with" (4380:11686) using the "Product Card / Minimal" component. */
export function PairsWellWith({
  products,
  categorySlug,
  categoryName,
}: {
  products: ListingProduct[];
  categorySlug: string | null;
  categoryName: string | null;
}) {
  const [liked, setLiked] = useState<Set<string>>(new Set());
  if (products.length === 0) return null;

  return (
    <section className="flex w-full flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-medium leading-8 tracking-[-0.1px] text-[#181b25] md:text-2xl">এর সাথে মানাবে</h2>
        {categorySlug && (
          <Link
            href={`/category/${categorySlug}`}
            className="inline-flex shrink-0 items-center gap-2 h-14 whitespace-nowrap rounded-full border border-[#e1e4ea] bg-white px-5 text-sm font-medium leading-6 tracking-[-0.1px] text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f5f7fa] md:text-base"
          >
            View all {categoryName ? categoryName.toLowerCase() : "products"}
            <ArrowRight2 data-motion="slide" size={20} variant="Linear" />
          </Link>
        )}
      </div>

      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 md:gap-6 lg:grid-cols-4">
        {products.map((p) => {
          const onSale = p.compareAtPrice !== null && p.price !== null && p.compareAtPrice > p.price;
          const off = onSale ? Math.round((1 - p.price! / p.compareAtPrice!) * 100) : 0;
          const img = p.image;
          const isLiked = liked.has(p.id);
          return (
            <li key={p.id} className="flex min-w-0 flex-col gap-3">
              <div className="relative aspect-[302/384] w-full overflow-hidden rounded-[20px] bg-[#f9f9f9]">
                <Link href={`/product/${p.slug}`} aria-label={p.name} className="group absolute inset-0">
                  {img ? (
                    <Image src={img} alt={p.name} fill sizes="(min-width: 1024px) 302px, 50vw" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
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
                    aria-pressed={isLiked}
                    aria-label={isLiked ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
                    onClick={() =>
                      setLiked((s) => {
                        const n = new Set(s);
                        if (n.has(p.id)) n.delete(p.id);
                        else n.add(p.id);
                        return n;
                      })
                    }
                    className="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-[#e4e3e5] bg-white text-[#0c0a20] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.1)] hover:text-[#89122e]"
                  >
                    <Heart size={20} variant={isLiked ? "Bold" : "Linear"} className={isLiked ? "text-[#89122e]" : ""} />
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-1 font-medium tracking-[-0.1px]">
                <Link href={`/product/${p.slug}`} className="text-sm leading-5 text-[#181b25] hover:text-[#750d2e]">
                  {p.name}
                </Link>
                <div className="flex items-center gap-2">
                  <span className="text-sm leading-5 text-[#d54033]">{p.price !== null ? bdt(p.price) : "-"}</span>
                  {onSale && <s className="text-xs leading-4 text-[#99a0ae]">{bdt(p.compareAtPrice!)}</s>}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

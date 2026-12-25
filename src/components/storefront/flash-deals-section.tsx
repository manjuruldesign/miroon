"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Add, ArrowRight2, Heart, Bag } from "@/lib/iconsax";
import type { StorefrontProduct } from "@/lib/storefront/products";

import { COMPARE_AT } from "@/lib/storefront/home-picks";


const bdt = (n: number) => `৳${n.toLocaleString("en-US")}`;

function PickCard({ product, liked, onLike }: { product: StorefrontProduct; liked: boolean; onLike: () => void }) {
  const compare = product.compareAt ?? COMPARE_AT[product.slug] ?? 0;
  const onSale = product.price !== null && compare > product.price;
  const save = onSale ? Math.round((1 - product.price! / compare) * 100) : 0;
  const href = `/product/${product.slug}`;
  const image = product.image;

  return (
    <li className="flex w-[72vw] max-w-[316px] shrink-0 snap-start flex-col gap-4 sm:w-[300px] lg:w-[316px]">
      <div className="relative aspect-square w-full overflow-hidden rounded-[24px] bg-[#f9f9f9]">
        <Link href={href} aria-label={product.name} className="group absolute inset-0">
          {image ? (
            <Image
              src={image}
              alt={product.name}
              fill
              sizes="316px"
              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <span className="flex size-full items-center justify-center text-[#cacfd8]">
              <Bag size={56} variant="Linear" />
            </span>
          )}
        </Link>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
          {onSale ? (
            <span className="flex h-7 items-center rounded-full bg-[#89122e] px-3 text-sm font-medium text-white">{save}% ছাড়</span>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onLike}
            aria-pressed={liked}
            aria-label={liked ? `${product.name} উইশলিস্ট থেকে সরান` : `${product.name} উইশলিস্টে রাখুন`}
            className="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-[#e4e3e5] bg-white text-[#0c0a20] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.1)] transition-colors hover:text-[#89122e]"
          >
            <Heart size={20} variant={liked ? "Bold" : "Linear"} className={liked ? "text-[#89122e]" : ""} />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-3 px-[3px]">
        <Link href={href} className="truncate text-lg font-medium leading-[1.6] text-[#0c0a20] hover:text-[#750d2e] md:text-xl">
          {product.name}
        </Link>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className={`text-[22px] font-medium leading-8 tracking-[-0.1px] md:text-2xl text-[#d54033]`}>
              {product.price !== null ? bdt(product.price) : "-"}
            </span>
            {onSale && <s className="text-base leading-[1.2] text-[#99a0ae] md:text-lg">{bdt(compare)}</s>}
          </div>
          <Link
            href={href}
            aria-label={`${product.name}, অপশন বেছে নিন`}
            className="flex size-9 shrink-0 items-center justify-center rounded-full border border-[#e4e3e5] bg-white text-[#0c0a20] hover:border-[#89122e] hover:bg-[#89122e] hover:text-white"
          >
            <Add data-motion="grow" size={20} variant="Linear" />
          </Link>
        </div>
      </div>
    </li>
  );
}

export function FlashDealsSection({ products }: { products: StorefrontProduct[] }) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const [liked, setLiked] = useState<Set<string>>(new Set());

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update]);

  const scroll = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector("li");
    const step = card ? card.getBoundingClientRect().width + 24 : el.clientWidth;
    el.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  if (products.length === 0) return null;

  const arrow = (active: boolean) =>
    `flex size-10 items-center justify-center rounded-full transition-colors md:size-12 disabled:cursor-default ${
      active ? "bg-[#750d2f] text-white hover:bg-[#89122e]" : "bg-[#f3f3f4] text-[#0c0a20]"
    }`;

  return (
    <section
      aria-labelledby="picks-title"
      className="flex w-full flex-col gap-6 bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,#fff5f0_57.75%),linear-gradient(90deg,#fff_0%,#fff_100%)] px-5 pb-14 pt-8 md:gap-10 md:px-10 md:pb-16 md:pt-10 lg:gap-12 lg:px-20 lg:pb-20 lg:pt-12"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="picks-title" className="font-display text-[24px] font-medium leading-[1.2] tracking-[-0.28px] text-[#0c0a20] md:text-[28px]">
          এই সপ্তাহের বাছাই
        </h2>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="আগের পণ্য" disabled={edge.start} onClick={() => scroll(-1)} className={arrow(!edge.start)}>
            <ArrowRight2 data-motion="slide" size={22} variant="Linear" className="rotate-180" />
          </button>
          <button type="button" aria-label="পরের পণ্য" disabled={edge.end} onClick={() => scroll(1)} className={arrow(!edge.end)}>
            <ArrowRight2 data-motion="slide" size={22} variant="Linear" />
          </button>
        </div>
      </div>

      <div className="relative -mx-5 overflow-hidden md:mx-0 md:rounded-[32px] md:bg-white md:p-6 lg:p-8">
        <ul
          ref={track}
          onScroll={update}
          className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-1 [scrollbar-width:none] md:gap-6 md:px-0 [&::-webkit-scrollbar]:hidden"
        >
          {products.map((p) => (
            <PickCard
              key={p.id}
              product={p}
              liked={liked.has(p.id)}
              onLike={() =>
                setLiked((s) => {
                  const n = new Set(s);
                  if (n.has(p.id)) n.delete(p.id);
                  else n.add(p.id);
                  return n;
                })
              }
            />
          ))}
        </ul>
        {!edge.end && (
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-12 bg-gradient-to-l from-white to-transparent md:block" />
        )}
      </div>
    </section>
  );
}

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowRight2 } from "@/lib/iconsax";
import type { ShopProduct } from "@/lib/storefront/shop-catalog";

const bdt = (v: number) => `৳${v.toLocaleString("en-US")}`;

/**
 * Gift boxes and combos — every active product in the গিফট বক্স category plus any bundle
 * (slug ending in "-bundle"). New combos added in Admin show up here on their own.
 */
export function BundlesSection({ products }: { products: ShopProduct[] }) {
  const items = products.filter((p) => p.isBundle || p.categorySlug === "gift-box").slice(0, 4);
  if (items.length === 0) return null;

  return (
    <section id="bundles" className="w-full scroll-mt-28 px-4 py-10 sm:px-5 md:px-10 md:py-14 lg:px-20 lg:py-20">
      <div className="mb-8 flex flex-col items-start gap-4 md:mb-12 md:flex-row md:items-center md:justify-between">
        <div className="flex max-w-[560px] flex-col gap-2 tracking-[-0.1px]">
          <h2 className="text-[26px] font-medium leading-[38px] text-[#181b25] md:text-[30px] md:leading-[44px]">গিফট বক্স ও কম্বো</h2>
          <p className="text-base leading-7 text-[#525866]">একসাথে সাজানো, একসাথে প্যাক করা, আলাদা কেনার চেয়ে কম দামে।</p>
        </div>
        <Link
          href="/category/gift-box"
          className="flex h-14 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-[#e1e4ea] bg-white px-5 text-base font-medium leading-6 text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f5f7fa]"
        >
          সব গিফট বক্স
          <ArrowRight data-motion="slide" size={20} variant="Linear" color="currentColor" />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {items.map((p) => {
          const save = p.price !== null && p.compareAt !== null && p.compareAt > p.price ? p.compareAt - p.price : 0;
          return (
            <article key={p.slug} className="flex flex-col gap-4 rounded-3xl border border-[#e1e4ea] bg-white p-2 sm:flex-row sm:gap-6 sm:pr-6">
              <Link
                href={`/product/${p.slug}`}
                className="relative h-[200px] w-full shrink-0 overflow-hidden rounded-[20px] bg-[#f9f9f9] sm:h-auto sm:min-h-[200px] sm:w-[200px]"
              >
                {p.image && <Image src={p.image} alt={p.name} fill sizes="(min-width: 640px) 200px, 100vw" className="object-cover" />}
              </Link>
              <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 px-2 pb-2 sm:px-0 sm:py-4">
                <div className="flex flex-col gap-2 tracking-[-0.1px]">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={`/product/${p.slug}`} className="text-xl font-medium leading-[30px] text-[#181b25] hover:underline">
                      {p.name}
                    </Link>
                    {save > 0 && (
                      <span className="mt-1 whitespace-nowrap rounded-full bg-[#fdf1f4] px-2 py-0.5 text-xs font-medium leading-4 text-[#750d2e]">
                        {bdt(save)} সাশ্রয়
                      </span>
                    )}
                  </div>
                  {p.description && <p className="line-clamp-2 text-sm leading-6 text-[#717784]">{p.description}</p>}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 whitespace-nowrap tracking-[-0.1px]">
                    <span className="text-xl font-medium leading-[30px] text-[#d54033]">{p.price !== null ? bdt(p.price) : "-"}</span>
                    {save > 0 && p.compareAt !== null && <s className="text-sm leading-5 text-[#99a0ae]">{bdt(p.compareAt)}</s>}
                  </div>
                  <Link
                    href={`/product/${p.slug}`}
                    className="flex shrink-0 items-center gap-1.5 rounded-full border border-[#e1e4ea] bg-white px-4 py-3 text-base font-medium leading-6 text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f5f7fa]"
                  >
                    দেখুন
                    <ArrowRight2 data-motion="slide" size={18} variant="Linear" color="currentColor" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

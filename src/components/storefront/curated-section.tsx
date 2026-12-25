import Link from "next/link";
import { ArrowRight } from "@/lib/iconsax";
import { ProductCard } from "./product-card";
import type { StorefrontProduct } from "@/lib/storefront/products";


export function CuratedSection({ products }: { products: StorefrontProduct[] }) {
  if (products.length === 0) return null;
  const [row1, row2] = [products.slice(0, 4), products.slice(4, 8)];

  return (
    <section className="w-full bg-white px-5 py-10 md:px-10 md:py-14 lg:px-20 lg:py-16">
      <div className="mb-6 flex flex-col items-start gap-4 md:mb-9 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="font-display text-[24px] font-medium tracking-[-0.28px] md:text-[28px] text-[var(--color-text-primary,#181b25)]">
            প্রতিদিনের জন্য বাছাই করা
          </h2>
          <p className="text-sm text-[var(--color-text-secondary,#525866)] md:text-base">
            যেগুলো আমরা নিজেরাও ব্যবহার করি, পাঠানোর আগে প্রতিটি হাতে যাচাই করা।
          </p>
        </div>
        <Link
          href="/search"
          className="flex shrink-0 items-center gap-2 rounded-full border border-[var(--color-neutral-200,#e1e4ea)] h-14 whitespace-nowrap px-5 text-sm md:text-base font-medium text-[var(--color-neutral-900,#181b25)] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)]"
        >
          সব পণ্য দেখুন
          <ArrowRight data-motion="slide" size={20} variant="Linear" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-4 md:grid-cols-4 md:gap-y-9">
        {[...row1, ...row2].map((p) => (
          <ProductCard key={p.id} slug={p.slug} name={p.name} price={p.price} image={p.image} compareAtPrice={p.compareAt ?? undefined} />
        ))}
      </div>
    </section>
  );
}

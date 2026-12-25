import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getActiveProducts } from "@/lib/storefront/listing";
import { WISHLIST_COUNT, formatBDT } from "@/lib/storefront/account";
import { PageHeader, ProductThumb } from "@/components/storefront/account/ui";

export default async function WishlistPage() {
  const supabase = await createClient();
  const products = await getActiveProducts(supabase, WISHLIST_COUNT);
  return (
    <>
      <PageHeader title="উইশলিস্ট" subtitle="পরে কেনার জন্য সেভ করা পণ্য, ছাড় এলে জানাব।" />
      <div className="grid w-full grid-cols-2 gap-4 md:grid-cols-3">
        {products.map((p) => (
          <Link
            key={p.id}
            href={`/product/${p.slug}`}
            className="group flex flex-col gap-3 rounded-[20px] border border-[#e1e4ea] p-3 transition-colors hover:border-[#f2a39e]"
          >
            <div className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-[#f9f9f9]">
              <ProductThumb name={p.name} size={72} radius={36} />
            </div>
            <div className="flex flex-col gap-1 px-1 pb-1">
              <p className="truncate text-sm font-medium text-[#181b25]">{p.name}</p>
              <p className="flex items-center gap-2 text-sm">
                {p.price !== null && <span className="font-medium text-[#d54033]">{formatBDT(p.price)}</span>}
                {p.compareAtPrice !== null && p.price !== null && p.compareAtPrice > p.price && (
                  <span className="text-xs text-[#99a0ae] line-through">{formatBDT(p.compareAtPrice)}</span>
                )}
              </p>
              <p className={`text-xs ${p.inStock ? "text-[#1d4b03]" : "text-[#717784]"}`}>
                {p.inStock ? "স্টকে আছে" : "স্টকে নেই"}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}

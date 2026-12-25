import Image from "next/image";
import Link from "next/link";
import { Add, Bag } from "@/lib/iconsax";

function formatBDT(value: number) {
  return `৳${value.toLocaleString("en-US")}`;
}

/** Minimal product card — matches the Figma "Product Card / Minimal" component
 *  used in Curated for Everyday Living. The whole card opens the product page. */
export function ProductCard({
  slug,
  name,
  price,
  image,
  compareAtPrice,
}: {
  slug: string;
  name: string;
  price: number | null;
  image?: string | null;
  compareAtPrice?: number;
}) {
  const onSale = typeof compareAtPrice === "number" && price !== null && compareAtPrice > price;
  const href = `/product/${slug}`;

  return (
    <Link href={href} className="group flex min-w-0 flex-1 flex-col gap-3">
      <div className="relative flex aspect-[4/5] w-full flex-col items-start overflow-hidden rounded-[20px] bg-[#f9f9f9] p-3 lg:aspect-auto lg:h-[316px]">
        {image ? (
          <Image src={image} alt={name} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-[#cacfd8]">
            <Bag size={48} variant="Linear" />
          </span>
        )}
        {onSale && (
          <span className="relative rounded-sm bg-[var(--color-primary-500,#89122e)] px-[6px] py-[2px] text-[10px] font-medium text-white">ছাড়</span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <p className="truncate text-sm font-medium text-[var(--color-text-primary,#181b25)] group-hover:underline">{name}</p>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-[#d54033]">{price !== null ? formatBDT(price) : "-"}</span>
            {onSale && <span className="text-xs text-[#99a0ae] line-through">{formatBDT(compareAtPrice!)}</span>}
          </div>
          <span
            aria-hidden
            className="flex size-9 items-center justify-center rounded-full border border-[var(--color-border-default,#e1e4ea)] bg-white text-[var(--color-greyscale-900,#0c0a20)] transition-colors duration-200 group-hover:border-[#89122e] group-hover:bg-[#89122e] group-hover:text-white"
          >
            <Add data-motion="grow" size={20} variant="Linear" />
          </span>
        </div>
      </div>
    </Link>
  );
}

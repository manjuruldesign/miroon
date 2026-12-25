import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/lib/iconsax";

type Category = { id: string; name: string; slug: string };

/** Short labels and artwork from the Figma "Categories Section" (4333:14008). */
const TILE: Record<string, { label: string; image: string }> = {
  panjabi: { label: "পাঞ্জাবি", image: "/home/categories/fashion.png" },
  watches: { label: "ঘড়ি", image: "/home/categories/watches.png" },
  attar: { label: "আতর", image: "/home/categories/fragrance.png" },
  "gift-box": { label: "গিফট বক্স", image: "/home/categories/gifts.png" },
};

export function CategoriesSection({ categories }: { categories: Category[] }) {
  if (categories.length === 0) return null;

  return (
    <section className="flex w-full flex-col gap-6 bg-white px-5 pb-8 pt-12 md:gap-10 md:px-10 md:pb-10 md:pt-16 lg:gap-12 lg:px-20 lg:pb-12 lg:pt-20">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-[24px] font-medium leading-[1.2] tracking-[-0.28px] text-[#0c0a20] md:text-[28px]">
          ক্যাটাগরি
        </h2>
        <Link href="/search" className="group flex items-center gap-3 text-base font-medium leading-[1.5] text-[#750d2f] md:text-lg">
          সব দেখুন
          <span className="flex size-6 items-center justify-center rounded-full bg-[#fff5f0] transition-transform group-hover:translate-x-0.5">
            <ArrowRight data-motion="slide" size={16} variant="Linear" />
          </span>
        </Link>
      </div>

      <ul className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4 sm:gap-x-4 lg:gap-6">
        {categories.map((category) => {
          const tile = TILE[category.slug];
          const label = category.name || tile?.label;
          return (
            <li key={category.id} className="min-w-0">
              <Link href={`/category/${category.slug}`} className="group flex flex-col items-center gap-3">
                <span className="relative block aspect-square w-full overflow-hidden rounded-[18px] bg-[#f9f9f9] lg:rounded-[24px]">
                  {tile && (
                    <Image
                      src={tile.image}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 25vw, 50vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                    />
                  )}
                </span>
                <span className="text-sm font-medium leading-[1.5] text-[#6d6c79] transition-colors group-hover:text-[#0c0a20] md:text-base">
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

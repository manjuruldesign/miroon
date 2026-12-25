import Link from "next/link";
import { Moon } from "@/lib/iconsax";
import { DEFAULT_CONTENT, type BannerContent } from "@/lib/content/types";
import { Countdown } from "@/components/storefront/countdown";

/** Seasonal campaign banner. Copy, link, schedule and countdown date come from Admin → Content → Banners. */
export function RamadanBanner({ banner = DEFAULT_CONTENT.banners.seasonal }: { banner?: BannerContent }) {
  return (
    <section className="relative w-full overflow-hidden bg-gradient-to-br from-[#1a0b12] via-[#2e0f1a] to-[#4a1424] px-5 py-14 md:px-10 md:py-20 lg:px-20 lg:py-24">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(circle_at_80%_30%,rgba(137,18,46,0.5),transparent_60%)]" />
      <div className="relative z-10 flex max-w-[720px] flex-col gap-5 md:gap-6">
        {banner.eyebrow && (
          <span className="flex w-fit items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white">
            <Moon size={14} variant="Linear" />
            {banner.eyebrow}
          </span>
        )}
        <h2 className="font-display text-[34px] font-medium leading-[1.2] text-white md:text-[48px] lg:text-[60px] lg:leading-[72px]">{banner.heading}</h2>
        {banner.body && <p className="max-w-[560px] text-base text-[#cacfd8] md:text-lg">{banner.body}</p>}

        {banner.countdown_to && <Countdown to={banner.countdown_to} />}

        <div className="mt-2 flex flex-wrap gap-3">
          {banner.cta_label && (
            <Link href={banner.cta_href || "/search"} className="inline-flex h-14 whitespace-nowrap items-center justify-center rounded-full bg-[var(--color-primary-500,#89122e)] px-6 text-sm font-medium text-white transition-colors hover:bg-[#750d2e]">
              {banner.cta_label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

import Image from "next/image";
import Link from "next/link";
import { ArrowRight2, Award, BagHappy } from "@/lib/iconsax";

/** "Section 6 — MIROON Membership" (Figma 4333:14118). */
export function MembershipSection() {
  return (
    <section className="relative flex w-full flex-col overflow-hidden bg-[#220617] md:min-h-[560px] md:justify-center lg:min-h-[700px]">
      {/* Exported background + card visual; full-bleed from md, a cropped strip under the copy on mobile */}
      <div className="relative order-2 h-[300px] w-full sm:h-[380px] md:absolute md:inset-0 md:order-none md:h-auto">
        <Image
          src="/home/membership.jpg"
          alt="A MIROON membership card showing a points balance"
          fill
          sizes="100vw"
          className="object-cover object-[72%_50%] md:object-[85%_50%] lg:object-center"
        />
        <div aria-hidden className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#220617] to-transparent md:hidden" />
        <div aria-hidden className="absolute inset-0 hidden bg-gradient-to-r from-[#220617] via-[#220617]/70 to-transparent md:block lg:hidden" />
      </div>

      <div className="relative z-10 order-1 flex w-full flex-col items-start gap-8 px-5 pb-4 pt-14 md:max-w-[640px] md:px-10 md:py-16 lg:max-w-none lg:gap-10 lg:py-20 lg:pl-20 lg:pr-32">
        <div className="flex w-full flex-col items-start gap-5 lg:max-w-[600px]">
          <ul className="flex flex-wrap gap-2">
            {[
              { Icon: Award, label: "Points" },
              { Icon: BagHappy, label: "Member pricing" },
            ].map(({ Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-2 rounded-[10px] border border-white/[0.16] bg-white/[0.08] px-3 py-1.5 text-sm font-medium leading-5 tracking-[-0.1px] text-white"
              >
                <Icon size={16} variant="Linear" className="text-[#f2a39e]" />
                {label}
              </li>
            ))}
          </ul>
          <h2 className="font-display text-[36px] font-medium leading-[44px] tracking-[-0.1px] text-white md:text-[48px] md:leading-[58px] lg:text-[60px] lg:leading-[72px]">
            Shop, earn, and <br className="hidden sm:block" />
            come back for more.
          </h2>
          <p className="text-base leading-7 tracking-[-0.1px] text-[#cacfd8] md:text-lg">
            Earn 1 point for every ৳100 you spend. Members also shop new edits first and get member-only bundle prices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/signup"
            className="inline-flex items-center justify-center gap-2 h-14 whitespace-nowrap rounded-full bg-[#89122e] px-5 text-base font-medium leading-6 tracking-[-0.1px] text-white transition-colors hover:bg-[#a0173a]"
          >
            Join the community
            <ArrowRight2 data-motion="slide" size={20} variant="Linear" />
          </Link>
          <Link
            href="/faqs#faq-points"
            className="inline-flex items-center justify-center h-14 whitespace-nowrap rounded-full border border-[#e1e4ea] bg-white px-5 text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f5f7fa]"
          >
            How points work
          </Link>
        </div>
      </div>
    </section>
  );
}

"use client";

import { useEffect, useState } from "react";
import { ArrowLeft2, ArrowRight2 } from "@/lib/iconsax";
import type { Review } from "@/lib/storefront/reviews";

export type SlideReview = Pick<Review, "id" | "name" | "location" | "rating" | "body" | "createdAt" | "verified">;

/** Figma 4600:130021: "21 Nov 2026". */
const date = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Figma rounded star (4600:129968), 16px. Empty stars use Border/Default. */
const STAR_D =
  "M7.26131 1.77598C7.53459 1.11895 8.46533 1.11895 8.73861 1.77598L9.92837 4.6364C10.0436 4.91339 10.3041 5.10265 10.6031 5.12662L13.6912 5.37419C14.4005 5.43106 14.6881 6.31627 14.1477 6.7792L11.7949 8.79459C11.567 8.98979 11.4676 9.29595 11.5372 9.58779L12.256 12.6012C12.4211 13.2934 11.6681 13.8405 11.0608 13.4696L8.41701 11.8548C8.16093 11.6984 7.83898 11.6984 7.58297 11.8548L4.93915 13.4696C4.33187 13.8405 3.57887 13.2934 3.74398 12.6012L4.46279 9.58779C4.53239 9.29595 4.4329 8.98979 4.20507 8.79459L1.85228 6.7792C1.31185 6.31627 1.59947 5.43106 2.30879 5.37419L5.39687 5.12662C5.6959 5.10265 5.95639 4.91339 6.07159 4.6364L7.26131 1.77598Z";
function Star({ on = true }: { on?: boolean }) {
  return (
    <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0">
      <path d={STAR_D} fill={on ? "#89122E" : "#E1E4EA"} />
    </svg>
  );
}

/** Customer reviews under the buy box: auto-advances every 2 seconds, pauses on hover/focus. */
export function ReviewSlider({
  reviews,
  average,
  count,
  sold,
}: {
  reviews: SlideReview[];
  average: number;
  count: number;
  /** Units sold; leave out until there is a real number to show. */
  sold?: number;
}) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = reviews.length;

  useEffect(() => {
    if (n < 2 || paused) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 2000);
    return () => clearInterval(t);
  }, [n, paused]);

  if (!n) return null;
  return (
    <section
      aria-label="গ্রাহকদের রিভিউ"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="flex w-full flex-col gap-3 rounded-[32px] border border-[#e1e4ea] bg-white p-2"
    >
      <div className="flex items-center justify-between gap-3 pl-3 pr-2 pt-1">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm leading-5">
          <Star />
          <span className="font-medium text-[#181b25]">{average.toFixed(1)}</span>
          <span className="text-[#717784]">· {count} reviews</span>
          {sold ? <span className="text-[#717784]">· {sold} sold</span> : null}
        </div>
        {n > 1 && (
          <div className="flex shrink-0 items-center gap-1">
            {[
              { label: "আগের রিভিউ", Icon: ArrowLeft2, step: -1 },
              { label: "পরের রিভিউ", Icon: ArrowRight2, step: 1 },
            ].map(({ label, Icon, step }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                onClick={() => setI((x) => (x + step + n) % n)}
                className="flex size-8 items-center justify-center rounded-full border border-[#e1e4ea] text-[#181b25] transition-colors hover:border-[#89122e] hover:text-[#89122e]"
              >
                <Icon size={16} variant="Linear" color="currentColor" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="relative overflow-hidden" aria-live={paused ? "polite" : "off"}>
        <div className="flex transition-transform duration-500 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
          {reviews.map((r, k) => (
            <article key={r.id} aria-hidden={k !== i} className="flex w-full shrink-0 flex-col gap-4 rounded-[24px] bg-[#f9f9f9] px-5 py-4">
              <p className="line-clamp-2 h-12 text-sm leading-6 text-[#525866]">{r.body}</p>
              <div className="flex items-end justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element -- exact Figma avatar (4600:129987) */}
                  <img src="/icons/avatar.svg" alt="" width={32} height={32} className="size-8 shrink-0 rounded-full" />
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium leading-5 text-[#181b25]">{r.name}</span>
                    {r.location && <span className="text-xs leading-4 text-[#717784]">{r.location}</span>}
                  </div>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <span className="flex gap-0.5" role="img" aria-label={`${r.rating} / 5`}>
                    {[1, 2, 3, 4, 5].map((x) => (
                      <Star key={x} on={x <= Math.round(r.rating)} />
                    ))}
                  </span>
                  <span className="text-xs leading-4 tracking-[-0.1px] text-[#99a0ae]">{date(r.createdAt)}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

    </section>
  );
}

/** Layout samples for previews only — never shown on the live site. */
export const SAMPLE_REVIEWS: SlideReview[] = [
  { id: "s1", name: "রাকিব হাসান", location: "খুলনা", rating: 5, verified: true, createdAt: "2026-12-02", body: "কাপড়ের মান খুবই ভালো, সেলাইও পরিপাটি। জুম্মায় পরে অনেক প্রশংসা পেয়েছি। ডেলিভারিও সময়মতো এসেছে।" },
  { id: "s2", name: "তানভীর আহমেদ", location: "ঢাকা", rating: 5, verified: true, createdAt: "2026-11-28", body: "ছবিতে যেমন দেখেছি ঠিক তেমনই পেয়েছি। প্যাকেজিং প্রিমিয়াম, উপহার দেওয়ার মতো।" },
  { id: "s3", name: "মাহমুদুল করিম", location: "চট্টগ্রাম", rating: 4, verified: true, createdAt: "2026-11-20", body: "সাইজ একদম ঠিক হয়েছে। রঙটা একটু গাঢ় মনে হয়েছে, তবে সব মিলিয়ে দামের তুলনায় খুব ভালো।" },
  { id: "s4", name: "সাইফুল ইসলাম", location: "রাজশাহী", rating: 5, verified: false, createdAt: "2026-11-14", body: "অর্ডারের আগে WhatsApp-এ প্রশ্ন করেছিলাম, খুব দ্রুত উত্তর দিয়েছে। পণ্য হাতে পেয়ে টাকা দিয়েছি, কোনো ঝামেলা হয়নি।" },
  { id: "s5", name: "আরিফুর রহমান", location: "সিলেট", rating: 5, verified: true, createdAt: "2026-11-05", body: "ঈদের জন্য নিয়েছিলাম, পরিবারের সবার পছন্দ হয়েছে। আবার অর্ডার করব ইনশাআল্লাহ।" },
];

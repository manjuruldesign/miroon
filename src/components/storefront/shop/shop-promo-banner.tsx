"use client";

import Image from "next/image";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight2, Moon } from "@/lib/iconsax";

/** When Ramadan early access opens (Bangladesh time). Change here to move the countdown. */
export const RAMADAN_EARLY_ACCESS_AT = "2026-12-12T00:00:00+06:00";

type Slide = {
  eyebrow: string;
  title: string;
  copy: string;
  cta: string;
  href: string;
  countdown?: boolean;
  image?: string;
};

const SLIDES: Slide[] = [
  {
    eyebrow: "ঈদ কালেকশন",
    title: "ঈদের পাঞ্জাবি, আগেভাগেই বেছে নিন।",
    copy: "নতুন পাঞ্জাবি, মানানসই আতর আর ঘড়ি, ভিড়ের আগেই অর্ডার করুন।",
    cta: "ঈদ কালেকশন দেখুন",
    href: "/search?moment=eid",
  },
  {
    eyebrow: "জুম্মার জন্য",
    title: "পাঞ্জাবি, আতর আর একটা ঘড়ি।",
    copy: "জুম্মার দিনের জন্য পরিপাটি, একসাথে বেছে নিন।",
    cta: "জুম্মা কালেকশন",
    href: "/search?moment=jumuah",
  },
  {
    eyebrow: "MIROON গিফট বক্স",
    title: "এমন উপহার দিন, যা মনে থাকে।",
    copy: "আতর, ঘড়ি আর পাঞ্জাবি। সিগনেচার বক্সে হাতে প্যাক করা, দেওয়ার জন্য তৈরি।",
    cta: "গিফট বক্স দেখুন",
    href: "/category/gift-box",
    image: "/home/gift-box-banner.jpg",
  },
];

function useCountdown(target: string) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0);
    const t = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, []);
  if (now === null) return null;
  const ms = Math.max(0, new Date(target).getTime() - now);
  const mins = Math.floor(ms / 60_000);
  return { days: Math.floor(mins / 1440), hrs: Math.floor((mins % 1440) / 60), min: mins % 60, done: ms === 0 };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Figma "Promo Banner — Ramadan Edit" (4368:22729), three rotating slides. */
export function ShopPromoBanner() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const left = useCountdown(RAMADAN_EARLY_ACCESS_AT);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setI((n) => (n + 1) % SLIDES.length), 7000);
    return () => clearInterval(t);
  }, [paused]);

  const s = SLIDES[i];

  return (
    <section
      aria-roledescription="carousel"
      aria-label="অফার"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="relative flex min-h-[282px] w-full flex-col justify-center overflow-hidden rounded-3xl bg-[linear-gradient(90deg,#210517_0%,#33081c_100%)] px-6 py-8 md:px-12 md:py-10"
    >
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 hidden w-[760px] md:block">
        {s.image ? (
          <Image src={s.image} alt="" fill sizes="760px" className="object-cover" />
        ) : (
          <div className="size-full bg-[radial-gradient(55%_85%_at_72%_55%,rgba(207,161,51,0.3)_0%,rgba(137,18,46,0.2)_40%,rgba(33,5,23,0)_72%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#210517] to-[rgba(33,5,23,0)] to-35%" />
      </div>

      <div key={i} className="relative flex max-w-[640px] animate-[modalIn_250ms_ease-out] flex-col gap-5 tracking-[-0.1px]">
        <div className="flex flex-col items-start gap-2.5">
          <span className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium leading-4 text-white">
            <Moon size={14} variant="Linear" color="currentColor" />
            {s.eyebrow}
          </span>
          <h2 className="text-2xl font-medium leading-8 text-white md:text-[30px] md:leading-[38px]">{s.title}</h2>
          <p className="text-sm leading-5 text-[#cacfd8] md:text-base md:leading-6">{s.copy}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href={s.href}
            className="flex items-center gap-2 h-14 whitespace-nowrap rounded-full bg-[#89122e] px-5 text-base font-medium leading-6 text-white shadow-[0px_2px_6px_0px_rgba(183,183,183,0.3)] transition-colors hover:bg-[#750d2e]"
          >
            {s.cta}
            <ArrowRight2 data-motion="slide" size={20} variant="Linear" color="currentColor" />
          </Link>
          {s.countdown && left && !left.done && (
            <div className="flex items-center gap-1.5 font-medium" aria-label="কাউন্টডাউন">
              <span className="text-sm leading-5 text-[#cacfd8]">শুরু হতে বাকি</span>
              {[
                [pad(left.days), "দিন"],
                [pad(left.hrs), "ঘণ্টা"],
                [pad(left.min), "মিনিট"],
              ].map(([v, l]) => (
                <span key={l} className="flex items-baseline gap-1 rounded-[10px] border border-white/15 bg-white/[0.08] px-2.5 py-1.5">
                  <span className="text-base leading-6 text-white">{v}</span>
                  <span className="text-xs leading-4 text-[#cacfd8]">{l}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="absolute bottom-6 right-6 flex items-center gap-1.5 md:right-14">
        {SLIDES.map((sl, n) => (
          <button
            key={sl.title}
            type="button"
            aria-label={`স্লাইড ${n + 1}: ${sl.eyebrow}`}
            aria-current={n === i}
            onClick={() => setI(n)}
            className={`h-1.5 rounded-[3px] transition-all ${n === i ? "w-6 bg-white" : "w-2 bg-white/35 hover:bg-white/60"}`}
          />
        ))}
      </div>
    </section>
  );
}

"use client";

import { StarRating } from "@/components/ui/star-rating";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight2, Play, QuoteUp } from "@/lib/iconsax";
import { UserAvatar } from "./user-avatar";
import type { CustomerStory } from "@/lib/storefront/customer-stories";


function ProductChip({ story, dark }: { story: CustomerStory; dark?: boolean }) {
  const body = (
    <>
      <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-[#f9f9f9]">
        {story.product.thumb && <Image src={story.product.thumb} alt="" fill sizes="40px" className="object-cover" />}
      </span>
      <span className="flex min-w-0 flex-col font-medium tracking-[-0.1px]">
        <span className={`text-xs leading-4 ${dark ? "text-[#cacfd8]" : "text-[#717784]"}`}>Purchased</span>
        <span className={`truncate text-sm leading-5 ${dark ? "text-white" : "text-[#181b25]"}`}>{story.product.name}</span>
      </span>
    </>
  );
  const cls = `relative flex w-full items-center gap-[10px] rounded-xl py-2 pl-2 pr-3 ${
    dark ? "border border-white/10 bg-white/[0.14] backdrop-blur-sm" : "bg-[#fdf1f4]"
  }`;
  return story.product.slug ? (
    <Link href={`/product/${story.product.slug}`} className={`${cls} transition-opacity hover:opacity-90`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function Customer({ story, dark }: { story: CustomerStory; dark?: boolean }) {
  return (
    <div className="relative flex items-center gap-3">
      <UserAvatar size={40} />
      <span className="flex flex-col font-medium tracking-[-0.1px]">
        <span className={`text-sm leading-5 ${dark ? "text-white" : "text-[#181b25]"}`}>{story.name}</span>
        <span className={`text-xs leading-4 ${dark ? "text-[#e1e4ea]" : "text-[#717784]"}`}>{story.city}</span>
      </span>
    </div>
  );
}

const card = "relative flex h-[480px] w-[78vw] max-w-[300px] shrink-0 snap-start flex-col justify-between overflow-hidden rounded-[24px] sm:w-[280px] md:h-[536px] lg:w-auto lg:max-w-none lg:flex-1 lg:basis-0 lg:min-w-[240px]";

function TextCard({ story }: { story: Extract<CustomerStory, { kind: "text" }> }) {
  return (
    <li
      className={`${card} border border-white bg-[linear-gradient(180deg,#fdf1f4_0%,rgba(253,241,244,0)_45%),linear-gradient(90deg,#fff_0%,#fff_100%)] px-6 pb-6 pt-8 shadow-[0px_12px_32px_0px_rgba(94,10,46,0.06)]`}
    >
      <QuoteUp size={72} variant="Bold" aria-hidden className="absolute right-4 top-[19px] rotate-180 text-[#f2a39e]/60" />
      <figure className="relative flex flex-col gap-5">
        <StarRating value={story.rating} size={18} gap={4} />
        <blockquote className="text-base leading-6 tracking-[-0.1px] text-[#525866]">{story.quote}</blockquote>
      </figure>
      <div className="relative flex flex-col gap-4">
        <ProductChip story={story} />
        <Customer story={story} />
      </div>
    </li>
  );
}

function ReelCard({ story }: { story: Extract<CustomerStory, { kind: "reel" }> }) {
  const [playing, setPlaying] = useState(false);
  return (
    <li className={`${card} bg-[#50052c] p-4`}>
      {playing && story.video ? (
        <video
          src={story.video}
          poster={story.poster}
          className="absolute inset-0 size-full object-cover"
          autoPlay
          controls
          playsInline
          onEnded={() => setPlaying(false)}
        />
      ) : (
        <>
          <Image
            src={story.poster}
            alt={`${story.name} talking about ${story.product.name}`}
            fill
            sizes="300px"
            className="object-cover"
            style={{ objectPosition: story.posterPosition ?? "50% 50%" }}
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,8,13,0.35)_0%,rgba(15,8,13,0)_25%,rgba(15,8,13,0)_55%,rgba(15,8,13,0.8)_100%)]"
          />
          <div className="relative flex items-center justify-between">
            <span className="flex items-center gap-1.5 rounded-full border border-white/[0.28] bg-white/[0.18] px-2 py-1 text-xs font-medium text-white">
              <span className="size-1.5 rounded-full bg-[#f2a39e]" />
              Customer feedback
            </span>
            <span className="rounded-full bg-black/40 px-2 py-1 text-xs font-medium text-white">{story.duration}</span>
          </div>
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play ${story.name}’s video review`}
            className="absolute left-1/2 top-[calc(50%-20px)] flex size-[68px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[1.5px] border-white/10 bg-white/25 text-white backdrop-blur-[6px] transition-transform hover:scale-105"
          >
            <Play size={22} variant="Bold" />
          </button>
          {playing && !story.video && (
            <p role="status" className="absolute inset-x-4 top-[calc(50%+28px)] text-center text-sm font-medium text-white">
              Video coming soon
            </p>
          )}
          <div className="relative flex flex-col gap-3">
            <ProductChip story={story} dark />
            <Customer story={story} dark />
          </div>
        </>
      )}
    </li>
  );
}

export function CustomerExperiences({ stories, samples = false }: { stories: CustomerStory[]; samples?: boolean }) {
  const track = useRef<HTMLUListElement>(null);
  const [page, setPage] = useState({ index: 0, count: 1 });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const count = Math.max(1, Math.ceil(el.scrollWidth / el.clientWidth - 0.05));
    const index = Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth));
    setPage({ index, count });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  if (stories.length === 0) return null;

  const go = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: "smooth" });
  const arrow = (active: boolean) =>
    `flex size-10 items-center justify-center rounded-full transition-colors md:size-12 ${
      active ? "bg-[#750d2f] text-white hover:bg-[#89122e]" : "bg-white text-[#0c0a20]"
    }`;

  return (
    <section
      aria-labelledby="experiences-title"
      className="flex w-full flex-col gap-8 bg-[linear-gradient(180deg,#fff5f0_42.25%,rgba(255,255,255,0)_100%),linear-gradient(90deg,#fff_0%,#fff_100%)] px-5 py-14 md:gap-12 md:px-10 md:py-16 lg:p-20"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h2 id="experiences-title" className="font-display text-[24px] font-medium leading-[1.2] tracking-[-0.28px] text-[#181b25] md:text-[28px]">
              Customer experiences
            </h2>
            {samples && (
              <span className="rounded-full border border-[#f2a39e] bg-white px-2.5 py-1 text-xs font-medium leading-4 text-[#750d2e]">
                Sample reviews
              </span>
            )}
          </div>
          <p className="text-base leading-6 tracking-[-0.1px] text-[#525866]">
            {samples
              ? "A preview of how customer reviews and reels will appear. Real stories are on their way."
              : "Real words and reels from people who ordered from MIROON."}
          </p>
        </div>
        {page.count > 1 && (
          <div className="hidden shrink-0 items-center gap-3 sm:flex">
            <button type="button" aria-label="Previous reviews" disabled={page.index === 0} onClick={() => go(page.index - 1)} className={arrow(page.index > 0)}>
              <ArrowRight2 data-motion="slide" size={22} variant="Linear" className="rotate-180" />
            </button>
            <button
              type="button"
              aria-label="Next reviews"
              disabled={page.index >= page.count - 1}
              onClick={() => go(page.index + 1)}
              className={arrow(page.index < page.count - 1)}
            >
              <ArrowRight2 data-motion="slide" size={22} variant="Linear" />
            </button>
          </div>
        )}
      </div>

      <ul
        ref={track}
        onScroll={measure}
        className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:mx-0 md:gap-6 md:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {stories.map((s) => (s.kind === "text" ? <TextCard key={s.id} story={s} /> : <ReelCard key={s.id} story={s} />))}
      </ul>

      {page.count > 1 && (
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: page.count }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Show reviews page ${i + 1}`}
              aria-current={i === page.index}
              onClick={() => go(i)}
              className={`h-2 rounded-full transition-all ${i === page.index ? "w-6 bg-[#89122e]" : "w-2 bg-[#e1e4ea]"}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}

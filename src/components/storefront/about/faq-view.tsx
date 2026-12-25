"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Add,
  Award,
  BagHappy,
  Box,
  Headphone,
  MessageText,
  Minus,
  Refresh2,
  SearchNormal1,
  Sms,
  Truck,
  Wallet,
} from "@/lib/iconsax";
import { ABOUT_IMAGES, FAQ_GROUPS, type FaqTopicId } from "@/lib/storefront/about";
import { PageHero } from "./page-hero";

const ICONS = { bag: BagHappy, truck: Truck, wallet: Wallet, refresh: Refresh2, box: Box, award: Award } as const;
type IconKey = keyof typeof ICONS;

const WHATSAPP = "https://wa.me/8801700000000";

/** First answer in each group starts open, matching the design. */
const DEFAULT_OPEN = new Set(FAQ_GROUPS.map((g) => `${g.id}-0`));

export function FaqView() {
  const [open, setOpen] = useState<Set<string>>(DEFAULT_OPEN);
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [active, setActive] = useState<FaqTopicId>(FAQ_GROUPS[0].id);

  const q = submitted.trim().toLowerCase();
  const groups = useMemo(() => {
    if (!q) return FAQ_GROUPS.map((g) => ({ ...g, items: g.items.map((it, i) => ({ ...it, key: `${g.id}-${i}` })) }));
    return FAQ_GROUPS.map((g) => ({
      ...g,
      items: g.items
        .map((it, i) => ({ ...it, key: `${g.id}-${i}` }))
        .filter((it) => `${it.q} ${it.a}`.toLowerCase().includes(q)),
    })).filter((g) => g.items.length > 0);
  }, [q]);

  const resultCount = groups.reduce((n, g) => n + g.items.length, 0);

  // Searching opens every match so the answer is visible straight away.
  const isOpen = (key: string) => (q ? true : open.has(key));

  function toggle(key: string) {
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  // Scroll-spy for the topic list.
  useEffect(() => {
    const els = FAQ_GROUPS.map((g) => document.getElementById(`faq-${g.id}`)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id.replace("faq-", "") as FaqTopicId);
      },
      { rootMargin: "-120px 0px -60% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [groups]);

  return (
    <div className="flex w-full flex-col gap-10 px-5 pb-16 pt-6 md:gap-14 md:px-10 md:pb-20 md:pt-8 lg:px-20 lg:pb-[104px] lg:pt-10">
      <PageHero
        crumbs={[{ label: "হোম", href: "/" }, { label: "সাহায্য", href: "/contact" }, { label: "সাধারণ জিজ্ঞাসা" }]}
        title="সাধারণ জিজ্ঞাসা"
        description="অর্ডার, ডেলিভারি, পেমেন্ট আর রিটার্ন নিয়ে দ্রুত উত্তর।"
        image={ABOUT_IMAGES.faqHero}
        imageAlt="A MIROON gift box with attar beside a lantern"
      >
        <form
          role="search"
          className="mt-2 flex h-14 w-full items-center gap-[10px] rounded-full bg-white pl-5 pr-2 md:w-[520px]"
          onSubmit={(e) => {
            e.preventDefault();
            setSubmitted(query);
          }}
        >
          <SearchNormal1 size={20} variant="Linear" className="shrink-0 text-[#717784]" />
          <label htmlFor="faq-search" className="sr-only">
            উত্তর খুঁজুন
          </label>
          <input
            id="faq-search"
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (!e.target.value) setSubmitted("");
            }}
            placeholder="উত্তর খুঁজুন"
            className="min-w-0 flex-1 bg-transparent text-base leading-6 text-[#181b25] placeholder:text-[#717784] focus:outline-none"
          />
          <button
            type="submit"
            className="h-10 shrink-0 rounded-full bg-[var(--color-brand-background,#89122e)] px-4 text-sm font-medium text-white hover:bg-[#750d2e]"
          >
            খুঁজুন
          </button>
        </form>
      </PageHero>

      <div className="flex w-full flex-col items-start gap-8 lg:flex-row lg:justify-between lg:gap-10">
        {/* Topics */}
        <nav
          aria-label="বিষয়"
          className="w-full rounded-2xl border border-[#e1e4ea] px-3 pb-3 pt-4 lg:sticky lg:top-28 lg:w-[296px] lg:shrink-0"
        >
          <p className="px-0 pb-2 text-sm font-medium leading-5 tracking-[-0.1px] text-[#717784]">বিষয়</p>
          <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 [scrollbar-width:none] lg:flex-col lg:gap-0.5">
            {FAQ_GROUPS.map((g) => {
              const Icon = ICONS[g.icon as IconKey];
              const on = active === g.id;
              return (
                <li key={g.id} className="shrink-0 lg:w-full">
                  <a
                    href={`#faq-${g.id}`}
                    onClick={() => setActive(g.id)}
                    aria-current={on ? "true" : undefined}
                    className={`flex items-center gap-3 rounded-[10px] px-3 py-[10px] tracking-[-0.1px] transition-colors ${
                      on ? "bg-[#fdf1f4]" : "hover:bg-[#f5f7fa]"
                    }`}
                  >
                    <Icon size={20} variant="Linear" className={on ? "text-[#750d2e]" : "text-[#181b25]"} />
                    <span
                      className={`flex-1 whitespace-nowrap text-base leading-6 ${
                        on ? "font-medium text-[#750d2e]" : "text-[#181b25]"
                      }`}
                    >
                      {g.title}
                    </span>
                    <span className="text-sm leading-5 text-[#717784]">{g.items.length}</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Questions */}
        <div className="flex w-full min-w-0 flex-col gap-10 lg:max-w-[880px] lg:gap-12">
          {q && (
            <p className="text-sm text-[#525866]" role="status">
              {resultCount === 0
                ? `No answers match “${submitted}”. Try another word, or contact us below.`
                : `${resultCount} ${resultCount === 1 ? "answer" : "answers"} for “${submitted}”`}{" "}
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSubmitted("");
                }}
                className="font-medium text-[#89122e] underline underline-offset-2"
              >
                মুছে ফেলুন
              </button>
            </p>
          )}

          {groups.map((g) => {
            const Icon = ICONS[g.icon as IconKey];
            return (
              <section key={g.id} id={`faq-${g.id}`} className="flex scroll-mt-28 flex-col gap-3">
                <div className="flex items-center gap-3 pb-2">
                  <span className="flex size-10 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
                    <Icon size={20} variant="Linear" />
                  </span>
                  <h2 className="font-display text-2xl font-medium leading-8 tracking-[-0.1px] text-[#181b25]">{g.title}</h2>
                </div>

                {g.items.map((it) => {
                  const expanded = isOpen(it.key);
                  const panelId = `faq-panel-${it.key}`;
                  return (
                    <div
                      key={it.key}
                      className={`flex flex-col rounded-2xl px-5 py-5 transition-colors md:px-6 ${
                        expanded ? "gap-[10px] bg-[#f5f7fa]" : "border border-[#e1e4ea] hover:bg-[#fafbfc]"
                      }`}
                    >
                      <h3>
                        <button
                          type="button"
                          aria-expanded={expanded}
                          aria-controls={panelId}
                          onClick={() => toggle(it.key)}
                          className="flex w-full items-center gap-4 text-left"
                        >
                          <span className="flex-1 text-base font-medium leading-7 tracking-[-0.1px] text-[#181b25] md:text-lg">
                            {it.q}
                          </span>
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-full ${
                              expanded ? "bg-[var(--color-brand-background,#89122e)] text-white" : "bg-[#f5f7fa] text-[#181b25]"
                            }`}
                          >
                            {expanded ? <Minus size={20} variant="Linear" /> : <Add size={20} variant="Linear" />}
                          </span>
                        </button>
                      </h3>
                      {expanded && (
                        <p id={panelId} className="pr-0 text-base leading-6 tracking-[-0.1px] text-[#525866] md:pr-12">
                          {it.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </section>
            );
          })}
        </div>
      </div>

      {/* Still need help */}
      <section className="flex w-full flex-col gap-6 rounded-[20px] bg-[#fdf1f4] p-6 md:rounded-[24px] md:p-10 lg:p-12">
        <div className="flex flex-col gap-2 tracking-[-0.1px]">
          <h2 className="font-display text-[26px] font-medium leading-[34px] text-[#181b25] md:text-[30px] md:leading-[38px]">
            আরও সাহায্য লাগবে?
          </h2>
          <p className="text-base leading-7 text-[#525866] md:text-lg">
            Can’t find your answer? Our team is happy to help.{" "}
            <Link href="/contact" className="font-medium text-[#750d2e] underline underline-offset-2">
              আমাদের মেসেজ করুন
            </Link>
          </p>
        </div>
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {[
            {
              icon: Headphone,
              label: "কল করুন",
              value: "+880 1700-000000",
              note: "শনি থেকে বৃহস্পতিবার, সকাল ১০টা–রাত ৮টা",
              cta: "এখনই কল করুন",
              href: "tel:+8801700000000",
            },
            {
              icon: MessageText,
              label: "WhatsApp",
              value: "যেকোনো সময় মেসেজ করুন",
              note: "কয়েক ঘণ্টার মধ্যে উত্তর",
              cta: "হোয়াটসঅ্যাপ খুলুন",
              href: WHATSAPP,
              external: true,
            },
            {
              icon: Sms,
              label: "ইমেইল",
              value: "hello@miroon.example.com",
              note: "২৪ ঘণ্টার মধ্যে উত্তর",
              cta: "ইমেইল করুন",
              href: "mailto:hello@miroon.example.com",
            },
          ].map((c) => (
            <div key={c.label} className="flex flex-col items-start gap-[14px] rounded-2xl bg-white p-6">
              <span className="flex size-11 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
                <c.icon size={22} variant="Linear" />
              </span>
              <div className="flex w-full flex-col gap-1 tracking-[-0.1px]">
                <span className="text-sm leading-5 text-[#717784]">{c.label}</span>
                <span className="break-all text-lg font-medium leading-7 text-[#181b25]">{c.value}</span>
                <span className="text-sm leading-5 text-[#525866]">{c.note}</span>
              </div>
              <Link
                href={c.href}
                {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="flex h-14 whitespace-nowrap w-full items-center justify-center rounded-full border border-[#e1e4ea] bg-white px-4 text-sm font-medium leading-5 tracking-[-0.1px] text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] hover:bg-[#f5f7fa]"
              >
                {c.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

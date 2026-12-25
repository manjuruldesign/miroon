"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Award,
  BagHappy,
  Book,
  Box,
  Card,
  Clock,
  Headphone,
  Lock,
  MessageText,
  Money,
  ShieldTick,
  Sms,
  Truck,
  Wallet,
} from "@/lib/iconsax";
import type { Icon } from "iconsax-react";
import {
  LEGAL_NAV,
  RETURNABLE_ITEMS,
  RETURN_STEPS,
  type LegalBlock,
  type LegalDoc,
  type ShortIcon,
} from "@/lib/storefront/legal";

const ICONS: Record<ShortIcon, Icon> = {
  lock: Lock,
  card: Card,
  truck: Truck,
  sms: Sms,
  clock: Clock,
  shield: ShieldTick,
  wallet: Wallet,
  box: Box,
  bag: BagHappy,
  money: Money,
  award: Award,
};

const PHONE = "+880 1700-000000";
const EMAIL = "hello@miroon.example.com";

/** Turns the email address inside copy into a mailto link. */
function withLinks(text: string) {
  const parts = text.split(EMAIL);
  return parts.flatMap((part, i) =>
    i === 0
      ? [part]
      : [
          <a key={i} href={`mailto:${EMAIL}`} className="font-medium text-[#750d2e] underline-offset-2 hover:underline">
            {EMAIL}
          </a>,
          part,
        ]
  );
}

function Bullet() {
  return (
    <span aria-hidden className="flex h-6 w-1.5 shrink-0 items-center">
      <span className="size-1.5 rounded-full bg-[#89122e]" />
    </span>
  );
}

function Blocks({ blocks }: { blocks: LegalBlock[] }) {
  return (
    <div className="flex w-full flex-col gap-3 text-base leading-6 tracking-[-0.1px] text-[#525866] md:pl-11">
      {blocks.map((b, i) =>
        b.kind === "p" ? (
          <p key={i}>{withLinks(b.text)}</p>
        ) : (
          <div key={i} className="flex w-full items-start gap-3">
            <Bullet />
            <p className="min-w-0 flex-1">
              {b.label && <span className="font-medium text-[#181b25]">{b.label}</span>}
              {b.label ? ": " : ""}
              {withLinks(b.text)}
            </p>
          </div>
        )
      )}
    </div>
  );
}

function Divider() {
  return <div aria-hidden className="h-px w-full shrink-0 bg-[#f2f5f8]" />;
}

/** Eight-point-star lattice standing in for the hero photograph. */
function HeroArt() {
  return (
    <div aria-hidden className="absolute inset-y-0 right-0 hidden w-[760px] md:block">
      <svg className="absolute inset-0 size-full opacity-[0.12]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="legal-stars" width="56" height="56" patternUnits="userSpaceOnUse">
            <g fill="none" stroke="#f2a39e" strokeWidth="1">
              <rect x="14" y="14" width="28" height="28" />
              <rect x="14" y="14" width="28" height="28" transform="rotate(45 28 28)" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#legal-stars)" />
      </svg>
      <div className="absolute right-[12%] top-1/2 size-[260px] -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(245,181,68,0.35)_0%,rgba(137,18,46,0.15)_45%,rgba(33,5,23,0)_70%)]" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#210517] to-[rgba(33,5,23,0)] to-[35%]" />
    </div>
  );
}

export function LegalPage({ doc }: { doc: LegalDoc }) {
  const toc = useMemo(() => {
    const extras = doc.extras
      ? [
          { id: "how-a-return-works", label: "রিটার্ন যেভাবে হয়" },
          { id: "what-can-be-returned", label: "যা ফেরত দেওয়া যায়" },
        ]
      : [];
    return [...extras, ...doc.sections.map((s, i) => ({ id: s.id, label: `${i + 1}. ${s.title}` }))];
  }, [doc]);

  const [active, setActive] = useState(toc[0]?.id);

  // Scroll-spy: highlight the section nearest the top of the viewport.
  useEffect(() => {
    const els = toc.map((t) => document.getElementById(t.id)).filter(Boolean) as HTMLElement[];
    const onScroll = () => {
      const offset = 140;
      let current = els[0]?.id;
      for (const el of els) if (el.getBoundingClientRect().top - offset <= 0) current = el.id;
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = els[els.length - 1]?.id;
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [toc]);

  function jump(e: React.MouseEvent, id: string) {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 128, behavior: "smooth" });
    history.replaceState(null, "", `#${id}`);
  }

  return (
    <div className="flex w-full flex-col gap-10 px-5 pb-[104px] pt-10 md:px-10 lg:px-20">
      {/* Hero */}
      <section
        className="relative flex w-full items-center overflow-hidden rounded-3xl px-6 py-10 md:px-14 md:py-12"
        style={{ backgroundImage: "linear-gradient(90deg, #210517 0%, #33081c 100%)" }}
      >
        <HeroArt />
        <div className="relative flex max-w-[640px] flex-col gap-4 text-white tracking-[-0.1px]">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 whitespace-pre text-sm leading-5">
            <Link href="/" className="hover:underline">
              হোম
            </Link>
            <span>/</span>
            <Link href="/account/help" className="hover:underline">
              সাহায্য
            </Link>
            <span>/</span>
            <span aria-current="page">{doc.title}</span>
          </nav>
          <h1 className="text-4xl font-medium leading-[44px] md:text-5xl md:leading-[60px]">{doc.title}</h1>
          <p className="text-lg leading-7">{doc.intro}</p>
          <div className="flex flex-wrap items-center gap-4 text-sm font-medium leading-5">
            <span className="flex items-center gap-1.5">
              <Clock size={16} variant="Linear" />
              সর্বশেষ আপডেট: {doc.updated}
            </span>
            <span className="flex items-center gap-1.5">
              <Book size={16} variant="Linear" />
              {doc.readTime}
            </span>
          </div>
        </div>
      </section>

      {/* Policy tabs */}
      <nav aria-label="Policies" className="-mx-1 flex gap-2 overflow-x-auto px-1">
        {LEGAL_NAV.map((n) => {
          const current = n.slug === doc.slug;
          return (
            <Link
              key={n.slug}
              href={`/${n.slug}`}
              aria-current={current ? "page" : undefined}
              className={`shrink-0 whitespace-nowrap rounded-full px-[18px] py-2.5 text-sm font-medium leading-5 tracking-[-0.1px] transition-colors ${
                current ? "bg-[#89122e] text-white" : "border border-[#e1e4ea] text-[#181b25] hover:bg-[#f9f9fb]"
              }`}
            >
              {n.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex w-full flex-col items-start gap-10 lg:flex-row">
        {/* Aside */}
        <aside className="flex w-full flex-col gap-5 lg:sticky lg:top-28 lg:w-[296px] lg:shrink-0">
          <nav aria-label="এই পেজে" className="hidden flex-col gap-0.5 rounded-2xl border border-[#e1e4ea] px-4 pb-4 pt-5 lg:flex">
            <p className="pb-2 text-sm font-medium leading-5 tracking-[-0.1px] text-[#717784]">এই পেজে</p>
            {toc.map((t) => {
              const on = active === t.id;
              return (
                <a
                  key={t.id}
                  href={`#${t.id}`}
                  onClick={(e) => jump(e, t.id)}
                  aria-current={on ? "location" : undefined}
                  className={`rounded-lg py-2 pl-3 pr-2 text-sm leading-5 tracking-[-0.1px] transition-colors ${
                    on ? "bg-[#fdf1f4] font-medium text-[#750d2e]" : "text-[#525866] hover:bg-[#f9f9fb] hover:text-[#181b25]"
                  }`}
                >
                  {t.label}
                </a>
              );
            })}
          </nav>

          <div className="hidden flex-col gap-3 rounded-2xl bg-[#f5f7fa] p-6 lg:flex">
            <span className="flex size-10 items-center justify-center rounded-full bg-white text-[#89122e]">
              <Headphone size={20} variant="Linear" />
            </span>
            <p className="text-lg font-medium leading-7 text-[#181b25]">সাহায্য লাগবে?</p>
            <p className="text-sm leading-5 text-[#525866]">শনিবার থেকে বৃহস্পতিবার, সকাল ১০টা থেকে রাত ৮টা, কয়েক ঘণ্টার মধ্যে উত্তর দিই।</p>
            <a href="tel:+8801700000000" className="flex items-center gap-2 text-sm font-medium text-[#181b25] hover:text-[#750d2e]">
              <MessageText size={16} variant="Linear" className="text-[#89122e]" />
              {PHONE}
            </a>
            <a href={`mailto:${EMAIL}`} className="flex items-center gap-2 text-sm font-medium text-[#181b25] hover:text-[#750d2e]">
              <Sms size={16} variant="Linear" className="text-[#89122e]" />
              {EMAIL}
            </a>
            <Link
              href="/contact"
              className="flex h-14 whitespace-nowrap w-full items-center justify-center rounded-full border border-[#e1e4ea] bg-white px-4 text-sm font-medium text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f9f9f9]"
            >
              যোগাযোগ করুন
            </Link>
          </div>
        </aside>

        {/* Content */}
        <article className="flex w-full min-w-0 flex-1 flex-col gap-8">
          <section className="flex w-full flex-col gap-5 rounded-2xl bg-[#f5f7fa] p-6 md:p-7">
            <h2 className="text-lg font-medium leading-7 tracking-[-0.1px] text-[#181b25]">সংক্ষেপে</h2>
            <div className="grid w-full grid-cols-1 gap-5 md:grid-cols-2">
              {doc.shortVersion.map((s) => {
                const IconC = ICONS[s.icon];
                return (
                  <div key={s.text} className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-[#89122e]">
                      <IconC size={20} variant="Linear" />
                    </span>
                    <p className="text-sm leading-5 tracking-[-0.1px] text-[#181b25]">{s.text}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {doc.extras && (
            <>
              <section id="how-a-return-works" className="flex w-full scroll-mt-32 flex-col gap-5">
                <h2 className="text-2xl font-medium leading-8 tracking-[-0.1px] text-[#181b25]">রিটার্ন যেভাবে হয়</h2>
                <ol className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {RETURN_STEPS.map((s, i) => {
                    const IconC = ICONS[s.icon];
                    return (
                      <li key={s.title} className="flex flex-col gap-2.5 rounded-2xl border border-[#e1e4ea] p-5">
                        <div className="flex items-center justify-between">
                          <span className="flex size-10 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
                            <IconC size={20} variant="Linear" />
                          </span>
                          <span className="text-xs font-medium leading-4 text-[#717784]">Step {i + 1}</span>
                        </div>
                        <p className="text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25]">{s.title}</p>
                        <p className="text-sm leading-5 tracking-[-0.1px] text-[#525866]">{s.text}</p>
                      </li>
                    );
                  })}
                </ol>
              </section>
              <Divider />
              <section id="what-can-be-returned" className="flex w-full scroll-mt-32 flex-col gap-5">
                <h2 className="text-2xl font-medium leading-8 tracking-[-0.1px] text-[#181b25]">যা ফেরত দেওয়া যায়</h2>
                <div className="w-full overflow-x-auto rounded-2xl border border-[#e1e4ea]">
                  <table className="w-full min-w-[560px] border-collapse text-left tracking-[-0.1px]">
                    <thead className="bg-[#f5f7fa] text-xs font-medium leading-4 text-[#717784]">
                      <tr>
                        <th scope="col" className="w-[240px] px-5 py-3 font-medium">পণ্য</th>
                        <th scope="col" className="w-[150px] px-2 py-3 font-medium">ফেরতযোগ্য</th>
                        <th scope="col" className="px-5 py-3 pl-2 font-medium">শর্ত</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm leading-5">
                      {RETURNABLE_ITEMS.map((r) => (
                        <tr key={r.item} className="border-t border-[#f2f5f8]">
                          <th scope="row" className="px-5 py-3.5 font-medium text-[#181b25]">
                            {r.item}
                          </th>
                          <td className="px-2 py-3.5">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-[3px] text-xs font-medium leading-4 ${
                                r.status === "yes"
                                  ? "bg-[#ebf8cc] text-[#1d4b03]"
                                  : r.status === "partial"
                                    ? "bg-[#faf1c8] text-[#663900]"
                                    : "bg-[#fce3cf] text-[#710610]"
                              }`}
                            >
                              {r.label}
                            </span>
                          </td>
                          <td className="py-3.5 pl-2 pr-5 text-[#525866]">{r.condition}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}

          {doc.sections.map((s, i) => (
            <div key={s.id} className="flex w-full flex-col gap-8">
              <Divider />
              <section id={s.id} className="flex w-full scroll-mt-32 flex-col gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#fdf1f4] text-sm font-medium text-[#750d2e]">
                    {i + 1}
                  </span>
                  <h2 className="text-2xl font-medium leading-8 tracking-[-0.1px] text-[#181b25]">{s.title}</h2>
                </div>
                <Blocks blocks={s.blocks} />
              </section>
            </div>
          ))}

          <Divider />
          <section className="flex w-full flex-col items-start gap-5 rounded-2xl border border-[#e1e4ea] p-6 md:flex-row md:items-center md:p-7">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
              <MessageText size={24} variant="Linear" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1 tracking-[-0.1px]">
              <p className="text-lg font-medium leading-7 text-[#181b25]">আরও প্রশ্ন আছে?</p>
              <p className="text-sm leading-5 text-[#525866]">{withLinks(doc.stillQuestions)}</p>
            </div>
            <Link
              href="/contact"
              className="flex h-14 whitespace-nowrap shrink-0 items-center justify-center rounded-full bg-[#89122e] px-4 text-sm font-medium text-white transition-colors hover:bg-[#750d2e]"
            >
              যোগাযোগ করুন
            </Link>
          </section>
        </article>
      </div>
    </div>
  );
}

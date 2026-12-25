"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { ArrowDown2, Book, Clock, HappyEmoji, Sms } from "@/lib/iconsax";
import {
  ABOUT_IMAGES,
  ARTICLES,
  FEATURED_ARTICLE,
  JOURNAL_TOPICS,
  formatArticleDate,
  hasDetail,
  type Article,
  type JournalTopic,
} from "@/lib/storefront/about";
import { ImageSlot } from "./image-slot";
import { PageHero, btnPrimary, btnSecondary } from "./page-hero";

type Sort = "newest" | "oldest" | "quick";
const SORT_LABEL: Record<Sort, string> = { newest: "Newest", oldest: "Oldest", quick: "Quickest read" };
const PAGE = 6;
const ALL = [FEATURED_ARTICLE, ...ARTICLES];

function matches(a: Article, t: JournalTopic) {
  return t === "All" || a.topic === t || (a.alsoIn ?? []).includes(t as Exclude<JournalTopic, "All">);
}

function TopicTag({ children, solid }: { children: string; solid?: boolean }) {
  return (
    <span
      className={`rounded-full px-[10px] py-1 text-xs font-medium leading-4 tracking-[-0.1px] ${
        solid ? "bg-[var(--color-brand-background,#89122e)] text-white" : "bg-[#fdf1f4] text-[#750d2e]"
      }`}
    >
      {children}
    </span>
  );
}

function ArticleCard({ a }: { a: Article }) {
  const inner = <ArticleCardBody a={a} />;
  return hasDetail(a) ? (
    <Link href={`/journal/${a.slug}`} className="group flex min-w-0 flex-col">
      {inner}
    </Link>
  ) : (
    inner
  );
}

function ArticleCardBody({ a }: { a: Article }) {
  return (
    <article className="flex min-w-0 flex-col items-start gap-[14px]">
      <ImageSlot
        src={a.image}
        alt={a.title}
        tone={a.tone}
        className="aspect-[4/3] w-full rounded-[20px] lg:aspect-auto lg:h-[280px]"
        sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
      />
      <div className="flex items-center gap-[10px]">
        <TopicTag>{a.topic}</TopicTag>
        <span className="text-sm leading-5 tracking-[-0.1px] text-[#717784]">{a.minutes} min read</span>
      </div>
      <h3 className="text-lg font-medium leading-7 tracking-[-0.1px] text-[#181b25] group-hover:underline md:text-xl md:leading-[30px]">
        {a.title}
      </h3>
      <p className="text-base leading-6 tracking-[-0.1px] text-[#525866]">{a.excerpt}</p>
      <time dateTime={a.date} className="text-sm leading-5 tracking-[-0.1px] text-[#717784]">
        {formatArticleDate(a.date)}
      </time>
    </article>
  );
}

export function JournalView() {
  const [topic, setTopic] = useState<JournalTopic>("All");
  const [sort, setSort] = useState<Sort>("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [visible, setVisible] = useState(PAGE);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [subState, setSubState] = useState<"idle" | "saving" | "error">("idle");

  async function subscribe(e: React.FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) return;
    setSubState("saving");
    // Table is newer than the generated types, so use the untyped client here.
    const supabase = createClient() as unknown as SupabaseClient;
    const { error } = await supabase.from("newsletter_subscribers").insert({ email: value, source: "journal" });
    // 23505 = already subscribed; treat as success.
    if (error && error.code !== "23505") {
      setSubState("error");
      return;
    }
    setSubscribed(true);
  }

  const showFeatured = matches(FEATURED_ARTICLE, topic);

  const list = useMemo(() => {
    // The featured article sits in its own card; when filtered out it is not repeated below.
    const base = ARTICLES.filter((a) => matches(a, topic));
    return [...base].sort((x, y) =>
      sort === "quick" ? x.minutes - y.minutes : sort === "oldest" ? x.date.localeCompare(y.date) : y.date.localeCompare(x.date),
    );
  }, [topic, sort]);

  const shown = list.slice(0, visible);
  const total = ALL.filter((a) => matches(a, topic)).length;

  return (
    <div className="flex w-full flex-col gap-10 px-5 pb-16 pt-6 md:gap-12 md:px-10 md:pb-20 md:pt-8 lg:px-20 lg:pb-[104px] lg:pt-10">
      <PageHero
        crumbs={[{ label: "Home", href: "/" }, { label: "About us", href: "/our-story" }, { label: "Journal" }]}
        title="The MIROON journal"
        description="Reading lists, guides and gentle reminders for living your faith a little more fully, every day."
        image={ABOUT_IMAGES.journalHero}
        imageAlt="An open book, a glass of tea and dates by a lantern"
      >
        <div className="flex flex-wrap items-center gap-4 text-sm font-medium leading-5 tracking-[-0.1px] text-white">
          <span className="flex items-center gap-1.5">
            <Book size={16} variant="Linear" />
            {ALL.length} articles
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={16} variant="Linear" />
            New every two weeks
          </span>
        </div>
      </PageHero>

      {/* Filters */}
      <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 md:pb-0" role="tablist" aria-label="Journal topics">
          {JOURNAL_TOPICS.map((t) => {
            const active = t === topic;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setTopic(t);
                  setVisible(PAGE);
                }}
                className={`shrink-0 rounded-full px-4 py-[9px] text-sm font-medium leading-5 tracking-[-0.1px] transition-colors ${
                  active
                    ? "bg-[var(--color-brand-background,#89122e)] text-white"
                    : "border border-[#e1e4ea] text-[#181b25] hover:bg-[#f5f7fa]"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>
        <div className="relative shrink-0 self-start lg:self-auto">
          <button
            type="button"
            aria-haspopup="listbox"
            aria-expanded={sortOpen}
            onClick={() => setSortOpen((o) => !o)}
            className="flex h-14 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#e1e4ea] px-5 text-sm tracking-[-0.1px]"
          >
            <span className="text-[#717784]">Sort by:</span>
            <span className="font-medium text-[#181b25]">{SORT_LABEL[sort]}</span>
            <ArrowDown2 size={14} variant="Linear" className="text-[#717784]" />
          </button>
          {sortOpen && (
            <ul
              role="listbox"
              className="absolute left-0 top-full z-20 mt-2 w-44 overflow-hidden rounded-[14px] border border-[#e1e4ea] bg-white py-1 shadow-[0px_12px_24px_0px_rgba(26,5,15,0.1)] lg:left-auto lg:right-0"
            >
              {(Object.keys(SORT_LABEL) as Sort[]).map((k) => (
                <li key={k}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={k === sort}
                    onClick={() => {
                      setSort(k);
                      setSortOpen(false);
                    }}
                    className={`w-full px-4 py-2 text-left text-sm hover:bg-[#f5f7fa] ${
                      k === sort ? "font-medium text-[#89122e]" : "text-[#181b25]"
                    }`}
                  >
                    {SORT_LABEL[k]}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Featured */}
      {showFeatured && (
        <article className="flex w-full flex-col overflow-hidden rounded-[20px] bg-[#f5f7fa] md:rounded-[24px] lg:flex-row lg:items-center">
          <ImageSlot
            src={FEATURED_ARTICLE.image}
            alt={FEATURED_ARTICLE.title}
            tone={FEATURED_ARTICLE.tone}
            className="aspect-[16/10] w-full shrink-0 rounded-[20px] lg:aspect-auto lg:h-[440px] lg:w-1/2"
            sizes="(min-width: 1024px) 640px, 100vw"
            priority
          />
          <div className="flex min-w-0 flex-1 flex-col items-start gap-5 p-6 md:p-10 lg:px-14 lg:py-0">
            <div className="flex flex-wrap items-center gap-[10px]">
              <TopicTag solid>Featured</TopicTag>
              <TopicTag>{FEATURED_ARTICLE.topic}</TopicTag>
              <span className="text-sm leading-5 tracking-[-0.1px] text-[#717784]">{FEATURED_ARTICLE.minutes} min read</span>
            </div>
            <h2 className="font-display text-[26px] font-medium leading-[34px] tracking-[-0.1px] text-[#181b25] md:text-[32px] md:leading-10 lg:text-[36px] lg:leading-[44px]">
              {FEATURED_ARTICLE.title}
            </h2>
            <p className="text-base leading-7 tracking-[-0.1px] text-[#525866] md:text-lg">{FEATURED_ARTICLE.excerpt}</p>
            <div className="flex items-center gap-[10px]">
              <span className="flex size-8 items-center justify-center rounded-full bg-[var(--color-brand-background,#89122e)] text-sm font-medium text-white">
                M
              </span>
              <span className="text-sm font-medium leading-5 tracking-[-0.1px] text-[#525866]">
                MIROON editorial team · {formatArticleDate(FEATURED_ARTICLE.date)}
              </span>
            </div>
            <Link href={`/journal/${FEATURED_ARTICLE.slug}`} className={btnPrimary}>
              Read article
              <HappyEmoji size={20} variant="Linear" />
            </Link>
          </div>
        </article>
      )}

      {/* Latest */}
      <div className="flex w-full items-end justify-between gap-4 tracking-[-0.1px]">
        <h2 className="font-display text-[26px] font-medium leading-[34px] text-[#181b25] md:text-[30px] md:leading-[38px]">
          Latest articles
        </h2>
        <span className="shrink-0 text-sm leading-5 text-[#717784]">
          Showing {shown.length + (showFeatured ? 1 : 0)} of {total}
        </span>
      </div>

      {shown.length > 0 ? (
        <div className="grid w-full grid-cols-1 gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-12">
          {shown.map((a) => (
            <ArticleCard key={a.slug} a={a} />
          ))}
        </div>
      ) : (
        <p className="rounded-[20px] bg-[#f5f7fa] py-16 text-center text-base text-[#525866]">
          {showFeatured ? "That’s the only article on this topic so far." : "No articles on this topic yet."}
        </p>
      )}

      {visible < list.length && (
        <div className="flex justify-center">
          <button type="button" className={btnSecondary} onClick={() => setVisible((v) => v + PAGE)}>
            Load more articles
          </button>
        </div>
      )}

      {/* Newsletter */}
      <section className="flex w-full flex-col gap-6 rounded-[20px] bg-[linear-gradient(90deg,#210517_0%,#33081c_100%)] p-6 md:rounded-[24px] md:p-10 lg:flex-row lg:items-center lg:justify-between lg:px-16 lg:py-14">
        <div className="flex max-w-[520px] flex-col gap-[10px] tracking-[-0.1px] text-white">
          <h2 className="font-display text-[26px] font-medium leading-[34px] md:text-[30px] md:leading-[38px]">
            Get the journal in your inbox
          </h2>
          <p className="text-base leading-6">
            One email every two weeks. New articles, reading lists and early access to collections. No spam.
          </p>
        </div>
        {subscribed ? (
          <p role="status" className="rounded-full bg-white/10 px-5 py-3 text-base font-medium text-white">
            JazakAllah khair, you’re on the list.
          </p>
        ) : (
          <form
            className="flex h-14 w-full items-center gap-2 rounded-full bg-white pl-5 pr-2 lg:w-[460px] lg:shrink-0"
            onSubmit={subscribe}
          >
            <Sms size={18} variant="Linear" className="shrink-0 text-[#717784]" />
            <label htmlFor="journal-email" className="sr-only">
              Email address
            </label>
            <input
              id="journal-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
              className="min-w-0 flex-1 bg-transparent text-base leading-6 text-[#181b25] placeholder:text-[#717784] focus:outline-none"
            />
            <button
              type="submit"
              disabled={subState === "saving"}
              className="h-10 shrink-0 rounded-full bg-[var(--color-brand-background,#89122e)] px-4 text-sm font-medium text-white hover:bg-[#750d2e] disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]"
            >
              {subState === "saving" ? "Saving…" : "Subscribe"}
            </button>
          </form>
        )}
        {subState === "error" && !subscribed && (
          <p role="alert" className="text-sm text-[#f2a39e]">
            Something went wrong. Please try again.
          </p>
        )}
      </section>
    </div>
  );
}

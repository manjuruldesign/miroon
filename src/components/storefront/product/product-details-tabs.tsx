"use client";

import { useEffect, useState } from "react";
import type { ProductSpec } from "@/lib/storefront/product-content";
import type { Review, ReviewSummary } from "@/lib/storefront/reviews";
import { ReviewsPanel, type ReviewProduct } from "./reviews";

type Props = {
  headline: string;
  paragraphs: string[];
  specs: ProductSpec[];
  howToUse: string[];
  reviewProduct: ReviewProduct;
  reviews: Review[];
  summary: ReviewSummary;
};

/** Figma "Details" card (4380:11652): tabs, description and a specifications table. */
export function ProductDetailsTabs({ headline, paragraphs, specs, howToUse, reviewProduct, reviews, summary }: Props) {
  const reviewsTab = summary.count > 0 ? `রিভিউ (${summary.count})` : "রিভিউ";
  const tabs = ["বিস্তারিত", "ব্যবহারবিধি", reviewsTab];
  const [tab, setTab] = useState<string>("বিস্তারিত");
  // "#reviews" (from the rating link or the share sheet) opens the Reviews tab.
  useEffect(() => {
    const open = () => window.location.hash === "#reviews" && setTab(reviewsTab);
    const t = setTimeout(open, 0);
    window.addEventListener("hashchange", open);
    return () => {
      clearTimeout(t);
      window.removeEventListener("hashchange", open);
    };
  }, [reviewsTab]);

  return (
    <section className="flex w-full flex-col gap-6 rounded-[24px] border border-[#e1e4ea] bg-white p-5 md:gap-8 md:p-8">
      <div role="tablist" aria-label="Product information" className="flex gap-6 overflow-x-auto border-b border-[#e1e4ea] md:gap-8">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`-mb-px shrink-0 border-b-2 pb-3.5 text-base font-medium leading-6 tracking-[-0.1px] transition-colors ${
              tab === t ? "border-[#89122e] text-[#181b25]" : "border-transparent text-[#717784] hover:text-[#181b25]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "বিস্তারিত" && (
        <div role="tabpanel" className="flex flex-col gap-8 tracking-[-0.1px] lg:flex-row lg:gap-16">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <h2 className="text-xl font-medium leading-[30px] text-[#181b25]">{headline}</h2>
            {paragraphs.map((p) => (
              <p key={p} className="text-base leading-6 text-[#525866]">
                {p}
              </p>
            ))}
          </div>
          {specs.length > 0 && (
            <dl className="w-full shrink-0 overflow-hidden rounded-[16px] bg-[#f5f7fa] text-sm lg:w-[480px]">
              {specs.map((s, i) => (
                <div key={s.label} className={`flex items-start justify-between gap-6 px-5 py-3.5 ${i > 0 ? "border-t border-[#e1e4ea]" : ""}`}>
                  <dt className="leading-5 text-[#717784]">{s.label}</dt>
                  <dd className="text-right font-medium leading-5 text-[#181b25]">{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}

      {tab === "ব্যবহারবিধি" && (
        <ol role="tabpanel" className="flex max-w-[670px] flex-col gap-3">
          {howToUse.map((step, i) => (
            <li key={step} className="flex gap-3 text-base leading-6 tracking-[-0.1px] text-[#525866]">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#fdf1f4] text-xs font-medium text-[#750d2e]">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      )}

      {tab === reviewsTab && <ReviewsPanel product={reviewProduct} reviews={reviews} summary={summary} />}
    </section>
  );
}

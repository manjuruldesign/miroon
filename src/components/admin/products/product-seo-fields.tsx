"use client";

import * as React from "react";
import { CloseCircle } from "@/lib/iconsax";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ProductSeo } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";

export const SEO_TITLE_MAX = 70;
export const SEO_DESCRIPTION_MAX = 170;
const SITE = "miroon.example.com";

/**
 * Search and sharing settings. Empty fields fall back to the product name /
 * subtitle / cover photo on the storefront, so nothing here blocks saving.
 */
export function ProductSeoFields({
  seo,
  onChange,
  fallbackTitle,
  fallbackDescription,
  slug,
  photos,
  errors,
}: {
  seo: ProductSeo;
  onChange: (next: ProductSeo) => void;
  fallbackTitle: string;
  fallbackDescription: string;
  slug: string;
  photos: string[];
  errors: Record<string, string>;
}) {
  const [keyword, setKeyword] = React.useState("");

  const title = seo.seo_title.trim() || fallbackTitle || "Product name";
  const description =
    seo.seo_description.trim() || fallbackDescription || "Add a meta description to control this snippet.";
  const ogImage = seo.og_image_url ?? photos[0] ?? null;

  function addKeyword(raw: string) {
    const parts = raw
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean)
      .filter((k) => !seo.seo_keywords.includes(k));
    if (parts.length) onChange({ ...seo, seo_keywords: [...seo.seo_keywords, ...parts].slice(0, 15) });
    setKeyword("");
  }

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <div className="flex flex-col gap-1">
        <Input
          label="Meta title"
          value={seo.seo_title}
          placeholder={fallbackTitle ? `${fallbackTitle} | MIROON` : "e.g. Oud Al Layl attar, 6ml alcohol-free | MIROON"}
          onChange={(e) => onChange({ ...seo, seo_title: e.target.value })}
          error={errors.seo_title}
        />
        <Counter value={seo.seo_title.length} max={SEO_TITLE_MAX} ideal={[30, 60]} />
      </div>

      <div className="flex flex-col gap-1">
        <Textarea
          label="Meta description"
          value={seo.seo_description}
          rows={3}
          placeholder="One or two sentences on what it is, who it's for, and why it's worth buying."
          onChange={(e) => onChange({ ...seo, seo_description: e.target.value })}
          error={errors.seo_description}
        />
        <Counter value={seo.seo_description.length} max={SEO_DESCRIPTION_MAX} ideal={[110, 160]} />
      </div>

      <div className="flex flex-col gap-2">
        <Input
          label="Keywords"
          value={keyword}
          placeholder="Type a keyword and press Enter"
          hint="Used for on-site search and as a hint for search engines. Up to 15."
          onChange={(e) => setKeyword(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === ",") {
              e.preventDefault();
              addKeyword(keyword);
            }
          }}
          onBlur={() => keyword.trim() && addKeyword(keyword)}
        />
        {seo.seo_keywords.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {seo.seo_keywords.map((k) => (
              <span
                key={k}
                className="flex items-center gap-1 rounded-full bg-[var(--color-bg-secondary)] py-1 pl-3 pr-1.5 text-[length:var(--text-sm)] text-[var(--color-text-primary)]"
              >
                {k}
                <button
                  type="button"
                  aria-label={`Remove ${k}`}
                  onClick={() => onChange({ ...seo, seo_keywords: seo.seo_keywords.filter((x) => x !== k) })}
                  className="text-[var(--color-text-tertiary)] hover:text-[var(--color-error-500)]"
                >
                  <CloseCircle size={16} color="currentColor" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">
          Social share image
        </span>
        {photos.length === 0 ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
            Upload photos first — the cover photo is used by default.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {photos.map((url, i) => {
              const selected = (seo.og_image_url ?? photos[0]) === url;
              return (
                <button
                  key={url}
                  type="button"
                  onClick={() => onChange({ ...seo, og_image_url: i === 0 ? null : url })}
                  aria-pressed={selected}
                  aria-label={i === 0 ? "Use cover photo" : `Use photo ${i + 1}`}
                  className={cn(
                    "size-16 overflow-hidden rounded-[var(--radius-xl)] border-2 transition-colors",
                    selected ? "border-[#89122e]" : "border-transparent opacity-70 hover:opacity-100"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                  <img src={url} alt="" className="h-full w-full object-cover" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">
          Search preview
        </span>
        <div className="flex gap-4 rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] p-4">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] text-[#4d5156]">
              {SITE} › product › {slug || "product-slug"}
            </p>
            <p className="mt-1 line-clamp-1 text-[18px] leading-snug text-[#1a0dab]">
              {title.length > SEO_TITLE_MAX ? `${title.slice(0, SEO_TITLE_MAX - 1)}…` : title}
            </p>
            <p className="mt-1 line-clamp-2 text-[14px] leading-snug text-[#4d5156]">{description}</p>
          </div>
          {ogImage && (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview
            <img src={ogImage} alt="" className="size-[92px] shrink-0 rounded-lg object-cover" />
          )}
        </div>
      </div>
    </div>
  );
}

function Counter({ value, max, ideal }: { value: number; max: number; ideal: [number, number] }) {
  const over = value > max;
  const inRange = value >= ideal[0] && value <= ideal[1];
  return (
    <p
      className={cn(
        "self-end text-[length:var(--text-xs)]",
        over
          ? "text-[var(--color-error-500)]"
          : inRange
            ? "text-[var(--color-success-700)]"
            : "text-[var(--color-text-tertiary)]"
      )}
    >
      {value}/{max}
      {value > 0 && !over && !inRange && ` · aim for ${ideal[0]}–${ideal[1]}`}
    </p>
  );
}

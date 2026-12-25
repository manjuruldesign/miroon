"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowDown2, ArrowUp } from "@/lib/iconsax";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ContentHeader } from "@/components/admin/content/content-header";
import { Toggle } from "@/components/admin/settings/settings-form";
import {
  CCARD,
  ImageField,
  OrderedPicker,
  PublishActions,
  PublishStatus,
  useContentEditor,
  type MediaOption,
  type PickOption,
} from "@/components/admin/content/editor-kit";
import { HOME_SECTION_INFO, type HomepageContent } from "@/lib/content/types";
import { cn } from "@/lib/cn";

export function HomepageEditor({
  state,
  products,
  categories,
  media,
}: {
  state: { working: HomepageContent; live: HomepageContent; hasDraft: boolean; publishedAt: string | null; publishedBy: string | null };
  products: PickOption[];
  categories: PickOption[];
  media: MediaOption[];
}) {
  const ed = useContentEditor("homepage", state);
  const v = ed.value as HomepageContent;
  const set = (patch: Partial<HomepageContent>) => ed.setValue({ ...v, ...patch });
  const setHero = (patch: Partial<HomepageContent["hero"]>) => set({ hero: { ...v.hero, ...patch } });
  const e = ed.errors;
  const visible = v.sections.filter((s) => s.visible).length;

  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= v.sections.length) return;
    const s = [...v.sections];
    [s[i], s[j]] = [s[j], s[i]];
    set({ sections: s });
  };

  return (
    <>
      <ContentHeader
        title="Homepage"
        subtitle="Sections, order and what they show on miroon.example.com"
        active="homepage"
        actions={
          <>
            <Link href="/" target="_blank" className="inline-flex h-12 whitespace-nowrap items-center rounded-full border border-[var(--color-border-default)] px-[var(--spacing-xl)] text-[length:var(--text-md)] font-medium hover:bg-[var(--color-bg-secondary)]">
              View live homepage
            </Link>
            <PublishActions ed={ed} label="homepage" />
          </>
        }
      />
      <PublishStatus ed={ed} publishedAt={state.publishedAt} publishedBy={state.publishedBy} />

      <section className={cn(CCARD, "p-0")}>
        <div className="px-[var(--spacing-xl)] pt-[var(--spacing-xl)]">
          <h2 className="text-[length:var(--text-md)] font-medium">Homepage sections</h2>
          <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{v.sections.length} sections · {visible} visible · use the arrows to reorder</p>
          {e.sections && <p className="mt-2 text-[length:var(--text-sm)] text-[var(--color-error-500)]">{e.sections}</p>}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="w-20 px-[var(--spacing-xl)] py-2.5 font-medium">#</th>
                <th className="px-3 py-2.5 font-medium">Section</th>
                <th className="px-3 py-2.5 font-medium">Content source</th>
                <th className="px-[var(--spacing-xl)] py-2.5 text-right font-medium">Shown</th>
              </tr>
            </thead>
            <tbody className="text-[length:var(--text-sm)]">
              {v.sections.map((s, i) => {
                const info = HOME_SECTION_INFO[s.key];
                return (
                  <tr key={s.key} className={cn("border-t border-[var(--color-border-default)]", !s.visible && "text-[var(--color-text-tertiary)]")}>
                    <td className="px-[var(--spacing-xl)] py-3">
                      <span className="flex items-center gap-1">
                        <button type="button" aria-label={`Move ${info.label} up`} onClick={() => move(i, -1)} disabled={i === 0} className="disabled:opacity-30"><ArrowUp size={16} color="currentColor" /></button>
                        <button type="button" aria-label={`Move ${info.label} down`} onClick={() => move(i, 1)} disabled={i === v.sections.length - 1} className="disabled:opacity-30"><ArrowDown2 size={16} color="currentColor" /></button>
                        <span className="ml-1 text-[length:var(--text-xs)]">{i + 1}</span>
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium">{info.label}</p>
                      <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{info.detail}</p>
                    </td>
                    <td className="px-3 py-3 text-[var(--color-text-secondary)]">{info.source}</td>
                    <td className="px-[var(--spacing-xl)] py-3">
                      <span className="flex justify-end">
                        <Toggle checked={s.visible} onChange={(on) => set({ sections: v.sections.map((x) => (x.key === s.key ? { ...x, visible: on } : x)) })} label={`Show ${info.label}`} />
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-[var(--color-border-default)] px-[var(--spacing-xl)] py-3 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
          Banner sections also follow their own schedule in Banners. Product sections only show products that are live.
        </p>
      </section>

      <section className={CCARD}>
        <h2 className="text-[length:var(--text-md)] font-medium">Hero</h2>
        <Textarea label="Heading" rows={2} value={v.hero.heading} onChange={(ev) => setHero({ heading: ev.target.value })} error={e["hero.heading"]} hint="Press Enter for a line break" maxLength={90} />
        <Textarea label="Intro" rows={2} value={v.hero.subheading} onChange={(ev) => setHero({ subheading: ev.target.value })} error={e["hero.subheading"]} maxLength={220} />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          <Input label="Button text" value={v.hero.cta_label} onChange={(ev) => setHero({ cta_label: ev.target.value })} error={e["hero.cta_label"]} maxLength={40} />
          <Input label="Button link" value={v.hero.cta_href} onChange={(ev) => setHero({ cta_href: ev.target.value })} error={e["hero.cta_href"]} placeholder="/search" />
        </div>
        <ImageField label="Photo" value={v.hero.image_url} alt={v.hero.image_alt} onChange={(u) => setHero({ image_url: u })} onAlt={(a) => setHero({ image_alt: a })} media={media} error={e["hero.image_url"]} altError={e["hero.image_alt"]} />
        <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Use a transparent PNG cut-out, about 800 × 600, like the current photo.</p>
      </section>

      <section className={CCARD}>
        <OrderedPicker title="Featured categories" hint="Category tiles, in this order" selected={v.category_slugs} options={categories} onChange={(category_slugs) => set({ category_slugs })} max={8} error={e.category_slugs} />
      </section>
      <section className={CCARD}>
        <OrderedPicker title="This week's picks" hint="The carousel near the top of the page" selected={v.picks_slugs} options={products} onChange={(picks_slugs) => set({ picks_slugs })} max={12} error={e.picks_slugs} />
      </section>
      <section className={CCARD}>
        <OrderedPicker title="Curated for you" hint="Product grid further down" selected={v.curated_slugs} options={products} onChange={(curated_slugs) => set({ curated_slugs })} max={12} error={e.curated_slugs} />
      </section>
    </>
  );
}

"use client";

import { DateTimeField } from "@/components/ui/date-picker";
import * as React from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Toggle } from "@/components/admin/settings/settings-form";
import {
  CCARD,
  ImageField,
  PublishActions,
  PublishStatus,
  useContentEditor,
  type MediaOption,
} from "@/components/admin/content/editor-kit";
import { scheduleState, type AnnouncementContent, type BannerContent, type BannersContent } from "@/lib/content/types";
import { cn } from "@/lib/cn";

type State<T> = { working: T; live: T; hasDraft: boolean; publishedAt: string | null; publishedBy: string | null };

const STATE_STYLE = {
  Live: "bg-[var(--color-success-100)] text-[var(--color-success-900)]",
  Scheduled: "border border-[var(--color-border-default)] text-[var(--color-text-primary)]",
  Ended: "bg-[var(--color-neutral-100)] text-[var(--color-text-secondary)]",
  Off: "bg-[var(--color-neutral-100)] text-[var(--color-text-secondary)]",
};

function useNow() {
  const [now, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    const t = setTimeout(() => setNow(Date.now()), 0);
    return () => clearTimeout(t);
  }, []);
  return now;
}

function StateBadge({ item }: { item: { enabled: boolean; starts_at: string | null; ends_at: string | null } }) {
  const now = useNow();
  if (now === null) return null;
  const s = scheduleState(item, now);
  return <span className={cn("rounded-full px-2 py-0.5 text-[length:var(--text-xs)] font-medium", STATE_STYLE[s])}>{s === "Live" ? "Live (when published)" : s}</span>;
}

function Schedule({
  item,
  onChange,
  error,
}: {
  item: { starts_at: string | null; ends_at: string | null };
  onChange: (p: { starts_at?: string | null; ends_at?: string | null }) => void;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
        <DateTimeField label="Starts" value={item.starts_at} onChange={(v) => onChange({ starts_at: v })} hint="Empty = straight away" />
        <DateTimeField label="Ends" value={item.ends_at} onChange={(v) => onChange({ ends_at: v })} hint="Empty = no end date" defaultTime="23:59" />
      </div>
      {error && <p className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
    </div>
  );
}

export function AnnouncementEditor({ state }: { state: State<AnnouncementContent> }) {
  const ed = useContentEditor("announcement", state);
  const v = ed.value as AnnouncementContent;
  const set = (p: Partial<AnnouncementContent>) => ed.setValue({ ...v, ...p });
  return (
    <section className={CCARD}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-[length:var(--text-md)] font-medium">Announcement bar</h2>
            <StateBadge item={v} />
          </div>
          <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">The dark strip above the menu on every page. Visitors can close it; a new message shows again.</p>
        </div>
        <div className="flex gap-2"><PublishActions ed={ed} label="bar" /></div>
      </div>
      <PublishStatus ed={ed} publishedAt={state.publishedAt} publishedBy={state.publishedBy} />
      <div className="flex items-center gap-3">
        <Toggle checked={v.enabled} onChange={(on) => set({ enabled: on })} label="Show announcement bar" />
        <span className="text-[length:var(--text-sm)]">{v.enabled ? "On" : "Off"}</span>
      </div>
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-[120px_1fr]">
        <Input label="Badge" value={v.badge} onChange={(e) => set({ badge: e.target.value })} error={ed.errors.badge} maxLength={12} placeholder="NEW" />
        <Input label="Message" value={v.text} onChange={(e) => set({ text: e.target.value })} error={ed.errors.text} maxLength={110} hint={`${v.text.length}/110`} />
      </div>
      <Input label="Link (optional)" value={v.link} onChange={(e) => set({ link: e.target.value })} error={ed.errors.link} placeholder="/search" />
      <Schedule item={v} onChange={(p) => set(p)} error={ed.errors.schedule} />
      <div className="flex items-center justify-center gap-3 rounded-[var(--radius-xl)] bg-[#0c0a20] px-4 py-2.5" aria-label="Preview">
        {v.badge && <span className="rounded-full bg-gradient-to-r from-[#f9d65c] to-[#e8a93a] px-2 py-[2px] text-[10px] font-medium text-[#3a2a06]">{v.badge}</span>}
        <span className="text-sm text-white">{v.text || "Your message"}</span>
      </div>
    </section>
  );
}

function BannerFields({
  b,
  onChange,
  errors,
  prefix,
  media,
  withCountdown,
  withImage,
}: {
  b: BannerContent;
  onChange: (p: Partial<BannerContent>) => void;
  errors: Record<string, string>;
  prefix: string;
  media: MediaOption[];
  withCountdown?: boolean;
  withImage?: boolean;
}) {
  return (
    <>
      <div className="flex items-center gap-3">
        <Toggle checked={b.enabled} onChange={(on) => onChange({ enabled: on })} label="Show banner" />
        <span className="text-[length:var(--text-sm)]">{b.enabled ? "On" : "Off"}</span>
        <StateBadge item={b} />
      </div>
      <Input label="Small label" value={b.eyebrow} onChange={(e) => onChange({ eyebrow: e.target.value })} maxLength={50} />
      <Input label="Heading" value={b.heading} onChange={(e) => onChange({ heading: e.target.value })} error={errors[`${prefix}.heading`]} maxLength={120} />
      <Textarea label="Text" rows={3} value={b.body} onChange={(e) => onChange({ body: e.target.value })} error={errors[`${prefix}.body`]} maxLength={300} />
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
        <Input label="Button text" value={b.cta_label} onChange={(e) => onChange({ cta_label: e.target.value })} maxLength={40} />
        <Input label="Button link" value={b.cta_href} onChange={(e) => onChange({ cta_href: e.target.value })} error={errors[`${prefix}.cta_href`]} placeholder="/search" />
      </div>
      {withImage && (
        <ImageField label="Background photo" value={b.image_url} alt={b.image_alt} onChange={(u) => onChange({ image_url: u })} onAlt={(a) => onChange({ image_alt: a })} media={media} error={errors[`${prefix}.image_url`]} altError={errors[`${prefix}.image_alt`]} />
      )}
      <Schedule item={b} onChange={(p) => onChange(p)} error={errors[`${prefix}.schedule`]} />
      {withCountdown && (
        <DateTimeField
          label="Count down to"
          value={b.countdown_to ?? null}
          onChange={(v) => onChange({ countdown_to: v })}
          hint="e.g. the first night of Ramadan. Empty = no countdown. It disappears once the time passes."
          error={errors[`${prefix}.countdown_to`]}
          defaultTime="18:00"
        />
      )}
    </>
  );
}

export function CampaignBannersEditor({ state, media }: { state: State<BannersContent>; media: MediaOption[] }) {
  const ed = useContentEditor("banners", state);
  const v = ed.value as BannersContent;
  return (
    <section className={CCARD}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[length:var(--text-md)] font-medium">Homepage banners</h2>
          <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Their place on the page is set in Homepage. A banner shows only while it&apos;s on and inside its dates.</p>
        </div>
        <div className="flex gap-2"><PublishActions ed={ed} label="banners" /></div>
      </div>
      <PublishStatus ed={ed} publishedAt={state.publishedAt} publishedBy={state.publishedBy} />
      <div className="grid grid-cols-1 gap-[var(--spacing-xl)] xl:grid-cols-2">
        <div className="flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] p-[var(--spacing-lg)]">
          <h3 className="text-[length:var(--text-sm)] font-medium">Seasonal banner · dark, with countdown</h3>
          <BannerFields b={v.seasonal} onChange={(p) => ed.setValue({ ...v, seasonal: { ...v.seasonal, ...p } })} errors={ed.errors} prefix="seasonal" media={media} withCountdown />
        </div>
        <div className="flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] p-[var(--spacing-lg)]">
          <h3 className="text-[length:var(--text-sm)] font-medium">Gift box banner · full-width photo</h3>
          <BannerFields b={v.giftbox} onChange={(p) => ed.setValue({ ...v, giftbox: { ...v.giftbox, ...p } })} errors={ed.errors} prefix="giftbox" media={media} withImage />
        </div>
      </div>
    </section>
  );
}

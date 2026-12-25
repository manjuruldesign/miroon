"use client";

import * as React from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Edit2 } from "@/lib/iconsax";
import { ContentHeader } from "@/components/admin/content/content-header";
import { CCARD, MediaPicker, PublishActions, PublishStatus, useContentEditor, type MediaOption } from "@/components/admin/content/editor-kit";
import { OG_IMAGE, SITE_PAGES, isOgFormat, type SharingContent, type SharingImage } from "@/lib/content/types";
import { cn } from "@/lib/cn";

type State = { working: SharingContent; live: SharingContent; hasDraft: boolean; publishedAt: string | null; publishedBy: string | null };
export type SharingMedia = MediaOption & { size: number };

const KB = 1024;
const SIZE_HINT = 600 * KB;

/** Reads an image's real pixel size in the browser, so we can warn before it's published. */
function useImageSize(url: string) {
  const [res, setRes] = React.useState<{ url: string; w: number; h: number; failed: boolean } | null>(null);
  React.useEffect(() => {
    if (!url) return;
    let alive = true;
    const img = new window.Image();
    img.onload = () => alive && setRes({ url, w: img.naturalWidth, h: img.naturalHeight, failed: false });
    img.onerror = () => alive && setRes({ url, w: 0, h: 0, failed: true });
    img.src = url;
    return () => {
      alive = false;
    };
  }, [url]);
  return res && res.url === url ? res : null;
}

function checks(url: string, dim: ReturnType<typeof useImageSize>, bytes: number | undefined) {
  const out: { ok: boolean; text: string }[] = [];
  if (!url) return out;
  out.push(isOgFormat(url) ? { ok: true, text: "JPG or PNG" } : { ok: false, text: "Use JPG or PNG. WebP and AVIF don't preview everywhere." });
  if (dim?.failed) out.push({ ok: false, text: "The image couldn't be loaded." });
  else if (dim) {
    const ratio = dim.w / dim.h;
    if (dim.w < OG_IMAGE.minWidth || dim.h < OG_IMAGE.minHeight)
      out.push({ ok: false, text: `${dim.w} × ${dim.h} px is too small. Apps show a small thumbnail instead of a large card.` });
    else if (Math.abs(ratio - 1.91) > 0.12) out.push({ ok: false, text: `${dim.w} × ${dim.h} px isn't 1.91:1, so apps will crop it.` });
    else out.push({ ok: true, text: `${dim.w} × ${dim.h} px` });
  }
  if (bytes !== undefined) {
    out.push(
      bytes > SIZE_HINT
        ? { ok: false, text: `${Math.round(bytes / KB)} KB. Aim for under 600 KB so WhatsApp shows it reliably.` }
        : { ok: true, text: `${Math.round(bytes / KB)} KB` }
    );
  }
  return out;
}

function OgImageField({
  label,
  hint,
  value,
  onChange,
  media,
  sizes,
  error,
  altError,
}: {
  label: string;
  hint: string;
  value: SharingImage;
  onChange: (v: SharingImage) => void;
  media: MediaOption[];
  sizes: Map<string, number>;
  error?: string;
  altError?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const dim = useImageSize(value.image_url);
  const list = checks(value.image_url, dim, sizes.get(value.image_url));
  return (
    <div className="flex flex-col gap-[var(--spacing-md)]">
      <div>
        <p className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{label}</p>
        <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{hint}</p>
      </div>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={value.image_url ? `Replace ${label.toLowerCase()}` : `Choose ${label.toLowerCase()}`}
        className="relative flex aspect-[1200/630] w-full items-center justify-center overflow-hidden rounded-[var(--radius-2xl)] border border-dashed border-[var(--color-border-default)] bg-[var(--color-bg-secondary)] text-[length:var(--text-sm)] text-[var(--color-text-tertiary)] hover:border-[var(--color-brand-500)]"
      >
        {value.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin preview of an arbitrary media URL
          <img src={value.image_url} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex flex-col items-center gap-1">
            <span className="font-medium text-[var(--color-text-secondary)]">Choose an image</span>
            <span className="text-[length:var(--text-xs)]">
              {OG_IMAGE.width} × {OG_IMAGE.height} px · JPG or PNG
            </span>
          </span>
        )}
      </button>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" size="small" onClick={() => setOpen(true)}>
          <Edit2 size={16} color="currentColor" /> {value.image_url ? "Replace" : "Choose image"}
        </Button>
        {value.image_url ? (
          <Button type="button" variant="tertiary" size="small" onClick={() => onChange({ image_url: "", image_alt: "" })}>
            Remove
          </Button>
        ) : null}
      </div>
      {error ? <p className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p> : null}
      {list.length ? (
        <ul className="flex flex-wrap gap-2" aria-label="Image checks">
          {list.map((c) => (
            <li
              key={c.text}
              className={cn(
                "rounded-full px-2 py-0.5 text-[length:var(--text-xs)] font-medium",
                c.ok ? "bg-[var(--color-success-100)] text-[var(--color-success-900)]" : "bg-[var(--color-warning-100)] text-[var(--color-warning-800)]"
              )}
            >
              {c.text}
            </li>
          ))}
        </ul>
      ) : null}
      {value.image_url ? (
        <Input
          label="Alt text"
          value={value.image_alt}
          onChange={(e) => onChange({ ...value, image_alt: e.target.value })}
          placeholder="e.g. MIROON attar, tasbih and Quran on a maroon cloth"
          error={altError}
          maxLength={160}
          hint="Read aloud by screen readers in some apps."
        />
      ) : null}
      {open ? (
        <MediaPicker
          media={media}
          onPick={(u) => {
            onChange({ ...value, image_url: u });
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  );
}

function LinkPreview({ image, title, description, path }: { image: string; title: string; description: string; path: string }) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)]" aria-label="Link preview">
      <div className="flex aspect-[1200/630] w-full items-center justify-center bg-[var(--color-bg-tertiary)] text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
        {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
        {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : "No image. Apps show a plain text link."}
      </div>
      <div className="flex flex-col gap-0.5 bg-[var(--color-bg-secondary)] px-4 py-3">
        <span className="text-[length:var(--text-xs)] uppercase tracking-wide text-[var(--color-text-tertiary)]">miroon.example.com{path === "/" ? "" : path}</span>
        <span className="line-clamp-2 text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{title}</span>
        {description ? <span className="line-clamp-1 text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{description}</span> : null}
      </div>
    </div>
  );
}

export function SharingEditor({
  state,
  media,
  pageText,
}: {
  state: State;
  media: SharingMedia[];
  /** Live search title/description per page, so the preview matches what's shared. */
  pageText: Record<string, { title: string; description: string }>;
}) {
  const ed = useContentEditor("sharing", state);
  const v = ed.value as SharingContent;
  const sizes = React.useMemo(() => new Map(media.map((m) => [m.url, m.size])), [media]);
  const options = React.useMemo(() => media.map((m) => ({ url: m.url, name: m.name })), [media]);
  const [open, setOpen] = React.useState<string | null>(null);
  const [previewPath, setPreviewPath] = React.useState("/");

  const setPage = (path: string, img: SharingImage) => {
    const pages = { ...(v.pages ?? {}) };
    if (!img.image_url) delete pages[path];
    else pages[path] = img;
    ed.setValue({ ...v, pages });
  };
  const imageFor = (path: string) => v.pages?.[path]?.image_url || v.image_url;
  const text = pageText[previewPath] ?? { title: "MIROON", description: "" };

  return (
    <>
      <ContentHeader
        title="Social sharing"
        subtitle="The image people see when a miroon.example.com link is shared on Facebook, WhatsApp, Messenger, X or LinkedIn"
        active="sharing"
        actions={<PublishActions ed={ed} label="sharing" />}
      />
      <PublishStatus ed={ed} publishedAt={state.publishedAt} publishedBy={state.publishedBy} />

      <div className="grid grid-cols-1 gap-[var(--spacing-md)] lg:grid-cols-[1fr_400px]">
        <section className={CCARD}>
          <h2 className="text-[length:var(--text-md)] font-medium">Default sharing image</h2>
          <OgImageField
            label="Site-wide image"
            hint={`Used on every page without its own image. ${OG_IMAGE.width} × ${OG_IMAGE.height} px, JPG or PNG. Keep text and logo near the centre, since some apps crop the edges.`}
            value={{ image_url: v.image_url, image_alt: v.image_alt }}
            onChange={(img) => ed.setValue({ ...v, ...img })}
            media={options}
            sizes={sizes}
            error={ed.errors.image_url}
            altError={ed.errors.image_alt}
          />
        </section>

        <section className={CCARD}>
          <h2 className="text-[length:var(--text-md)] font-medium">Preview</h2>
          <Select
            aria-label="Preview page"
            value={previewPath}
            onChange={(e) => setPreviewPath(e.target.value)}
            options={SITE_PAGES.map((p) => ({ value: p.path, label: p.name }))}
          />
          <LinkPreview image={imageFor(previewPath)} title={text.title} description={text.description} path={previewPath} />
          <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
            Roughly how a shared link looks. Each app styles it slightly differently. Title and description come from{" "}
            <Link href="/admin/content/pages" className="text-[var(--color-brand-text)] hover:underline">
              Pages &amp; SEO
            </Link>
            .
          </p>
        </section>
      </div>

      <section className={cn(CCARD, "p-0")}>
        <div className="px-[var(--spacing-xl)] pt-[var(--spacing-xl)]">
          <h2 className="text-[length:var(--text-md)] font-medium">Page images</h2>
          <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
            Optional. Give a page its own image, for example a seasonal picture for Shop all.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left">
            <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="px-[var(--spacing-xl)] py-2.5 font-medium">Page</th>
                <th className="px-3 py-2.5 font-medium">Image</th>
                <th className="px-[var(--spacing-xl)] py-2.5" />
              </tr>
            </thead>
            <tbody className="text-[length:var(--text-sm)]">
              {SITE_PAGES.map((p) => {
                const own = v.pages?.[p.path];
                const shown = own?.image_url || v.image_url;
                const isOpen = open === p.path;
                const err = Object.keys(ed.errors).some((k) => k.startsWith(`pages.${p.path}`));
                return (
                  <React.Fragment key={p.path}>
                    <tr className="border-t border-[var(--color-border-default)]">
                      <td className="px-[var(--spacing-xl)] py-3">
                        <p className="font-medium">{p.name}</p>
                        <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">miroon.example.com{p.path === "/" ? "" : p.path}</span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border-default)] bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                            {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                            {shown ? <img src={shown} alt="" className="h-full w-full object-cover" /> : "None"}
                          </span>
                          <span className={cn(own?.image_url ? "text-[var(--color-brand-text)]" : "text-[var(--color-text-secondary)]", err && "text-[var(--color-error-500)]")}>
                            {err ? "Needs a fix" : own?.image_url ? "Own image" : v.image_url ? "Uses default" : "No image"}
                          </span>
                        </div>
                      </td>
                      <td className="px-[var(--spacing-xl)] py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setOpen(isOpen ? null : p.path)}
                          className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline"
                        >
                          {isOpen ? "Close" : "Edit"}
                        </button>
                      </td>
                    </tr>
                    {isOpen ? (
                      <tr className="bg-[var(--color-bg-secondary)]">
                        <td colSpan={3} className="px-[var(--spacing-xl)] py-[var(--spacing-lg)]">
                          <div className="max-w-[560px]">
                            <OgImageField
                              label={`${p.name} image`}
                              hint="Remove it to fall back to the default image."
                              value={own ?? { image_url: "", image_alt: "" }}
                              onChange={(img) => setPage(p.path, img)}
                              media={options}
                              sizes={sizes}
                              error={ed.errors[`pages.${p.path}.image_url`]}
                              altError={ed.errors[`pages.${p.path}.image_alt`]}
                            />
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="border-t border-[var(--color-border-default)] px-[var(--spacing-xl)] py-3 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
          Product pages share their own product photo (or the image set in Products → SEO). Facebook and WhatsApp keep old previews for a while. Use
          Facebook&rsquo;s Sharing Debugger to refresh a link after publishing.
        </p>
      </section>
    </>
  );
}

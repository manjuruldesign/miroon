"use client";

import * as React from "react";
import { XClose } from "@/components/ui/x-close";
import { useRouter } from "next/navigation";
import { ArrowDown2, ArrowUp, DocumentUpload, Edit2, SearchNormal1, Trash} from "@/lib/iconsax";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { discardDraft, saveContent } from "@/lib/content/actions";
import type { ContentKey, ContentMap } from "@/lib/content/types";
import { cn } from "@/lib/cn";

export const CCARD = "flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]";

/* ------------------------------------------------------------ draft / publish */

export function useContentEditor<K extends ContentKey>(
  key: K,
  state: { working: ContentMap[K]; live: ContentMap[K]; hasDraft: boolean }
) {
  const router = useRouter();
  const [value, setValue] = React.useState(state.working);
  const [base, setBase] = React.useState(state.working);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [confirmPublish, setConfirmPublish] = React.useState(false);
  const [pending, start] = React.useTransition();
  const unsaved = JSON.stringify(value) !== JSON.stringify(base);
  const differsFromLive = JSON.stringify(value) !== JSON.stringify(state.live);

  React.useEffect(() => {
    if (!unsaved) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  const run = (publish: boolean) =>
    start(async () => {
      setMsg(null);
      const res = await saveContent(key, value, publish);
      setConfirmPublish(false);
      if (!res.success) {
        setErrors(res.fieldErrors ?? {});
        setMsg({ ok: false, text: res.error });
        return;
      }
      setErrors({});
      setBase(value);
      setMsg({ ok: true, text: publish ? "Published. It's live on miroon.example.com now." : "Draft saved. The live site hasn't changed." });
      router.refresh();
    });

  const discard = () =>
    start(async () => {
      const res = await discardDraft(key);
      if (!res.success) return setMsg({ ok: false, text: res.error });
      setValue(state.live);
      setBase(state.live);
      setErrors({});
      setMsg({ ok: true, text: "Draft discarded. Showing what's live." });
      router.refresh();
    });

  return {
    value,
    setValue,
    errors,
    msg,
    pending,
    unsaved,
    differsFromLive,
    hasDraft: state.hasDraft,
    saveDraft: () => run(false),
    askPublish: () => setConfirmPublish(true),
    publish: () => run(true),
    confirmPublish,
    closePublish: () => setConfirmPublish(false),
    discard,
  };
}

/** The parts of an editor the shared publish UI needs (works for any content key). */
type Editor = {
  msg: { ok: boolean; text: string } | null;
  pending: boolean;
  unsaved: boolean;
  differsFromLive: boolean;
  hasDraft: boolean;
  saveDraft: () => void;
  askPublish: () => void;
  publish: () => void;
  confirmPublish: boolean;
  closePublish: () => void;
  discard: () => void;
};

export function PublishActions({ ed, label }: { ed: Editor; label: string }) {
  return (
    <>
      <Button type="button" variant="secondary" disabled={!ed.unsaved || ed.pending} onClick={ed.saveDraft}>
        Save draft
      </Button>
      <Button type="button" disabled={!ed.differsFromLive || ed.pending} onClick={ed.askPublish}>
        Publish {label}
      </Button>
    </>
  );
}

export function PublishStatus({ ed, publishedAt, publishedBy }: { ed: Editor; publishedAt: string | null; publishedBy: string | null }) {
  const when = publishedAt ? new Date(publishedAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : null;
  const pendingChanges = ed.differsFromLive;
  return (
    <>
      <div className={cn("flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-3xl)] border p-[var(--spacing-lg)]", pendingChanges ? "border-[var(--color-warning-200)] bg-[var(--color-warning-50)]" : "border-[var(--color-border-default)] bg-[var(--color-bg-primary)]")}>
        <div>
          <p className="text-[length:var(--text-sm)] font-medium">
            {pendingChanges ? (ed.unsaved ? "Unsaved changes" : "Draft not published yet") : "Live and up to date"}
          </p>
          <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
            {when ? `Last published ${when}${publishedBy ? ` by ${publishedBy}` : ""}.` : "Showing the original website content — nothing published from here yet."}{" "}
            Drafts are only visible here until you publish.
          </p>
        </div>
        {ed.hasDraft && !ed.unsaved && (
          <button type="button" disabled={ed.pending} onClick={ed.discard} className="text-[length:var(--text-sm)] font-medium text-[var(--color-error-500)] hover:underline">
            Discard draft
          </button>
        )}
      </div>
      {ed.msg && (
        <p role={ed.msg.ok ? "status" : "alert"} className={cn("rounded-[var(--radius-2xl)] px-4 py-3 text-[length:var(--text-sm)]", ed.msg.ok ? "bg-[var(--color-success-50)] text-[var(--color-success-800)]" : "bg-[var(--color-error-50)] text-[var(--color-error-600)]")}>
          {ed.msg.text}
        </p>
      )}
      {ed.confirmPublish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={ed.closePublish}>
          <div role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="flex w-full max-w-[440px] flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]">
            <h2 className="text-[length:var(--text-lg)] font-medium">Publish to miroon.example.com?</h2>
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Visitors see the change within a few seconds. Scheduled banners still wait for their start date.</p>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={ed.closePublish}>Cancel</Button>
              <Button type="button" disabled={ed.pending} onClick={ed.publish}>{ed.pending ? "Publishing…" : "Publish"}</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/* ------------------------------------------------------------ media picker */

export interface MediaOption {
  url: string;
  name: string;
}

export function ImageField({
  label,
  value,
  alt,
  onChange,
  onAlt,
  media,
  error,
  altError,
}: {
  label: string;
  value: string;
  alt: string;
  onChange: (url: string) => void;
  onAlt: (alt: string) => void;
  media: MediaOption[];
  error?: string;
  altError?: string;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[length:var(--text-sm)] font-medium">{label}</span>
      <div className="flex flex-wrap items-center gap-3">
        <span className="relative flex size-24 items-center justify-center overflow-hidden rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
          {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
          {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : "No image"}
        </span>
        <div className="flex gap-2">
          <Button type="button" variant="secondary" size="small" onClick={() => setOpen(true)}>
            <Edit2 size={16} color="currentColor" /> {value ? "Replace" : "Choose image"}
          </Button>
          {value && (
            <Button type="button" variant="tertiary" size="small" onClick={() => onChange("")}>Remove</Button>
          )}
        </div>
      </div>
      {error && <p className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
      {value && <Input aria-label={`${label} alt text`} value={alt} onChange={(e) => onAlt(e.target.value)} placeholder="Describe the image (alt text)" error={altError} maxLength={160} />}
      {open && <MediaPicker media={media} onPick={(u) => { onChange(u); setOpen(false); }} onClose={() => setOpen(false)} />}
    </div>
  );
}

export function MediaPicker({ media, onPick, onClose }: { media: MediaOption[]; onPick: (url: string) => void; onClose: () => void }) {
  const [list, setList] = React.useState(media);
  const [q, setQ] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const shown = list.filter((m) => m.name.toLowerCase().includes(q.toLowerCase()));

  async function upload(file: File) {
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) return setError("Use a JPG, PNG, WebP or AVIF image.");
    if (file.size > 8 * 1024 * 1024) return setError("That file is over 8 MB — compress it first.");
    setUploading(true);
    const supabase = createClient();
    const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/-+/g, "-");
    const path = `${new Date().getFullYear()}/${Date.now().toString(36)}-${safe}`;
    const { error: e } = await supabase.storage.from("site-media").upload(path, file, { cacheControl: "31536000", contentType: file.type });
    setUploading(false);
    if (e) return setError(e.message);
    const url = supabase.storage.from("site-media").getPublicUrl(path).data.publicUrl;
    setList((l) => [{ url, name: safe }, ...l]);
    onPick(url);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Choose an image" onClick={(e) => e.stopPropagation()} className="flex max-h-[86vh] w-full max-w-[760px] flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]">
        <div className="flex items-center justify-between">
          <h2 className="text-[length:var(--text-lg)] font-medium">Choose an image</h2>
          <XClose onClick={onClose} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-12 flex-1 items-center gap-2 rounded-full border border-[var(--color-border-default)] px-5">
            <SearchNormal1 size={16} color="currentColor" className="text-[var(--color-text-tertiary)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by file name" className="w-full bg-transparent text-[length:var(--text-sm)] outline-none" />
          </label>
          <Button type="button" size="small" disabled={uploading} onClick={() => fileRef.current?.click()}>
            <DocumentUpload size={16} color="currentColor" /> {uploading ? "Uploading…" : "Upload"}
          </Button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </div>
        {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
        <div className="grid grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5">
          {shown.map((m) => (
            <button key={m.url} type="button" onClick={() => onPick(m.url)} title={m.name} className="group relative aspect-square overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] hover:border-[var(--color-brand-500)]">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
              <img src={m.url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
          {shown.length === 0 && <p className="col-span-full py-8 text-center text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No images yet — upload one.</p>}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ ordered pickers */

export interface PickOption {
  value: string;
  label: string;
  meta?: string;
  image?: string | null;
  inactive?: boolean;
}

/** Ordered multi-select (products or categories) with search, reorder and remove. */
export function OrderedPicker({
  title,
  hint,
  selected,
  options,
  onChange,
  max,
  error,
}: {
  title: string;
  hint?: string;
  selected: string[];
  options: PickOption[];
  onChange: (next: string[]) => void;
  max: number;
  error?: string;
}) {
  const [q, setQ] = React.useState("");
  const by = new Map(options.map((o) => [o.value, o]));
  const results = q.trim()
    ? options.filter((o) => !selected.includes(o.value) && `${o.label} ${o.meta ?? ""}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6)
    : [];
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= selected.length) return;
    const n = [...selected];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-[length:var(--text-sm)] font-medium">{title} <span className="font-normal text-[var(--color-text-tertiary)]">· {selected.length}/{max}</span></p>
        {hint && <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{hint}</p>}
      </div>
      {error && <p className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
      <ol className="flex flex-col gap-1.5">
        {selected.map((v, i) => {
          const o = by.get(v);
          return (
            <li key={v} className="flex items-center gap-3 rounded-[var(--radius-xl)] border border-[var(--color-border-default)] px-3 py-2">
              <span className="w-5 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{i + 1}</span>
              {o?.image !== undefined && (
                <span className="size-9 shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-[var(--color-bg-secondary)]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                  {o?.image && <img src={o.image} alt="" className="h-full w-full object-cover" />}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[length:var(--text-sm)] font-medium">{o?.label ?? v}</span>
                <span className={cn("block text-[length:var(--text-xs)]", !o || o.inactive ? "text-[var(--color-warning-700)]" : "text-[var(--color-text-tertiary)]")}>
                  {!o ? "Not found — won't show" : o.inactive ? "Not live — won't show" : o.meta}
                </span>
              </span>
              <button type="button" aria-label="Move up" onClick={() => move(i, -1)} disabled={i === 0} className="disabled:opacity-30"><ArrowUp size={16} color="currentColor" /></button>
              <button type="button" aria-label="Move down" onClick={() => move(i, 1)} disabled={i === selected.length - 1} className="disabled:opacity-30"><ArrowDown2 size={16} color="currentColor" /></button>
              <button type="button" aria-label="Remove" onClick={() => onChange(selected.filter((x) => x !== v))} className="text-[var(--color-error-500)]"><Trash size={16} color="currentColor" /></button>
            </li>
          );
        })}
      </ol>
      {selected.length < max && (
        <div className="relative">
          <label className="flex h-12 items-center gap-2 rounded-full border border-[var(--color-border-default)] px-5">
            <SearchNormal1 size={16} color="currentColor" className="text-[var(--color-text-tertiary)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search to add…" className="w-full bg-transparent text-[length:var(--text-sm)] outline-none" />
          </label>
          {results.length > 0 && (
            <ul className="absolute inset-x-0 top-[calc(100%+4px)] z-20 rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] p-1 shadow-lg">
              {results.map((o) => (
                <li key={o.value}>
                  <button type="button" onClick={() => { onChange([...selected, o.value]); setQ(""); }} className="flex w-full items-center justify-between gap-2 rounded-[var(--radius-xl)] px-3 py-2 text-left hover:bg-[var(--color-bg-secondary)]">
                    <span className="text-[length:var(--text-sm)]">{o.label}</span>
                    <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{o.inactive ? "Not live" : o.meta}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/** <input type="datetime-local"> ↔ ISO, in the browser's time zone (Asia/Dhaka for staff). */
export const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

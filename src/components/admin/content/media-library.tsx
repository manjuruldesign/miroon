"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Copy, DocumentUpload, SearchNormal1, Trash } from "@/lib/iconsax";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { deleteMedia } from "@/lib/content/actions";
import { CCARD } from "@/components/admin/content/editor-kit";
import { cn } from "@/lib/cn";

export interface MediaItem {
  bucket: string;
  path: string;
  name: string;
  url: string;
  size: number;
  created_at: string;
  usedIn: string[];
}

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export function MediaLibrary({ files }: { files: MediaItem[] }) {
  const router = useRouter();
  const [q, setQ] = React.useState("");
  const [folder, setFolder] = React.useState<"all" | "site-media" | "product-images">("all");
  const [selected, setSelected] = React.useState<MediaItem | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);

  const shown = files.filter((f) => (folder === "all" || f.bucket === folder) && f.name.toLowerCase().includes(q.toLowerCase()));

  async function upload(list: FileList) {
    setMsg(null);
    setBusy(true);
    const supabase = createClient();
    let done = 0;
    for (const file of Array.from(list).slice(0, 10)) {
      if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) {
        setMsg({ ok: false, text: `${file.name}: use JPG, PNG, WebP or AVIF.` });
        continue;
      }
      if (file.size > 8 * 1024 * 1024) {
        setMsg({ ok: false, text: `${file.name} is over 8 MB.` });
        continue;
      }
      const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/-+/g, "-");
      const { error } = await supabase.storage.from("site-media").upload(`${new Date().getFullYear()}/${Date.now().toString(36)}-${safe}`, file, { cacheControl: "31536000", contentType: file.type });
      if (error) setMsg({ ok: false, text: `${file.name}: ${error.message}` });
      else done++;
    }
    setBusy(false);
    if (done) {
      setMsg({ ok: true, text: `${done} image${done === 1 ? "" : "s"} uploaded.` });
      router.refresh();
    }
    if (fileRef.current) fileRef.current.value = "";
  }

  async function remove(f: MediaItem) {
    setBusy(true);
    const res = await deleteMedia(f.bucket, f.path, f.url);
    setBusy(false);
    if (!res.success) return setMsg({ ok: false, text: res.error });
    setSelected(null);
    setMsg({ ok: true, text: "Image deleted." });
    router.refresh();
  }

  return (
    <>
      {msg && <p role={msg.ok ? "status" : "alert"} className={cn("rounded-[var(--radius-2xl)] px-4 py-3 text-[length:var(--text-sm)]", msg.ok ? "bg-[var(--color-success-50)] text-[var(--color-success-800)]" : "bg-[var(--color-error-50)] text-[var(--color-error-600)]")}>{msg.text}</p>}
      <section className={CCARD}>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-12 min-w-[220px] flex-1 items-center gap-2 rounded-full border border-[var(--color-border-default)] px-4">
            <SearchNormal1 size={16} color="currentColor" className="text-[var(--color-text-tertiary)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by file name" className="w-full bg-transparent text-[length:var(--text-sm)] outline-none" aria-label="Search media" />
          </label>
          <select value={folder} onChange={(e) => setFolder(e.target.value as typeof folder)} aria-label="Folder" className="h-12 rounded-full border border-[var(--color-border-default)] bg-transparent px-5 text-[length:var(--text-sm)]">
            <option value="all">All images</option>
            <option value="site-media">Banners & pages</option>
            <option value="product-images">Product photos</option>
          </select>
          <Button type="button" size="small" disabled={busy} onClick={() => fileRef.current?.click()}>
            <DocumentUpload size={16} color="currentColor" /> {busy ? "Working…" : "Upload images"}
          </Button>
          <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={(e) => e.target.files && upload(e.target.files)} />
        </div>
        {shown.length === 0 ? (
          <p className="py-12 text-center text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">{files.length ? "No images match." : "No images yet. Upload banner and page images here; product photos are added from each product."}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {shown.map((f) => (
              <li key={`${f.bucket}/${f.path}`}>
                <button type="button" onClick={() => { setSelected(f); setCopied(false); }} className={cn("group flex w-full flex-col gap-1.5 rounded-[var(--radius-2xl)] border p-1.5 text-left hover:border-[var(--color-brand-500)]", selected?.url === f.url ? "border-[var(--color-brand-500)]" : "border-[var(--color-border-default)]")}>
                  <span className="aspect-square w-full overflow-hidden rounded-[var(--radius-xl)] bg-[var(--color-bg-secondary)]">
                    {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                    <img src={f.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                  </span>
                  <span className="truncate px-1 text-[length:var(--text-xs)] font-medium">{f.name}</span>
                  <span className="px-1 pb-1 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{f.usedIn.length ? `Used in ${f.usedIn.length}` : "Not used"} · {kb(f.size)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelected(null)}>
          <div role="dialog" aria-modal="true" aria-label="Image details" onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-[420px] flex-col gap-[var(--spacing-lg)] overflow-y-auto bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]">
            <h2 className="text-[length:var(--text-lg)] font-medium">Image details</h2>
            {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
            <img src={selected.url} alt="" className="w-full rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] object-contain" />
            <dl className="flex flex-col gap-2 text-[length:var(--text-sm)]">
              <div className="flex justify-between gap-3"><dt className="text-[var(--color-text-secondary)]">File</dt><dd className="truncate text-right">{selected.name}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[var(--color-text-secondary)]">Size</dt><dd>{kb(selected.size)}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[var(--color-text-secondary)]">Folder</dt><dd>{selected.bucket === "site-media" ? "Banners & pages" : "Product photos"}</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-[var(--color-text-secondary)]">Uploaded</dt><dd>{selected.created_at ? new Date(selected.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—"}</dd></div>
            </dl>
            <div>
              <p className="text-[length:var(--text-sm)] font-medium">Used in</p>
              {selected.usedIn.length ? (
                <ul className="mt-1 list-disc pl-5 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{selected.usedIn.map((u, i) => <li key={i}>{u}</li>)}</ul>
              ) : (
                <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">Not used anywhere.</p>
              )}
            </div>
            <div className="mt-auto flex flex-wrap gap-2">
              <Button type="button" variant="secondary" size="small" onClick={() => { navigator.clipboard.writeText(selected.url); setCopied(true); }}>
                <Copy size={16} color="currentColor" /> {copied ? "Copied" : "Copy link"}
              </Button>
              <Button type="button" variant="destructive" size="small" disabled={busy || selected.usedIn.length > 0} onClick={() => remove(selected)} title={selected.usedIn.length ? "Replace it where it's used first" : undefined}>
                <Trash size={16} color="currentColor" /> Delete
              </Button>
            </div>
            {selected.usedIn.length > 0 && <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">In use, so it can&apos;t be deleted. Replace it where it&apos;s used first.</p>}
          </div>
        </div>
      )}
    </>
  );
}

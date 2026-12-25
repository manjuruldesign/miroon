"use client";

import * as React from "react";
import { ArrowLeft2, ArrowRight2, DocumentUpload, Image as ImageIcon, Trash } from "@/lib/iconsax";
import { createClient } from "@/lib/supabase/client";
import { REQUIRED_PRODUCT_PHOTOS, type ProductImageInput } from "@/lib/catalog/types";
import { cn } from "@/lib/cn";

export type DraftImage = ProductImageInput & { key: string };

const MAX_PHOTOS = 8;
const MAX_BYTES = 8 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const BUCKET = "product-images";

const SLOT_LABELS = ["Cover photo", "Second photo", "Third photo", "Fourth photo"];

/**
 * Product photos: 4 required slots (needed to publish) plus up to 4 optional
 * extras. Files go straight to the public `product-images` bucket from the
 * browser (staff-only storage policy); the form saves the resulting URLs.
 * The first photo is the cover on cards and the product page.
 */
export function ProductPhotosField({
  images,
  onChange,
  error,
  publishing,
  required: needed = REQUIRED_PRODUCT_PHOTOS,
}: {
  images: DraftImage[];
  onChange: (next: DraftImage[]) => void;
  error?: string;
  /** True when status is "active" — makes the missing-photo message firmer. */
  publishing: boolean;
  /** Photos needed to publish. Gift designs need one. */
  required?: number;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = React.useState(0);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const imagesRef = React.useRef(images);
  React.useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  const missing = Math.max(0, needed - images.length);
  const slots = Math.max(needed, images.length + (images.length < MAX_PHOTOS ? 1 : 0));

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setUploadError(null);
    const room = MAX_PHOTOS - imagesRef.current.length;
    const picked = Array.from(files).slice(0, room);
    if (files.length > room) setUploadError(`Only ${MAX_PHOTOS} photos per product — extra files were skipped.`);

    const supabase = createClient();
    for (const file of picked) {
      if (!ACCEPTED.includes(file.type)) {
        setUploadError(`${file.name}: use a JPG, PNG, WebP or AVIF image.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        setUploadError(`${file.name} is over 8 MB — compress it and try again.`);
        continue;
      }
      setUploading((n) => n + 1);
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from(BUCKET)
        .upload(path, file, { cacheControl: "31536000", contentType: file.type });
      setUploading((n) => n - 1);
      if (upErr) {
        setUploadError(`${file.name}: ${upErr.message}`);
        continue;
      }
      const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
      const next = [
        ...imagesRef.current,
        { key: crypto.randomUUID(), url: data.publicUrl, alt_text: "" },
      ];
      imagesRef.current = next;
      onChange(next);
    }
    if (inputRef.current) inputRef.current.value = "";
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    const next = [...images];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  function update(key: string, patch: Partial<DraftImage>) {
    onChange(images.map((img) => (img.key === key ? { ...img, ...patch } : img)));
  }

  function remove(key: string) {
    onChange(images.filter((img) => img.key !== key));
  }

  const message = error ?? uploadError;

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
          {missing > 0
            ? `${images.length} of ${needed} required photos added. ${
                publishing ? "Add the rest to publish." : "Drafts can be saved without them."
              }`
            : `${images.length} photos · the first one is the cover. Square images, at least 1200px, work best.`}
        </p>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-[length:var(--text-xs)] font-medium",
            missing > 0
              ? "bg-[var(--color-warning-50)] text-[var(--color-warning-700)]"
              : "bg-[var(--color-success-50)] text-[var(--color-success-700)]"
          )}
        >
          {missing > 0 ? `${missing} more needed` : "Ready to publish"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-[var(--spacing-md)] sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: slots }).map((_, i) => {
          const img = images[i];
          const label = SLOT_LABELS[i] ?? "Optional photo";
          const required = i < needed;

          if (!img) {
            const isNextEmpty = i === images.length;
            return (
              <button
                key={`empty-${i}`}
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={!isNextEmpty || uploading > 0}
                className={cn(
                  "flex aspect-square flex-col items-center justify-center gap-2 rounded-[var(--radius-2xl)] border-2 border-dashed p-3 text-center transition-colors",
                  isNextEmpty
                    ? "border-[var(--color-border-default)] text-[var(--color-text-secondary)] hover:border-[#89122e] hover:text-[#89122e]"
                    : "border-[var(--color-border-default)] text-[var(--color-text-disabled)] opacity-60",
                  error && required && "border-[var(--color-error-300)]"
                )}
              >
                {isNextEmpty && uploading > 0 ? (
                  <span className="text-[length:var(--text-sm)]">Uploading…</span>
                ) : (
                  <>
                    {isNextEmpty ? (
                      <DocumentUpload size={24} color="currentColor" />
                    ) : (
                      <ImageIcon size={24} color="currentColor" />
                    )}
                    <span className="text-[length:var(--text-sm)] font-medium">{label}</span>
                    <span className="text-[length:var(--text-xs)]">{required ? "Required" : "Optional"}</span>
                  </>
                )}
              </button>
            );
          }

          return (
            <div key={img.key} className="flex flex-col gap-2">
              <div className="group relative aspect-square overflow-hidden rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-secondary)]">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an uploaded file */}
                <img src={img.url} alt={img.alt_text || label} className="h-full w-full object-cover" />
                <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-[length:var(--text-xs)] font-medium text-white">
                  {i === 0 ? "Cover" : `${i + 1}`}
                </span>
                <div className="absolute inset-x-2 bottom-2 flex items-center justify-between">
                  <div className="flex gap-1">
                    <IconBtn label="Move earlier" onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowLeft2 size={16} color="currentColor" />
                    </IconBtn>
                    <IconBtn label="Move later" onClick={() => move(i, 1)} disabled={i === images.length - 1}>
                      <ArrowRight2 size={16} color="currentColor" />
                    </IconBtn>
                  </div>
                  <IconBtn label="Remove photo" onClick={() => remove(img.key)} danger>
                    <Trash size={16} color="currentColor" />
                  </IconBtn>
                </div>
              </div>
              <input
                value={img.alt_text ?? ""}
                onChange={(e) => update(img.key, { alt_text: e.target.value })}
                placeholder="Alt text, e.g. Attar bottle on a wooden tray"
                maxLength={140}
                className="w-full rounded-full border border-[var(--color-border-default)] px-3 py-1.5 text-[length:var(--text-xs)] text-[var(--color-text-primary)] outline-none focus:border-[#89122e]"
                aria-label={`Alt text for ${label.toLowerCase()}`}
              />
            </div>
          );
        })}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED.join(",")}
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      {message && (
        <p className="text-[length:var(--text-sm)] text-[var(--color-error-500)]" role="alert">
          {message}
        </p>
      )}
    </div>
  );
}

function IconBtn({
  children,
  label,
  onClick,
  disabled,
  danger,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "flex size-8 items-center justify-center rounded-full bg-white/95 shadow-sm transition-colors disabled:opacity-40",
        danger ? "text-[var(--color-error-500)] hover:bg-[var(--color-error-50)]" : "text-[#0e121b] hover:bg-white"
      )}
    >
      {children}
    </button>
  );
}

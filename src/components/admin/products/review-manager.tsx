"use client";

import { StarIcon, StarRating } from "@/components/ui/star-rating";
import { XClose } from "@/components/ui/x-close";
import { DateField } from "@/components/ui/date-picker";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Add} from "@/lib/iconsax";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { addOfflineReview, setReviewStatus } from "@/lib/catalog/review-actions";
import {
  OFFLINE_REVIEW_SOURCES,
  REVIEW_SOURCE_LABEL,
  REVIEW_STATUS_LABEL,
  type AdminReview,
  type AdminReviewStatus,
  type OfflineReviewInput,
} from "@/lib/catalog/review-types";
import { cn } from "@/lib/cn";

type Filter = "all" | AdminReviewStatus;

const STATUS_STYLE: Record<AdminReviewStatus, string> = {
  pending: "bg-[var(--color-warning-50)] text-[var(--color-warning-700)]",
  approved: "bg-[var(--color-success-50)] text-[var(--color-success-700)]",
  hidden: "bg-[var(--color-bg-secondary)] text-[var(--color-text-secondary)]",
  rejected: "bg-[var(--color-error-50)] text-[var(--color-error-600)]",
};

const today = () => new Date().toISOString().slice(0, 10);

function emptyDraft(): OfflineReviewInput {
  return {
    display_name: "",
    source: "whatsapp",
    rating: 0,
    title: "",
    body: "",
    location: "",
    variant_label: "",
    received_on: today(),
    confirmed: false,
    publish: true,
  };
}

/**
 * Per-product review moderation: every review in every status, with publish /
 * hide / reject actions, plus a way to record genuine reviews customers sent
 * outside the website. Nothing here generates or invents reviews.
 */
export function ReviewManager({
  productId,
  productName,
  variants,
  reviews,
}: {
  productId: string;
  productName: string;
  variants: string[];
  reviews: AdminReview[];
}) {
  const router = useRouter();
  const [filter, setFilter] = React.useState<Filter>(
    reviews.some((r) => r.status === "pending") ? "pending" : "all"
  );
  const [busy, setBusy] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [adding, setAdding] = React.useState(false);

  const counts = React.useMemo(() => {
    const c: Record<Filter, number> = { all: reviews.length, pending: 0, approved: 0, hidden: 0, rejected: 0 };
    for (const r of reviews) c[r.status] += 1;
    return c;
  }, [reviews]);

  const published = reviews.filter((r) => r.status === "approved");
  const average = published.length
    ? Math.round((published.reduce((s, r) => s + r.rating, 0) / published.length) * 10) / 10
    : null;

  const list = filter === "all" ? reviews : reviews.filter((r) => r.status === filter);

  async function act(id: string, status: AdminReviewStatus) {
    setBusy(id);
    setError(null);
    const res = await setReviewStatus(productId, id, status);
    setBusy(null);
    if (!res.success) setError(res.error);
    else router.refresh();
  }

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <div className="grid grid-cols-2 gap-[var(--spacing-md)] md:grid-cols-4">
        <Stat label="Published" value={counts.approved} />
        <Stat label="Average rating" value={average !== null ? `${average.toFixed(1)} / 5` : "—"} />
        <Stat label="Waiting for review" value={counts.pending} highlight={counts.pending > 0} />
        <Stat label="Hidden or rejected" value={counts.hidden + counts.rejected} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-[var(--spacing-md)]">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter reviews by status">
          {(["all", "pending", "approved", "hidden", "rejected"] as const).map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[length:var(--text-sm)] font-medium transition-colors",
                filter === f
                  ? "bg-[var(--color-brand-bg)] text-white"
                  : "border border-[var(--color-border-default)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-secondary)]"
              )}
            >
              {f === "all" ? "All" : REVIEW_STATUS_LABEL[f]} · {counts[f]}
            </button>
          ))}
        </div>
        <Button type="button" size="small" onClick={() => setAdding(true)}>
          <Add size={18} color="currentColor" />
          Add a customer review
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">
          {error}
        </p>
      )}

      {list.length === 0 ? (
        <div className="rounded-[var(--radius-3xl)] border border-dashed border-[var(--color-border-default)] px-6 py-12 text-center">
          <p className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">
            {reviews.length === 0 ? "No reviews for this product yet" : `No ${REVIEW_STATUS_LABEL[filter as AdminReviewStatus].toLowerCase()} reviews`}
          </p>
          {reviews.length === 0 && (
            <p className="mx-auto mt-1 max-w-[460px] text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
              Website reviews from customers who received their order show up here for approval. If customers have
              shared feedback on WhatsApp, Facebook or by phone, add it with “Add a customer review”.
            </p>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-[var(--spacing-md)]">
          {list.map((r) => (
            <li
              key={r.id}
              className="flex flex-col gap-[var(--spacing-md)] rounded-[var(--radius-3xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">
                      {r.display_name}
                    </span>
                    <span className={cn("rounded-full px-2 py-0.5 text-[length:var(--text-xs)] font-medium", STATUS_STYLE[r.status])}>
                      {REVIEW_STATUS_LABEL[r.status]}
                    </span>
                    <span className="rounded-full bg-[var(--color-bg-secondary)] px-2 py-0.5 text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
                      {r.source === "website" ? (r.verified ? "Website · verified purchase" : "Website") : `Via ${REVIEW_SOURCE_LABEL[r.source]}`}
                    </span>
                  </div>
                  <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                    {[
                      new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
                      r.location,
                      r.variant_label,
                      r.entered_by_staff ? "Entered by staff" : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <Rating value={r.rating} />
              </div>

              <div className="flex flex-col gap-1">
                <p className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{r.title}</p>
                <p className="whitespace-pre-line text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{r.body}</p>
              </div>

              {r.photos.length > 0 && (
                <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                  {r.photos.length} photo{r.photos.length === 1 ? "" : "s"} attached
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                {r.status !== "approved" && (
                  <Button size="xsmall" disabled={busy === r.id} onClick={() => act(r.id, "approved")}>
                    Publish
                  </Button>
                )}
                {r.status === "approved" && (
                  <Button size="xsmall" variant="secondary" disabled={busy === r.id} onClick={() => act(r.id, "hidden")}>
                    Hide from store
                  </Button>
                )}
                {r.status !== "rejected" && r.status !== "approved" && (
                  <Button size="xsmall" variant="secondary" disabled={busy === r.id} onClick={() => act(r.id, "rejected")}>
                    Reject
                  </Button>
                )}
                {(r.status === "hidden" || r.status === "rejected") && (
                  <Button size="xsmall" variant="tertiary" disabled={busy === r.id} onClick={() => act(r.id, "pending")}>
                    Move to pending
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {adding && (
        <AddReviewDialog
          productId={productId}
          productName={productName}
          variants={variants}
          onClose={() => setAdding(false)}
          onSaved={() => {
            setAdding(false);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: React.ReactNode; highlight?: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-[var(--radius-2xl)] border p-[var(--spacing-lg)]",
        highlight ? "border-[var(--color-warning-200)] bg-[var(--color-warning-50)]" : "border-[var(--color-border-default)] bg-[var(--color-bg-primary)]"
      )}
    >
      <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{label}</span>
      <span className="text-[length:var(--text-lg)] font-medium text-[var(--color-text-primary)]">{value}</span>
    </div>
  );
}

function Rating({ value }: { value: number }) {
  return (
    <StarRating value={value} size={16} gap={2} />
  );
}

function AddReviewDialog({
  productId,
  productName,
  variants,
  onClose,
  onSaved,
}: {
  productId: string;
  productName: string;
  variants: string[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [draft, setDraft] = React.useState<OfflineReviewInput>(emptyDraft);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();
  const set = (patch: Partial<OfflineReviewInput>) => setDraft((d) => ({ ...d, ...patch }));

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    start(async () => {
      const res = await addOfflineReview(productId, draft);
      if (!res.success) {
        setFormError(res.error);
        setErrors(res.fieldErrors ?? {});
        return;
      }
      onSaved();
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-review-title"
        className="flex max-h-[92vh] w-full max-w-[600px] flex-col gap-[var(--spacing-lg)] overflow-y-auto rounded-t-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)] sm:rounded-[var(--radius-3xl)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="add-review-title" className="text-[length:var(--text-lg)] font-medium text-[var(--color-text-primary)]">
              Add a customer review
            </h2>
            <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
              For {productName}. Use the customer&apos;s own words — it&apos;s shown with a “Shared via …” label, not as a
              verified website purchase.
            </p>
          </div>
          <XClose onClick={onClose} />
        </div>

        {formError && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{formError}</p>}

        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          <Input
            label="Customer name"
            value={draft.display_name}
            placeholder="e.g. Nusrat J."
            hint="As they're happy for it to appear."
            onChange={(e) => set({ display_name: e.target.value })}
            error={errors.display_name}
            maxLength={60}
          />
          <Select
            label="Where it came from"
            value={draft.source}
            onChange={(e) => set({ source: e.target.value as OfflineReviewInput["source"] })}
            options={OFFLINE_REVIEW_SOURCES}
            error={errors.source}
          />
          <DateField
            label="Date received"
            max={today()}
            value={draft.received_on}
            onChange={(v) => set({ received_on: v })}
            error={errors.received_on}
          />
          <Input
            label="Location (optional)"
            value={draft.location}
            placeholder="e.g. Dhaka"
            onChange={(e) => set({ location: e.target.value })}
            maxLength={60}
          />
          {variants.length > 1 && (
            <Select
              label="Option bought (optional)"
              value={draft.variant_label}
              placeholder="Not specified"
              onChange={(e) => set({ variant_label: e.target.value })}
              options={variants.map((v) => ({ value: v, label: v }))}
            />
          )}
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">Rating</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                aria-label={`${n} star${n === 1 ? "" : "s"}`}
                aria-pressed={draft.rating === n}
                onClick={() => set({ rating: n })}
                className="p-0.5"
              >
                <StarIcon fill={n <= draft.rating ? 1 : 0} size={28} emptyColor="#e1e4ea" />
              </button>
            ))}
          </div>
          {errors.rating && <p className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{errors.rating}</p>}
        </fieldset>

        <Input
          label="Review title"
          value={draft.title}
          placeholder="e.g. Lasts all day"
          onChange={(e) => set({ title: e.target.value })}
          error={errors.title}
          maxLength={120}
        />
        <Textarea
          label="Review"
          value={draft.body}
          rows={5}
          placeholder="Paste or type what the customer said."
          onChange={(e) => set({ body: e.target.value })}
          error={errors.body}
          maxLength={1000}
          hint={`${draft.body.trim().length}/1000`}
        />

        <div className="flex flex-col gap-2 rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-lg)]">
          <Checkbox
            checked={draft.confirmed}
            onChange={(e) => set({ confirmed: e.target.checked })}
            label="A real customer gave this review and agreed to it being shown on the website."
          />
          {errors.confirmed && <p className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{errors.confirmed}</p>}
          <Checkbox
            checked={draft.publish}
            onChange={(e) => set({ publish: e.target.checked })}
            label="Publish now (otherwise it waits in Pending)"
          />
        </div>

        <div className="flex justify-end gap-[var(--spacing-md)]">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending || !draft.confirmed}>
            {pending ? "Saving…" : "Save review"}
          </Button>
        </div>
      </form>
    </div>
  );
}

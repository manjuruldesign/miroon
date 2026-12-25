"use client";

import * as React from "react";
import { XClose } from "@/components/ui/x-close";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveSegmentRules } from "@/lib/customers/actions";
import type { SegmentRules } from "@/lib/customers/types";

/** "Edit rules" button + drawer for the segment thresholds. */
export function SegmentRulesEditor({ rules }: { rules: SegmentRules }) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(rules);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [confirm, setConfirm] = React.useState(false);
  const [pending, start] = React.useTransition();

  const field = (k: keyof SegmentRules, label: string, hint: string, prefix?: string) => (
    <Input
      label={label}
      type="number"
      inputMode="numeric"
      value={Number.isFinite(draft[k]) ? draft[k] : ""}
      onChange={(e) => setDraft({ ...draft, [k]: e.target.value === "" ? NaN : Number(e.target.value) })}
      hint={errors[k] ? undefined : hint}
      error={errors[k]}
      leadingIcon={prefix ? <span className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">{prefix}</span> : undefined}
    />
  );

  function save() {
    start(async () => {
      setError(null);
      const res = await saveSegmentRules(draft);
      if (!res.success) {
        setConfirm(false);
        setError(res.error);
        setErrors(res.fieldErrors ?? {});
        return;
      }
      setConfirm(false);
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <Button type="button" onClick={() => { setDraft(rules); setErrors({}); setError(null); setOpen(true); }}>
        Edit rules
      </Button>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setOpen(false)}>
          <div role="dialog" aria-modal="true" aria-label="Edit segment rules" onClick={(e) => e.stopPropagation()} className="flex h-full w-full max-w-[460px] flex-col bg-[var(--color-bg-primary)]">
            <div className="flex items-start justify-between border-b border-[var(--color-border-default)] p-[var(--spacing-xl)]">
              <div>
                <h2 className="text-[length:var(--text-lg)] font-medium">Edit segment rules</h2>
                <p className="mt-0.5 text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">Checked in priority order. A customer gets the first segment they match.</p>
              </div>
              <XClose onClick={() => setOpen(false)} />
            </div>
            <div className="flex flex-1 flex-col gap-[var(--spacing-xl)] overflow-y-auto p-[var(--spacing-xl)]">
              {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
              <fieldset className="flex flex-col gap-[var(--spacing-md)]">
                <legend className="mb-2 text-[length:var(--text-sm)] font-medium">1 · VIP</legend>
                {field("vip_min_spent", "Net spent at least", "Or the order count below — whichever comes first", "৳")}
                <div className="grid grid-cols-2 gap-[var(--spacing-md)]">
                  {field("vip_min_orders", "Completed orders", "At least this many")}
                  {field("vip_window_months", "Within (months)", "Rolling window")}
                </div>
              </fieldset>
              <fieldset className="flex flex-col gap-[var(--spacing-md)]">
                <legend className="mb-2 text-[length:var(--text-sm)] font-medium">2 · Inactive</legend>
                {field("inactive_days", "No completed order for (days)", "Wins over Returning and New")}
              </fieldset>
              <fieldset className="flex flex-col gap-[var(--spacing-md)]">
                <legend className="mb-2 text-[length:var(--text-sm)] font-medium">3 · Returning</legend>
                {field("returning_min_orders", "Completed orders at least", "")}
              </fieldset>
              <fieldset className="flex flex-col gap-[var(--spacing-md)]">
                <legend className="mb-2 text-[length:var(--text-sm)] font-medium">4 · New</legend>
                {field("new_days", "First completed order within (days)", "Then they move on to 1 order or Returning")}
              </fieldset>
            </div>
            <div className="flex justify-end gap-[var(--spacing-md)] border-t border-[var(--color-border-default)] p-[var(--spacing-xl)]">
              <Button type="button" variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="button" onClick={() => setConfirm(true)}>Save rules</Button>
            </div>
          </div>
        </div>
      )}
      {confirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" onClick={() => setConfirm(false)}>
          <div role="alertdialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="flex w-full max-w-[440px] flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]">
            <h2 className="text-[length:var(--text-lg)] font-medium">Apply the new rules?</h2>
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
              Every customer&apos;s segment is recalculated straight away. Orders and spending figures don&apos;t change.
            </p>
            <div className="flex justify-end gap-[var(--spacing-md)]">
              <Button type="button" variant="secondary" onClick={() => setConfirm(false)}>Back</Button>
              <Button type="button" disabled={pending} onClick={save}>{pending ? "Applying…" : "Apply rules"}</Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

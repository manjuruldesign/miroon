"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { adjustBatch, type ActionResult } from "@/lib/inventory/actions";
import type { BatchDetail } from "@/lib/inventory/queries";
import { formatBDT } from "@/lib/dashboard/format";
import { DrawerFooter } from "@/components/admin/route-drawer";

export function AdjustBatchForm({ batch, closeHref = "/admin/inventory" }: { batch: BatchDetail; closeHref?: string }) {
  const router = useRouter();
  const formId = React.useId();
  const [pending, startTransition] = React.useTransition();

  const [remainingQuantity, setRemainingQuantity] = React.useState(batch.remainingQuantity);
  const [damagedQuantity, setDamagedQuantity] = React.useState(batch.damagedQuantity);
  const [notes, setNotes] = React.useState(batch.notes ?? "");

  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    startTransition(async () => {
      const result: ActionResult = await adjustBatch(batch.id, {
        remaining_quantity: remainingQuantity,
        damaged_quantity: damagedQuantity,
        notes,
      });
      if (!result.success) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      router.push(closeHref, { scroll: false });
      router.refresh();
    });
  }

  const actions = (
    <>
      <Button type="button" variant="secondary" onClick={() => router.push(closeHref, { scroll: false })}>
        Cancel
      </Button>
      <Button type="submit" form={formId} disabled={pending}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </>
  );

  return (
    <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-[var(--spacing-2xl)]">
      {formError && (
        <div className="rounded-[var(--radius-2xl)] border border-[var(--color-error-300)] bg-[var(--color-error-50)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-error-600)]">
          {formError}
        </div>
      )}

      <section className="flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]">
        <h2 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">
          Purchase record
        </h2>
        <dl className="grid grid-cols-2 gap-[var(--spacing-md)] text-[length:var(--text-sm)] sm:grid-cols-4">
          <div>
            <dt className="text-[var(--color-text-secondary)]">Supplier</dt>
            <dd className="font-medium text-[var(--color-text-primary)]">{batch.supplierName ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-secondary)]">Purchased</dt>
            <dd className="font-medium text-[var(--color-text-primary)]">{batch.purchaseQuantity}</dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-secondary)]">Date</dt>
            <dd className="font-medium text-[var(--color-text-primary)]">
              {new Date(batch.purchaseDate).toLocaleDateString()}
            </dd>
          </div>
          <div>
            <dt className="text-[var(--color-text-secondary)]">Landed cost / unit</dt>
            <dd className="font-medium text-[var(--color-text-primary)]">{formatBDT(batch.landedUnitCost)}</dd>
          </div>
        </dl>
        <p className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
          Supplier unit cost {formatBDT(batch.supplierUnitCost)} + freight {formatBDT(batch.freightAllocated)} +
          duties {formatBDT(batch.dutiesAllocated)} + other {formatBDT(batch.otherCostAllocated)}, split across the
          quantity purchased. The purchase record itself isn&apos;t editable here — fix it by adjusting stock below
          or logging a correcting batch.
        </p>
      </section>

      <section className="flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]">
        <h2 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">
          Adjust stock
        </h2>
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          <Input
            label="Remaining quantity"
            type="number"
            min={0}
            value={remainingQuantity}
            onChange={(e) => setRemainingQuantity(Number(e.target.value))}
            error={fieldErrors.remaining_quantity}
          />
          <Input
            label="Damaged / written off"
            type="number"
            min={0}
            value={damagedQuantity}
            onChange={(e) => setDamagedQuantity(Number(e.target.value))}
            error={fieldErrors.damaged_quantity}
          />
        </div>
        {(() => {
          const lost = batch.remainingQuantity - remainingQuantity;
          const dmg = damagedQuantity - batch.damagedQuantity;
          const parts: string[] = [];
          if (dmg !== 0) parts.push(`${dmg > 0 ? "Writes off" : "Restores"} ${formatBDT(Math.abs(dmg) * batch.landedUnitCost)} as damaged stock.`);
          const unexplained = lost - dmg;
          if (unexplained !== 0)
            parts.push(
              `${unexplained > 0 ? `${unexplained} unit${unexplained === 1 ? "" : "s"} missing` : `${-unexplained} unit${unexplained === -1 ? "" : "s"} found`} · ${formatBDT(Math.abs(unexplained) * batch.landedUnitCost)} posted to stock count adjustments in Finance.`
            );
          return parts.length ? (
            <p className="rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] px-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
              {parts.join(" ")}
            </p>
          ) : null;
        })()}
        <Textarea
          label="Notes"
          placeholder="What changed, and why"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
        />
      </section>

      <DrawerFooter inline={<div className="flex items-center justify-end gap-[var(--spacing-md)]">{actions}</div>}>{actions}</DrawerFooter>
    </form>
  );
}

"use client";

import { DateField, toYMD } from "@/components/ui/date-picker";
import { DrawerFooter } from "@/components/admin/route-drawer";
import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { receiveStock, type ActionResult, type ReceiveStockInput } from "@/lib/inventory/actions";
import type { Tables } from "@/lib/supabase/database.types";
import type { VariantOption } from "@/lib/inventory/queries";

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function ReceiveStockForm({
  variants,
  suppliers,
}: {
  variants: VariantOption[];
  suppliers: Tables<"suppliers">[];
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();
  const formId = React.useId();

  const [variantId, setVariantId] = React.useState("");
  const [supplierId, setSupplierId] = React.useState("");
  const [purchaseDate, setPurchaseDate] = React.useState(today());
  const [purchaseQuantity, setPurchaseQuantity] = React.useState(0);
  const [supplierUnitCost, setSupplierUnitCost] = React.useState(0);
  const [freightAllocated, setFreightAllocated] = React.useState(0);
  const [dutiesAllocated, setDutiesAllocated] = React.useState(0);
  const [otherCostAllocated, setOtherCostAllocated] = React.useState(0);
  const [notes, setNotes] = React.useState("");

  const [formError, setFormError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});

  const estimatedLandedUnitCost =
    purchaseQuantity > 0
      ? supplierUnitCost + (freightAllocated + dutiesAllocated + otherCostAllocated) / purchaseQuantity
      : supplierUnitCost;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const input: ReceiveStockInput = {
      variant_id: variantId,
      supplier_id: supplierId || null,
      purchase_date: purchaseDate,
      purchase_quantity: purchaseQuantity,
      supplier_unit_cost: supplierUnitCost,
      freight_allocated: freightAllocated,
      duties_allocated: dutiesAllocated,
      other_cost_allocated: otherCostAllocated,
      notes,
    };

    startTransition(async () => {
      const result: ActionResult = await receiveStock(input);
      if (!result.success) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      router.push(`/admin/inventory/${result.id}`);
      router.refresh();
    });
  }

  const actions = (
    <>
      <Button type="button" variant="secondary" onClick={() => router.push("/admin/inventory")}>
        Cancel
      </Button>
      <Button type="submit" form={formId} disabled={pending}>
        {pending ? "Saving…" : "Receive stock"}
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
          What was received
        </h2>
        <Select
          label="Variant"
          placeholder="Select a variant"
          value={variantId}
          onChange={(e) => setVariantId(e.target.value)}
          options={variants.map((v) => ({ value: v.id, label: v.label }))}
          error={fieldErrors.variant_id}
        />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          <Select
            label="Supplier"
            placeholder="No supplier"
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
          />
          <DateField
            label="Purchase date"
            value={purchaseDate}
            onChange={setPurchaseDate}
            max={toYMD(new Date())}
            error={fieldErrors.purchase_date}
            required
          />
        </div>
        <Input
          label="Quantity received"
          type="number"
          min={1}
          value={purchaseQuantity}
          onChange={(e) => setPurchaseQuantity(Number(e.target.value))}
          error={fieldErrors.purchase_quantity}
          required
        />
      </section>

      <section className="flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]">
        <h2 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">
          Landed cost
        </h2>
        <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
          Freight, duties and other costs are the total for this whole batch — they get divided across the
          quantity received to work out the per-unit landed cost.
        </p>
        <Input
          label="Supplier unit cost (৳)"
          type="number"
          min={0}
          step="0.01"
          value={supplierUnitCost}
          onChange={(e) => setSupplierUnitCost(Number(e.target.value))}
          error={fieldErrors.supplier_unit_cost}
          required
        />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-3">
          <Input
            label="Freight (total, ৳)"
            type="number"
            min={0}
            step="0.01"
            value={freightAllocated}
            onChange={(e) => setFreightAllocated(Number(e.target.value))}
            error={fieldErrors.freight_allocated}
          />
          <Input
            label="Duties (total, ৳)"
            type="number"
            min={0}
            step="0.01"
            value={dutiesAllocated}
            onChange={(e) => setDutiesAllocated(Number(e.target.value))}
            error={fieldErrors.duties_allocated}
          />
          <Input
            label="Other costs (total, ৳)"
            type="number"
            min={0}
            step="0.01"
            value={otherCostAllocated}
            onChange={(e) => setOtherCostAllocated(Number(e.target.value))}
            error={fieldErrors.other_cost_allocated}
          />
        </div>
        <div className="rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-primary)]">
          Estimated landed cost per unit:{" "}
          <span className="font-medium">৳{estimatedLandedUnitCost.toFixed(2)}</span>
        </div>
        <Textarea label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
      </section>

      <DrawerFooter inline={<div className="flex items-center justify-end gap-[var(--spacing-md)]">{actions}</div>}>{actions}</DrawerFooter>
    </form>
  );
}

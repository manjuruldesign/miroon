"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { DateField } from "@/components/ui/date-picker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert } from "@/components/ui/alert";
import { DrawerFooter } from "@/components/admin/route-drawer";
import { savePurchaseVat } from "@/lib/finance/vat-actions";
import { formatTaka } from "@/lib/finance/types";

export interface PurchaseVatDraft {
  batchId: string;
  invoiceNo: string;
  invoiceDate: string;
  supplierBin: string;
  taxableAmount: number;
  vatRate: number;
  vatAmount: number | null;
  otherTax: number;
  verified: boolean;
  notes: string;
  suggestedRate: number | null;
}

const num = (s: string) => (s.trim() === "" ? 0 : Number(s));
const r2 = (x: number) => Math.round(x * 100) / 100;

export function PurchaseVatForm({ draft, closeHref }: { draft: PurchaseVatDraft; closeHref: string }) {
  const router = useRouter();
  const [invoiceNo, setInvoiceNo] = React.useState(draft.invoiceNo);
  const [invoiceDate, setInvoiceDate] = React.useState(draft.invoiceDate);
  const [bin, setBin] = React.useState(draft.supplierBin);
  const [taxable, setTaxable] = React.useState(String(draft.taxableAmount));
  const [rate, setRate] = React.useState(String(draft.vatRate));
  const [vat, setVat] = React.useState(draft.vatAmount === null ? "" : String(draft.vatAmount));
  const [vatTouched, setVatTouched] = React.useState(draft.vatAmount !== null);
  const [other, setOther] = React.useState(String(draft.otherTax));
  const [verified, setVerified] = React.useState(draft.verified);
  const [notes, setNotes] = React.useState(draft.notes);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();

  const computed = r2((num(taxable) * num(rate)) / 100);
  const vatValue = vatTouched ? num(vat) : computed;
  const claimable = verified && !!invoiceNo.trim() && !!bin.trim();
  const eligible = claimable ? vatValue : 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const res = await savePurchaseVat({
        batchId: draft.batchId,
        invoiceNo,
        invoiceDate,
        supplierBin: bin,
        taxableAmount: num(taxable),
        vatRate: num(rate),
        vatAmount: vatValue,
        otherTax: num(other),
        verified,
        notes,
      });
      if (!res.success) return setMsg(res.error);
      router.push(closeHref, { scroll: false });
      router.refresh();
    });
  };

  return (
    <form id="purchase-vat" onSubmit={submit} className="flex flex-col gap-[var(--spacing-xl)]">
      {msg ? <Alert status="error" title={msg} /> : null}
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] @xl:grid-cols-2">
        <Input label="VAT invoice number" optional value={invoiceNo} onChange={(e) => setInvoiceNo(e.target.value)} maxLength={60} hint="Mushak 6.3 number" />
        <DateField label="Invoice date" value={invoiceDate} onChange={setInvoiceDate} />
        <Input label="Supplier BIN" optional value={bin} onChange={(e) => setBin(e.target.value)} inputMode="numeric" maxLength={17} hint="Saved to the supplier if they don't have one" />
        <Input label="Taxable amount (৳)" type="number" min={0} step="0.01" value={taxable} onChange={(e) => setTaxable(e.target.value)} hint="Value the supplier charged VAT on" />
        <Input
          label="VAT rate (%)"
          type="number"
          min={0}
          max={100}
          step="0.01"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
          hint={draft.suggestedRate !== null ? `Your VAT rule for this product: ${draft.suggestedRate}%` : "No VAT rule covers this product"}
        />
        <Input
          label="VAT charged (৳)"
          type="number"
          min={0}
          step="0.01"
          value={vatTouched ? vat : String(computed)}
          onChange={(e) => {
            setVatTouched(true);
            setVat(e.target.value);
          }}
          hint={vatTouched && num(vat) !== computed ? `Rate × taxable amount is ${formatTaka(computed)}; use the figure on the invoice.` : "Taxable amount × rate"}
        />
        <Input label="Other tax paid (৳)" type="number" min={0} step="0.01" value={other} onChange={(e) => setOther(e.target.value)} hint="Advance tax or duty you can't claim back" />
      </div>
      <div className="flex flex-col gap-[var(--spacing-xxs)]">
        <Checkbox checked={verified} onChange={(e) => setVerified(e.target.checked)} label="I've checked the VAT invoice" />
        <p className="pl-[var(--spacing-3xl)] text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Claimable only with a verified invoice, its number and BIN.</p>
      </div>
      <Input label="Notes" optional value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={1000} />

      <dl className="grid grid-cols-1 gap-[var(--spacing-md)] rounded-[var(--radius-2xl)] border border-[var(--color-border-subtle)] p-[var(--spacing-lg)] text-[length:var(--text-sm)] @xl:grid-cols-3">
        {[
          ["VAT on this purchase", vatValue],
          ["Eligible input VAT", eligible],
          ["Non-creditable tax", r2(vatValue - eligible + num(other))],
        ].map(([k, v]) => (
          <div key={k as string} className="flex flex-col gap-[var(--spacing-xxs)]">
            <dt className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{k}</dt>
            <dd className="font-medium tabular-nums text-[var(--color-text-primary)]">{formatTaka(v as number)}</dd>
          </div>
        ))}
      </dl>

      <DrawerFooter>
        <div className="flex w-full justify-end gap-[var(--spacing-md)]">
          <Button type="button" variant="secondary" size="small" onClick={() => router.push(closeHref, { scroll: false })}>
            Cancel
          </Button>
          <Button type="submit" form="purchase-vat" size="small" disabled={pending}>
            {pending ? "Saving…" : "Save assessment"}
          </Button>
        </div>
      </DrawerFooter>
    </form>
  );
}

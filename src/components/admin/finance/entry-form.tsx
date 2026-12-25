"use client";

import * as React from "react";
import { DrawerFooter } from "@/components/admin/route-drawer";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DateField } from "@/components/ui/date-picker";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { DocumentUpload, Trash } from "@/lib/iconsax";
import { saveEntry, type EntryFormInput } from "@/lib/finance/actions";
import {
  EXPENSE_GROUP_LABEL,
  KIND_HINT,
  KIND_LABEL,
  MANUAL_KINDS,
  OWNER_PAID,
  entryNumber,
  UNPAID,
  formatTaka,
  isMoneyAccount,
  type FinAccount,
  type ManualKind,
} from "@/lib/finance/types";
import { COURIERS } from "@/lib/orders/types";
import { TAX_PAYMENT_TARGETS } from "@/lib/finance/tax";

export interface EntryFormInitial {
  id?: string;
  kind: ManualKind;
  title: string;
  date: string;
  amount: string;
  categoryId: string;
  fromAccountId: string;
  toAccountId: string;
  fee: string;
  supplierId: string;
  counterparty: string;
  reference: string;
  notes: string;
  attachmentPath: string;
  attachmentName: string;
  taxYear: string;
  campaignId: string;
}

const TAX_CODES = TAX_PAYMENT_TARGETS.map((t) => t.code).concat("8500", "7530");
const MAX_FILE = 10 * 1024 * 1024;

export function EntryForm({
  initial,
  accounts,
  suppliers,
  lockKind,
  returnTo,
  vatRegistered = false,
  taxYears = [],
  campaigns = [],
}: {
  initial: EntryFormInitial;
  accounts: FinAccount[];
  suppliers: { id: string; name: string }[];
  lockKind?: boolean;
  returnTo?: string;
  vatRegistered?: boolean;
  /** Recent tax years, newest first, for income tax payments. */
  taxYears?: string[];
  campaigns?: { id: string; code: string; name: string }[];
}) {
  const router = useRouter();
  const [v, setV] = React.useState(initial);
  const [error, setError] = React.useState<string | null>(null);
  const [duplicate, setDuplicate] = React.useState<{ id: string; entryNo: number; date: string; title: string; post: boolean } | null>(null);
  const [pending, startTransition] = React.useTransition();
  const formId = React.useId();
  const [uploading, setUploading] = React.useState(false);
  const set = <K extends keyof EntryFormInitial>(k: K, val: EntryFormInitial[K]) => setV((p) => ({ ...p, [k]: val }));

  const money = accounts.filter((a) => a.is_active && isMoneyAccount(a));
  const moneyOpts = money.map((a) => ({ value: a.id, label: a.name }));
  const expenseCats = accounts.filter(
    (a) => a.is_active && a.type === "expense" && a.fin_group !== "tax" && !TAX_CODES.includes(a.code) && (a.subtype !== "cogs" || a.code === "5020")
  );
  const groupedExpenseOpts = (["operating", "financial", "government", "cogs", "other"] as const).flatMap((g) =>
    expenseCats.filter((a) => a.fin_group === g).map((a) => ({ value: a.id, label: `${a.name} · ${EXPENSE_GROUP_LABEL[g]}` }))
  );
  const taxOpts = TAX_PAYMENT_TARGETS.filter((t) => (t.vatOnly ? vatRegistered : t.nonVatOnly ? !vatRegistered : true)).flatMap((t) => {
    const a = accounts.find((x) => x.code === t.code);
    return a ? [{ value: a.id, label: t.label }] : [];
  });
  const taxTarget = TAX_PAYMENT_TARGETS.find((t) => t.code === accounts.find((a) => a.id === v.categoryId)?.code);

  const amount = Number(v.amount || 0);
  const fee = Number(v.fee || 0);
  const k = v.kind;

  async function upload(file: File) {
    setError(null);
    if (file.size > MAX_FILE) return setError("Receipts can be up to 10 MB.");
    setUploading(true);
    const safe = file.name.replace(/[^\w.\-]+/g, "-").slice(-80);
    const path = `${v.date.slice(0, 7) || "undated"}/${crypto.randomUUID()}-${safe}`;
    const { error: e } = await createClient().storage.from("finance-docs").upload(path, file, { contentType: file.type });
    setUploading(false);
    if (e) return setError(`Upload failed: ${e.message}`);
    setV((p) => ({ ...p, attachmentPath: path, attachmentName: file.name }));
  }

  function submit(post: boolean, allowDuplicate = false) {
    setError(null);
    setDuplicate(null);
    const input: EntryFormInput = {
      id: v.id ?? null,
      kind: k,
      title: v.title,
      date: v.date,
      amount,
      categoryId: v.categoryId || undefined,
      fromAccountId: v.fromAccountId || undefined,
      toAccountId: v.toAccountId || undefined,
      fee,
      supplierId: k === "supplier_payment" ? v.supplierId || undefined : undefined,
      counterparty: k === "supplier_payment" ? suppliers.find((s) => s.id === v.supplierId)?.name : v.counterparty,
      reference: v.reference,
      notes: v.notes,
      attachmentPath: v.attachmentPath || undefined,
      taxYear: k === "tax_payment" && taxTarget?.needsYear ? v.taxYear || taxYears[0] : undefined,
      campaignId: (k === "expense" || k === "cod_settlement") && v.campaignId ? v.campaignId : undefined,
      post,
      allowDuplicate,
    };
    startTransition(async () => {
      const r = await saveEntry(input);
      if (!r.success) {
        if (r.duplicateOf) return setDuplicate({ ...r.duplicateOf, post });
        return setError(r.error);
      }
      router.push(returnTo ?? `/admin/finance/transactions/${r.data?.id}`);
      router.refresh();
    });
  }

  const titlePlaceholder: Record<ManualKind, string> = {
    expense: "e.g. Facebook ads, December week 1",
    supplier_payment: "e.g. Payment for watch stock",
    cod_settlement: "e.g. Steadfast payout",
    transfer: "e.g. bKash to bank",
    owner_capital: "e.g. Capital for winter stock",
    owner_withdrawal: "e.g. Owner reward, November",
    other_income: "e.g. Supplier refund",
    tax_payment: "e.g. Trade license renewal 2026–27",
  };

  const actions = (
    <>
      <p className="mr-auto max-w-[420px] text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Posted entries can&apos;t be edited, only reversed.</p>
      <Button type="button" variant="secondary" size="small" disabled={pending || uploading} onClick={() => submit(false)}>
        Save as draft
      </Button>
      <Button type="submit" form={formId} size="small" disabled={pending || uploading || !(amount > 0)}>
        {pending ? "Saving…" : "Post transaction"}
      </Button>
    </>
  );

  return (
    <form
      id={formId}
      className="flex flex-col gap-[var(--spacing-2xl)]"
      onSubmit={(e) => {
        e.preventDefault();
        submit(true);
      }}
    >
      {error ? <Alert status="error" size="large" title="Couldn't save" description={error} /> : null}
      {duplicate ? (
        <Alert
          status="warning"
          size="large"
          title="Possible duplicate"
          description={`${entryNumber(duplicate.entryNo)} “${duplicate.title}” on ${duplicate.date} has the same type and amount. Open it to check, or save this one anyway if it's a separate payment.`}
          primaryAction={{ label: "Save anyway", onClick: () => submit(duplicate.post, true) }}
          secondaryAction={{ label: "Open the existing one", href: `/admin/finance/transactions/${duplicate.id}` }}
        />
      ) : null}

      <div className="grid grid-cols-1 gap-[var(--spacing-xl)] md:grid-cols-2">
        <Select
          label="Type"
          value={k}
          disabled={lockKind}
          onChange={(e) => setV((p) => ({ ...p, kind: e.target.value as ManualKind, categoryId: "", fromAccountId: "", toAccountId: "" }))}
          options={MANUAL_KINDS.map((x) => ({ value: x, label: KIND_LABEL[x] }))}
          hint={KIND_HINT[k]}
        />
        <DateField label="Date" value={v.date} onChange={(d) => set("date", d)} required />

        <Input
          label="Title"
          value={v.title}
          onChange={(e) => set("title", e.target.value)}
          placeholder={titlePlaceholder[k]}
          maxLength={160}
          optional
          containerClassName="md:col-span-2"
        />

        <Input
          label={k === "cod_settlement" ? "Cash collected by courier (৳)" : "Amount (৳)"}
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          required
          value={v.amount}
          onChange={(e) => set("amount", e.target.value)}
        />

        {k === "cod_settlement" ? (
          <Input
            label="Courier charge deducted (৳)"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={v.fee}
            onChange={(e) => set("fee", e.target.value)}
            hint={amount > 0 ? `You receive ${formatTaka(Math.max(0, amount - fee))}. The charge is recorded as a courier expense.` : undefined}
          />
        ) : null}

        {k === "expense" ? (
          <Select label="Category" required value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)} placeholder="Choose a category" options={groupedExpenseOpts} />
        ) : null}
        {k === "tax_payment" ? (
          <Select label="Paid for" required value={v.categoryId} onChange={(e) => set("categoryId", e.target.value)} placeholder="Choose what it was for" options={taxOpts} />
        ) : null}
        {k === "tax_payment" && taxTarget?.needsYear ? (
          <Select
            label="Tax year"
            required
            value={v.taxYear || taxYears[0] || ""}
            onChange={(e) => set("taxYear", e.target.value)}
            options={taxYears.map((y) => ({ value: y, label: y.replace("-", "–") }))}
            hint="The income year this payment counts towards."
          />
        ) : null}
        {k === "supplier_payment" ? (
          <Select
            label="Supplier"
            value={v.supplierId}
            onChange={(e) => set("supplierId", e.target.value)}
            placeholder="Choose a supplier"
            options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
          />
        ) : null}

        {["expense", "supplier_payment", "tax_payment", "owner_withdrawal", "transfer"].includes(k) ? (
          <Select
            label={k === "transfer" ? "From account" : "Paid from"}
            required
            value={v.fromAccountId}
            onChange={(e) => set("fromAccountId", e.target.value)}
            placeholder="Choose an account"
            options={[
              ...moneyOpts,
              ...(k === "expense" ? [{ value: UNPAID, label: "Not paid yet (owe it)" }] : []),
              ...(k === "expense" || k === "supplier_payment" || k === "tax_payment"
                ? [{ value: OWNER_PAID, label: "Paid personally by owner (adds to capital)" }]
                : []),
            ]}
          />
        ) : null}

        {["owner_capital", "other_income", "transfer", "cod_settlement"].includes(k) ? (
          <Select
            label={k === "transfer" ? "To account" : k === "cod_settlement" ? "Deposited to" : "Received into"}
            required
            value={v.toAccountId}
            onChange={(e) => set("toAccountId", e.target.value)}
            placeholder="Choose an account"
            options={moneyOpts.filter((o) => k !== "transfer" || o.value !== v.fromAccountId)}
          />
        ) : null}

        {k === "cod_settlement" ? (
          <Select
            label="Courier"
            value={v.counterparty}
            onChange={(e) => set("counterparty", e.target.value)}
            placeholder="Choose a courier"
            options={COURIERS.map((c) => ({ value: c, label: c }))}
          />
        ) : null}
        {k === "expense" || k === "other_income" || k === "tax_payment" ? (
          <Input
            label={k === "other_income" ? "Received from" : k === "tax_payment" ? "Paid to" : "Vendor"}
            optional
            value={v.counterparty}
            onChange={(e) => set("counterparty", e.target.value)}
            maxLength={120}
            placeholder={k === "tax_payment" ? "e.g. NBR, City Corporation" : "e.g. Meta, Bata Packaging"}
          />
        ) : null}

        {(k === "expense" || k === "cod_settlement") && campaigns.length ? (
          <Select
            label="Campaign"
            value={v.campaignId}
            onChange={(e) => set("campaignId", e.target.value)}
            options={[{ value: "", label: "Not linked to a campaign" }, ...campaigns.map((c) => ({ value: c.id, label: `${c.code} · ${c.name}` }))]}
            hint="Counts this cost in the campaign's profitability."
          />
        ) : null}

        <Input label="Reference" optional value={v.reference} onChange={(e) => set("reference", e.target.value)} maxLength={80} placeholder="Invoice, TrxID or cheque number" />

        <Textarea label="Notes" value={v.notes} onChange={(e) => set("notes", e.target.value)} maxLength={2000} rows={3} containerClassName="md:col-span-2" />

        <div className="flex flex-col gap-[var(--spacing-md)] md:col-span-2">
          <span className="text-[length:var(--text-md)] font-medium leading-[var(--leading-md)] text-[var(--color-text-primary)]">
            Receipt or invoice <span className="font-normal text-[var(--color-text-tertiary)]">(optional)</span>
          </span>
          {v.attachmentPath ? (
            <div className="flex items-center justify-between gap-[var(--spacing-md)] rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)]">
              <span className="truncate text-[var(--color-text-primary)]">{v.attachmentName || v.attachmentPath.split("/").pop()}</span>
              <Button type="button" size="xsmall" variant="tertiary" onClick={() => setV((p) => ({ ...p, attachmentPath: "", attachmentName: "" }))}>
                <Trash size={16} color="currentColor" />
                Remove
              </Button>
            </div>
          ) : (
            <label className="flex h-12 cursor-pointer items-center justify-center gap-[var(--spacing-md)] rounded-[var(--radius-full)] border border-dashed border-[var(--color-border-strong)] text-[length:var(--text-sm)] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-secondary)]">
              <DocumentUpload size={18} color="currentColor" />
              {uploading ? "Uploading…" : "Upload a photo or PDF (up to 10 MB)"}
              <input
                type="file"
                className="sr-only"
                accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"
                disabled={uploading}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) upload(f);
                  e.target.value = "";
                }}
              />
            </label>
          )}
          <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Stored privately. Only the owner can open it.</span>
        </div>
      </div>

      <DrawerFooter
        inline={
          <div className="flex flex-wrap items-center justify-end gap-[var(--spacing-md)] border-t border-[var(--color-border-subtle)] pt-[var(--spacing-xl)]">
            {actions}
          </div>
        }
      >
        {actions}
      </DrawerFooter>
    </form>
  );
}

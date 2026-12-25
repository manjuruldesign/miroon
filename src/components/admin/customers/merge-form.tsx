"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock } from "@/lib/iconsax";
import { Button } from "@/components/ui/button";
import { dismissDuplicate, mergeCustomers } from "@/lib/customers/actions";
import { ConfirmDialog } from "@/components/admin/customers/customer-panels";
import { cn } from "@/lib/cn";

export interface MergeSide {
  id: string;
  code: string;
  name: string;
  phone: string | null;
  altPhone: string | null;
  email: string | null;
  meta: string;
  isWebsite: boolean;
  orders: number;
  netSpent: number;
  addresses: string[];
  notes: number;
}

type Field = "full_name" | "phone" | "alt_phone" | "email";
const FIELDS: { key: Field; label: string; get: (s: MergeSide) => string | null }[] = [
  { key: "full_name", label: "Name", get: (s) => s.name },
  { key: "phone", label: "Mobile", get: (s) => s.phone },
  { key: "alt_phone", label: "Alternate", get: (s) => s.altPhone },
  { key: "email", label: "Email", get: (s) => s.email },
];

const bdt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;

export function MergeForm({ left, right }: { left: MergeSide; right: MergeSide }) {
  const router = useRouter();
  // The website account must stay the main record (its id is the customer's login).
  const [mainId, setMainId] = React.useState(right.isWebsite && !left.isWebsite ? right.id : left.id);
  const main = mainId === left.id ? left : right;
  const other = mainId === left.id ? right : left;
  const [keep, setKeep] = React.useState<Record<Field, "main" | "other">>({ full_name: "main", phone: "main", alt_phone: "main", email: "main" });
  const [confirm, setConfirm] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();
  const bothWebsite = left.isWebsite && right.isWebsite;

  const pick = (side: MergeSide, field: Field) => {
    const isMain = side.id === main.id;
    setKeep((k) => ({ ...k, [field]: isMain ? "main" : "other" }));
  };
  const chosen = (side: MergeSide, field: Field) => (side.id === main.id ? keep[field] === "main" : keep[field] === "other");

  function merge() {
    start(async () => {
      setError(null);
      const res = await mergeCustomers(main.id, other.id, keep);
      if (!res.success) {
        setConfirm(false);
        setError(res.error);
        return;
      }
      router.push(`/admin/customers/${main.id}?saved=1`);
      router.refresh();
    });
  }
  function notSame() {
    start(async () => {
      const res = await dismissDuplicate(left.id, right.id);
      if (!res.success) setError(res.error);
      else {
        router.push("/admin/customers/duplicates");
        router.refresh();
      }
    });
  }

  const card = (side: MergeSide) => (
    <section className="flex flex-col gap-[var(--spacing-md)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[length:var(--text-md)] font-medium">{side.code} · {side.name}</h2>
          <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{side.meta}</p>
        </div>
        {side.id === main.id ? (
          <span className="rounded-full bg-[var(--color-brand-50)] px-2 py-0.5 text-[length:var(--text-xs)] font-medium text-[var(--color-brand-600)]">Main record</span>
        ) : (
          <button
            type="button"
            disabled={main.isWebsite && !side.isWebsite}
            onClick={() => { setMainId(side.id); setKeep({ full_name: "main", phone: "main", alt_phone: "main", email: "main" }); }}
            className="text-[length:var(--text-xs)] font-medium text-[var(--color-brand-text)] hover:underline disabled:cursor-not-allowed disabled:text-[var(--color-text-disabled)] disabled:no-underline"
          >
            Make main
          </button>
        )}
      </div>
      {FIELDS.map((f) => {
        const value = f.get(side);
        const on = chosen(side, f.key);
        return (
          <label
            key={f.key}
            className={cn(
              "flex cursor-pointer items-center gap-3 rounded-[var(--radius-2xl)] border p-3",
              on ? "border-[var(--color-brand-300)] bg-[var(--color-brand-50)]" : "border-[var(--color-border-default)]"
            )}
          >
            <input type="radio" name={f.key} checked={on} onChange={() => pick(side, f.key)} className="accent-[var(--color-brand-bg)]" />
            <span className="flex flex-col">
              <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{f.label}</span>
              <span className="text-[length:var(--text-sm)] font-medium">{value ?? "—"}</span>
            </span>
          </label>
        );
      })}
    </section>
  );

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <Link href="/admin/customers/duplicates" className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline">← Back to duplicates</Link>
          <h1 className="mt-1 text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)]">Compare {left.name} and {right.name}</h1>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Choose which details to keep. Orders, addresses and notes from both are combined.</p>
        </div>
        <div className="flex gap-[var(--spacing-md)]">
          <Button type="button" variant="secondary" disabled={pending} onClick={notSame}>Not the same person</Button>
          <Button type="button" disabled={pending || bothWebsite} onClick={() => setConfirm(true)}>Merge records</Button>
        </div>
      </div>

      {error && <p role="alert" className="rounded-[var(--radius-2xl)] bg-[var(--color-error-50)] px-4 py-3 text-[length:var(--text-sm)] text-[var(--color-error-600)]">{error}</p>}
      {bothWebsite && (
        <p className="rounded-[var(--radius-2xl)] bg-[var(--color-warning-50)] px-4 py-3 text-[length:var(--text-sm)] text-[var(--color-warning-800)]">
          Both are website accounts with their own logins, so they can&apos;t be merged here. Mark them as not the same person, or ask the customer which account to keep.
        </p>
      )}

      <div className="grid grid-cols-1 gap-[var(--spacing-md)] lg:grid-cols-[1fr_1fr_340px]">
        {card(left)}
        {card(right)}
        <section className="flex h-fit flex-col gap-[var(--spacing-md)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]">
          <h2 className="text-[length:var(--text-md)] font-medium">After merging</h2>
          <dl className="flex flex-col gap-2 text-[length:var(--text-sm)]">
            <div className="flex justify-between gap-2"><dt className="text-[var(--color-text-secondary)]">Main record</dt><dd className="text-right font-medium">{main.code} · {keep.full_name === "main" ? main.name : other.name}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--color-text-secondary)]">Net spent</dt><dd className="text-right font-medium">{bdt(main.netSpent)} + {bdt(other.netSpent)} = {bdt(main.netSpent + other.netSpent)}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--color-text-secondary)]">Orders</dt><dd className="text-right font-medium">{main.orders} + {other.orders} = {main.orders + other.orders}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--color-text-secondary)]">Addresses</dt><dd className="text-right font-medium">{main.addresses.length + other.addresses.length}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--color-text-secondary)]">Notes</dt><dd className="text-right font-medium">{main.notes + other.notes}</dd></div>
            <div className="flex justify-between gap-2"><dt className="text-[var(--color-text-secondary)]">Other record</dt><dd className="text-right font-medium">Closed as “Merged into {main.code}”</dd></div>
          </dl>
          <p className="flex gap-2 rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] p-3 text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
            <Lock size={16} color="currentColor" className="shrink-0" />
            Logged on both records. The merged record&apos;s link redirects to the main one. Each order keeps its original delivery details.
          </p>
        </section>
      </div>

      {confirm && (
        <ConfirmDialog
          title={`Merge into ${main.code}?`}
          confirmLabel="Merge records"
          pending={pending}
          onConfirm={merge}
          onClose={() => setConfirm(false)}
        >
          <p>
            {other.name} ({other.code}) will be closed and its {other.orders} order{other.orders === 1 ? "" : "s"}, addresses and notes moved to{" "}
            {main.name} ({main.code}). This can&apos;t be undone from here.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}

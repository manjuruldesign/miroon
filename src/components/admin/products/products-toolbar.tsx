"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/select";
import { SearchNormal1 } from "@/lib/iconsax";

/** Search + status dropdown for a category's product list (same pattern as Orders). */
export function ProductsToolbar({
  category,
  q,
  status,
  placeholder,
  statusOptions,
}: {
  category: string;
  q: string;
  status: string;
  placeholder: string;
  statusOptions: { value: string; label: string }[];
}) {
  const router = useRouter();
  const [text, setText] = React.useState(q);
  const [, start] = React.useTransition();

  const go = (next: { q?: string; status?: string }) => {
    const p = new URLSearchParams({ category });
    const nq = next.q ?? q;
    const ns = next.status ?? status;
    if (nq) p.set("q", nq);
    if (ns && ns !== "all") p.set("status", ns);
    start(() => router.push(`/admin/products?${p.toString()}`, { scroll: false }));
  };

  return (
    <div className="flex flex-wrap items-center gap-[var(--spacing-md)] p-[var(--spacing-xl)]">
      <form
        role="search"
        className="min-w-[220px] flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          go({ q: text.trim() });
        }}
      >
        <label className="flex h-[var(--control-height)] items-center gap-2 rounded-full border border-[var(--color-border-default)] px-4 focus-within:border-[var(--color-brand-500)]">
          <SearchNormal1 size={16} color="currentColor" className="text-[var(--color-text-tertiary)]" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={placeholder}
            aria-label="Search products"
            className="w-full bg-transparent text-[length:var(--text-sm)] outline-none"
          />
        </label>
      </form>
      <Select aria-label="Product status" value={status} onChange={(e) => go({ status: e.target.value })} options={statusOptions} containerClassName="w-[200px]" />
    </div>
  );
}

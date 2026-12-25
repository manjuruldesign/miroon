"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { DateField } from "@/components/ui/date-picker";
import { Filter, SearchNormal1 } from "@/lib/iconsax";
import { cn } from "@/lib/cn";

export interface OrdersQuery {
  tab: string;
  q: string;
  from: string;
  to: string;
  payment: string;
  channel: string;
  sort: string;
}

type Opt = { value: string; label: string };

const DEFAULTS: OrdersQuery = { tab: "all", q: "", from: "", to: "", payment: "all", channel: "all", sort: "newest" };

function toHref(q: OrdersQuery) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v && v !== DEFAULTS[k as keyof OrdersQuery]) p.set(k, v);
  const s = p.toString();
  return `/admin/orders${s ? `?${s}` : ""}`;
}

/**
 * Orders toolbar: search, a status dropdown (replaces the tabs) and a Filter button.
 * Dates, payment, channel and sort live in the filter panel and apply together.
 */
export function OrdersToolbar({
  current,
  statusOptions,
  paymentOptions,
  channelOptions,
  sortOptions,
}: {
  current: OrdersQuery;
  statusOptions: Opt[];
  paymentOptions: Opt[];
  channelOptions: Opt[];
  sortOptions: Opt[];
}) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const go = (patch: Partial<OrdersQuery>) => start(() => router.push(toHref({ ...current, ...patch })));

  const [q, setQ] = React.useState(current.q);
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(current);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const panelId = React.useId();

  const activeCount = [current.from, current.to, current.payment !== "all", current.channel !== "all", current.sort !== "newest"].filter(Boolean).length;

  const openPanel = () => {
    setDraft(current);
    setOpen(true);
  };

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const dateError = draft.from && draft.to && draft.to < draft.from ? "The end date is before the start date." : undefined;

  return (
    <div className="flex flex-wrap items-center gap-[var(--spacing-md)] p-[var(--spacing-xl)]">
      <form
        role="search"
        className="min-w-[220px] flex-1"
        onSubmit={(e) => {
          e.preventDefault();
          go({ q: q.trim() });
        }}
      >
        <label className="flex h-12 items-center gap-2 rounded-full border border-[var(--color-border-default)] px-4 focus-within:border-[var(--color-brand-500)]">
          <SearchNormal1 size={16} color="currentColor" className="text-[var(--color-text-tertiary)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Order ID, customer or phone"
            aria-label="Search orders"
            className="w-full bg-transparent text-[length:var(--text-sm)] outline-none"
          />
        </label>
      </form>

      <Select
        aria-label="Order status"
        value={current.tab}
        onChange={(e) => go({ tab: e.target.value })}
        options={statusOptions}
        containerClassName="w-[220px]"
      />

      <div ref={rootRef} className="relative">
        <Button
          type="button"
          variant="secondary"
          size="small"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => (open ? setOpen(false) : openPanel())}
          className={cn(activeCount > 0 && "border-[var(--color-brand-500)] text-[var(--color-brand-text)]")}
        >
          <Filter size={18} color="currentColor" />
          Filter
          {activeCount > 0 ? (
            <span className="flex size-5 items-center justify-center rounded-full bg-[var(--color-brand-bg)] text-[length:var(--text-xs)] text-[var(--color-brand-on-brand)]">{activeCount}</span>
          ) : null}
        </Button>

        {open ? (
          <div
            id={panelId}
            role="dialog"
            aria-label="Filter orders"
            className="absolute right-0 top-full z-30 mt-[var(--spacing-sm)] flex w-[min(380px,calc(100vw-48px))] flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)] shadow-[var(--shadow-lg)]"
          >
            <p className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">Filter orders</p>
            <div className="grid grid-cols-2 gap-[var(--spacing-md)]">
              <DateField label="From" value={draft.from} onChange={(v) => setDraft((d) => ({ ...d, from: v }))} clearable size="sm" />
              <DateField label="To" value={draft.to} onChange={(v) => setDraft((d) => ({ ...d, to: v }))} min={draft.from || undefined} clearable size="sm" error={dateError} />
            </div>
            <Select label="Payment" value={draft.payment} onChange={(e) => setDraft((d) => ({ ...d, payment: e.target.value }))} options={paymentOptions} />
            <Select label="Channel" value={draft.channel} onChange={(e) => setDraft((d) => ({ ...d, channel: e.target.value }))} options={channelOptions} />
            <Select label="Sort by" value={draft.sort} onChange={(e) => setDraft((d) => ({ ...d, sort: e.target.value }))} options={sortOptions} />
            <div className="flex items-center justify-between gap-[var(--spacing-md)] border-t border-[var(--color-border-default)] pt-[var(--spacing-lg)]">
              <button
                type="button"
                className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline disabled:opacity-40"
                disabled={pending}
                onClick={() => {
                  setOpen(false);
                  go({ from: "", to: "", payment: "all", channel: "all", sort: "newest" });
                }}
              >
                Clear filters
              </button>
              <Button
                type="button"
                size="small"
                disabled={pending || Boolean(dateError)}
                onClick={() => {
                  setOpen(false);
                  go({ from: draft.from, to: draft.to, payment: draft.payment, channel: draft.channel, sort: draft.sort });
                }}
              >
                Apply
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { DateField } from "@/components/ui/date-picker";
import { Filter, SearchNormal1 } from "@/lib/iconsax";
import { cn } from "@/lib/cn";

type Opt = { value: string; label: string };

/** A field in the Filter panel. Date fields named `from`/`to` render side by side. */
export type ListFilterField =
  | { key: string; label: string; type: "select"; options: Opt[]; defaultValue: string }
  | { key: string; label: string; type: "date"; defaultValue?: "" };

/**
 * Admin list toolbar (the Orders pattern): search, a status dropdown that applies at once,
 * and a Filter button whose panel applies its fields together. State lives in the URL.
 */
export function ListToolbar({
  basePath,
  params,
  searchPlaceholder,
  statusKey = "status",
  statusOptions,
  filters,
}: {
  basePath: string;
  /** Current URL params (already defaulted). */
  params: Record<string, string>;
  searchPlaceholder: string;
  statusKey?: string;
  statusOptions: Opt[];
  filters: ListFilterField[];
}) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const defaults = React.useMemo(() => {
    const d: Record<string, string> = { q: "", [statusKey]: "all" };
    for (const f of filters) d[f.key] = f.defaultValue ?? "";
    return d;
  }, [filters, statusKey]);

  const go = (patch: Record<string, string>) => {
    const next = { ...params, ...patch };
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries(next)) if (k !== "page" && v && v !== defaults[k]) p.set(k, v);
    const s = p.toString();
    start(() => router.push(`${basePath}${s ? `?${s}` : ""}`, { scroll: false }));
  };

  const [q, setQ] = React.useState(params.q ?? "");
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(params);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const panelId = React.useId();
  const activeCount = filters.filter((f) => (params[f.key] ?? "") !== (f.defaultValue ?? "")).length;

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
  const dates = filters.filter((f) => f.type === "date");
  const selects = filters.filter((f): f is Extract<ListFilterField, { type: "select" }> => f.type === "select");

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
        <label className="flex h-[var(--control-height)] items-center gap-2 rounded-full border border-[var(--color-border-default)] px-4 focus-within:border-[var(--color-brand-500)]">
          <SearchNormal1 size={16} color="currentColor" className="text-[var(--color-text-tertiary)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="w-full bg-transparent text-[length:var(--text-sm)] outline-none"
          />
        </label>
      </form>

      <Select aria-label="Status" value={params[statusKey] ?? "all"} onChange={(e) => go({ [statusKey]: e.target.value })} options={statusOptions} containerClassName="w-[220px]" />

      <div ref={rootRef} className="relative">
        <Button
          type="button"
          variant="secondary"
          size="small"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => {
            if (open) return setOpen(false);
            setDraft(params);
            setOpen(true);
          }}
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
            aria-label="Filters"
            className="absolute right-0 top-full z-30 mt-[var(--spacing-sm)] flex w-[min(380px,calc(100vw-48px))] flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)] shadow-[var(--shadow-lg)]"
          >
            <p className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">Filters</p>
            {dates.length ? (
              <div className="grid grid-cols-2 gap-[var(--spacing-md)]">
                {dates.map((f) => (
                  <DateField
                    key={f.key}
                    label={f.label}
                    value={draft[f.key] ?? ""}
                    onChange={(v) => setDraft((d) => ({ ...d, [f.key]: v }))}
                    min={f.key === "to" ? draft.from || undefined : undefined}
                    clearable
                    size="sm"
                    error={f.key === "to" ? dateError : undefined}
                  />
                ))}
              </div>
            ) : null}
            {selects.map((f) => (
              <Select key={f.key} label={f.label} value={draft[f.key] ?? f.defaultValue} onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))} options={f.options} />
            ))}
            <div className="flex items-center justify-between gap-[var(--spacing-md)] border-t border-[var(--color-border-default)] pt-[var(--spacing-lg)]">
              <button
                type="button"
                className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline disabled:opacity-40"
                disabled={pending}
                onClick={() => {
                  setOpen(false);
                  go(Object.fromEntries(filters.map((f) => [f.key, f.defaultValue ?? ""])));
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
                  go(Object.fromEntries(filters.map((f) => [f.key, draft[f.key] ?? f.defaultValue ?? ""])));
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

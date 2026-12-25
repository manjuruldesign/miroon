"use client";

import { cn } from "@/lib/cn";
import type { DateRangeKey } from "@/lib/dashboard/format";

const OPTIONS: { key: DateRangeKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
];

export function DateRangeSwitch({
  value,
  onChange,
}: {
  value: DateRangeKey;
  onChange: (value: DateRangeKey) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Date range"
      className="inline-flex items-center gap-[var(--spacing-xxs)] rounded-[var(--radius-full)] bg-[var(--color-bg-primary)] p-[2px]"
    >
      {OPTIONS.map((opt) => (
        <button
          key={opt.key}
          type="button"
          role="tab"
          aria-selected={value === opt.key}
          onClick={() => onChange(opt.key)}
          className={cn(
            "rounded-[var(--radius-full)] px-[var(--spacing-xl)] py-[10px] text-[length:var(--text-sm)] tracking-[-0.1px] transition-colors",
            value === opt.key
              ? "font-normal text-[var(--color-text-secondary)] shadow-[var(--shadow-xs)]"
              : "font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]"
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

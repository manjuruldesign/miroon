"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { formatTaka } from "@/lib/finance/types";

export interface PairPoint {
  label: string;
  a: number;
  b: number;
  /** Extra lines shown in the tooltip, e.g. net profit. */
  extra?: { label: string; value: number; pct?: boolean }[];
}

/**
 * Paired bars over time (revenue vs expenses, inflow vs outflow).
 * Same visual language as the Overview sales trend: brand bars, neutral partner, dark tooltip.
 */
export function PairBarChart({
  points,
  aLabel,
  bLabel,
  emptyText,
}: {
  points: PairPoint[];
  aLabel: string;
  bLabel: string;
  emptyText: string;
}) {
  const [hovered, setHovered] = React.useState<number | null>(null);
  const max = Math.max(0, ...points.flatMap((p) => [p.a, p.b]));
  const min = Math.min(0, ...points.flatMap((p) => [p.a, p.b]));
  const range = Math.max(1, max - min);
  const zero = (-min / range) * 100; // % from bottom where the zero line sits
  const bar = (v: number) =>
    v === 0
      ? { bottom: `${zero}%`, height: "0%" }
      : v > 0
        ? { bottom: `${zero}%`, height: `${Math.max(1, (v / range) * 100)}%` }
        : { bottom: `${zero - Math.max(1, (-v / range) * 100)}%`, height: `${Math.max(1, (-v / range) * 100)}%` };
  const stride = points.length > 14 ? Math.ceil(points.length / 10) : 1;
  const empty = points.every((p) => p.a === 0 && p.b === 0);

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <div className="flex flex-wrap gap-[var(--spacing-xl)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
        <span className="inline-flex items-center gap-[var(--spacing-xs)]">
          <span className="size-2.5 rounded-[var(--radius-full)] bg-[var(--color-brand-bg)]" aria-hidden />
          {aLabel}
        </span>
        <span className="inline-flex items-center gap-[var(--spacing-xs)]">
          <span className="size-2.5 rounded-[var(--radius-full)] bg-[var(--color-border-strong)]" aria-hidden />
          {bLabel}
        </span>
      </div>
      {empty ? (
        <p className="py-[var(--spacing-5xl)] text-center text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">{emptyText}</p>
      ) : (
        <div className="relative">
          <div className="relative flex h-56 items-end gap-1.5 border-b border-[var(--color-border-subtle)]" role="list">
            {min < 0 ? (
              <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[var(--color-border-default)]" style={{ bottom: `${zero}%` }} aria-hidden />
            ) : null}
            {points.map((p, i) => (
              <div
                key={i}
                role="listitem"
                tabIndex={0}
                aria-label={`${p.label}: ${aLabel} ${formatTaka(p.a)}, ${bLabel} ${formatTaka(p.b)}`}
                className="group relative flex h-full flex-1 items-end gap-[2px] outline-none"
                onMouseEnter={() => setHovered(i)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() => setHovered(i)}
                onBlur={() => setHovered(null)}
              >
                <div className="relative h-full w-1/2">
                  <div
                    className={cn("absolute inset-x-0 rounded-[var(--radius-xs)] bg-[var(--color-brand-bg)] transition-opacity", hovered !== null && hovered !== i && "opacity-50")}
                    style={bar(p.a)}
                  />
                </div>
                <div className="relative h-full w-1/2">
                  <div
                    className={cn("absolute inset-x-0 rounded-[var(--radius-xs)] bg-[var(--color-border-strong)] transition-opacity", hovered !== null && hovered !== i && "opacity-50")}
                    style={bar(p.b)}
                  />
                </div>
                {hovered === i ? (
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--color-neutral-900)] px-[var(--spacing-md)] py-[var(--spacing-xs)] text-[length:var(--text-xs)] leading-[var(--leading-xs)] text-[var(--color-neutral-0)] shadow-[var(--shadow-md)]">
                    <p className="font-medium">{p.label}</p>
                    <p>
                      {aLabel}: {formatTaka(p.a)}
                    </p>
                    <p>
                      {bLabel}: {formatTaka(p.b)}
                    </p>
                    {p.extra?.map((x) => (
                      <p key={x.label}>
                        {x.label}: {x.pct ? `${x.value.toFixed(1)}%` : formatTaka(x.value)}
                      </p>
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
          <div className="mt-[var(--spacing-md)] flex gap-1.5" aria-hidden>
            {points.map((p, i) => (
              <div key={i} className="flex-1 truncate text-center text-[length:var(--text-xxs)] text-[var(--color-text-tertiary)]">
                {i % stride === 0 ? p.label : ""}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Ranked horizontal bars with share of total. */
export function ShareBars({
  rows,
  emptyText,
}: {
  rows: { label: string; amount: number; href?: string; note?: string }[];
  emptyText: string;
}) {
  const total = rows.reduce((s, r) => s + Math.max(0, r.amount), 0);
  if (rows.length === 0 || total === 0)
    return <p className="py-[var(--spacing-3xl)] text-center text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">{emptyText}</p>;
  return (
    <ul className="flex flex-col gap-[var(--spacing-lg)]">
      {rows.map((r) => {
        const share = (Math.max(0, r.amount) / total) * 100;
        const inner = (
          <>
            <div className="flex items-baseline justify-between gap-[var(--spacing-md)] text-[length:var(--text-sm)]">
              <span className="truncate text-[var(--color-text-primary)]">
                {r.label}
                {r.note ? <span className="ml-[var(--spacing-xs)] text-[var(--color-text-tertiary)]">{r.note}</span> : null}
              </span>
              <span className="shrink-0 tabular-nums text-[var(--color-text-secondary)]">
                {formatTaka(r.amount)} <span className="text-[var(--color-text-tertiary)]">· {share.toFixed(0)}%</span>
              </span>
            </div>
            <div className="mt-[var(--spacing-xs)] h-2 overflow-hidden rounded-[var(--radius-full)] bg-[var(--color-bg-tertiary)]">
              <div className="h-full rounded-[var(--radius-full)] bg-[var(--color-brand-bg-subtle)]" style={{ width: `${share}%` }} />
            </div>
          </>
        );
        return (
          <li key={r.label}>
            {r.href ? (
              <a href={r.href} className="block rounded-[var(--radius-md)] hover:opacity-80">
                {inner}
              </a>
            ) : (
              inner
            )}
          </li>
        );
      })}
    </ul>
  );
}

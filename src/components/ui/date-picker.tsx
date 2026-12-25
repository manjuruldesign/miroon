"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { ArrowRight, Calendar, CloseCircle, InfoCircle } from "@/lib/iconsax";

/**
 * MIROON date picker — Figma "Date picker" (4547:148948).
 *
 * - `DatePickerPanel`: the calendar popover (month header, 7-column grid, Cancel / Apply).
 * - `DateField`: a Select-style field that opens the panel. Value is "YYYY-MM-DD" or "".
 *   Pass `name` to submit it with a plain <form method="get">.
 * - `DateTimeField`: DateField + time, for schedules. Value is an ISO string or null.
 *
 * Behaviour per the Figma dev handoff: nothing is saved until Apply; closes on Apply,
 * Cancel, Esc or click outside; arrows move by day/week, PageUp/PageDown change month,
 * Enter selects. Weeks start on Monday. The dot marks today.
 */

/* ---------- date helpers (local calendar dates, no time zone drift) ---------- */

export type YMD = string; // "2026-08-11"

const pad = (n: number) => String(n).padStart(2, "0");
export const toYMD = (d: Date): YMD => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const parseYMD = (v: string | null | undefined): Date | null => {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const [y, m, d] = v.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.getMonth() === m - 1 ? date : null;
};
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d: Date, n: number) => {
  const target = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last));
};
const sameDay = (a: Date | null, b: Date | null) => !!a && !!b && toYMD(a) === toYMD(b);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = [
  { short: "M", long: "Monday" },
  { short: "T", long: "Tuesday" },
  { short: "W", long: "Wednesday" },
  { short: "T", long: "Thursday" },
  { short: "F", long: "Friday" },
  { short: "S", long: "Saturday" },
  { short: "S", long: "Sunday" },
];
/** "11 Aug 2026" */
export const formatDate = (v: string | null | undefined) => {
  const d = parseYMD(v);
  return d ? `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` : "";
};

/** 6 rows × 7 days covering the month, starting on Monday. */
function monthGrid(month: Date): Date[] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7; // Monday = 0
  const start = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

/* ---------- Figma icons (arrow-left/right-01-sharp, dot) ---------- */

function Chevron({ dir }: { dir: "left" | "right" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden className="shrink-0 text-[var(--color-text-primary,#181b25)]">
      <path d={dir === "left" ? "M15 6L9 12L15 18" : "M9 6L15 12L9 18"} stroke="currentColor" strokeWidth="1.5" strokeMiterlimit="16" />
    </svg>
  );
}

/* ---------- Panel ---------- */

export interface DatePickerPanelProps {
  value: YMD | "";
  min?: YMD;
  max?: YMD;
  onApply: (value: YMD) => void;
  onCancel: () => void;
  className?: string;
  /** Accessible name for the dialog, e.g. "Purchase date". */
  label?: string;
}

export function DatePickerPanel({ value, min, max, onApply, onCancel, className, label = "Choose a date" }: DatePickerPanelProps) {
  const today = React.useMemo(() => new Date(new Date().setHours(0, 0, 0, 0)), []);
  const minD = parseYMD(min);
  const maxD = parseYMD(max);
  const clamp = React.useCallback(
    (d: Date) => (minD && d < minD ? minD : maxD && d > maxD ? maxD : d),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [min, max]
  );
  const initial = parseYMD(value) ?? clamp(today);
  const [draft, setDraft] = React.useState<Date | null>(parseYMD(value));
  const [focus, setFocus] = React.useState<Date>(initial);
  const [month, setMonth] = React.useState<Date>(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const gridRef = React.useRef<HTMLDivElement>(null);
  const moved = React.useRef(false);

  const disabled = (d: Date) => (minD && d < minD) || (maxD && d > maxD) || false;
  const days = monthGrid(month);
  const titleId = React.useId();

  // Keep keyboard focus on the focused day after arrow navigation.
  React.useEffect(() => {
    if (!moved.current) return;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${toYMD(focus)}"]`)?.focus();
  }, [focus, month]);

  const moveFocus = (next: Date) => {
    moved.current = true;
    const n = clamp(next);
    setFocus(n);
    if (n.getMonth() !== month.getMonth() || n.getFullYear() !== month.getFullYear()) setMonth(new Date(n.getFullYear(), n.getMonth(), 1));
  };
  const changeMonth = (n: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + n, 1);
    setMonth(next);
    setFocus(clamp(addMonths(focus, n)));
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const map: Record<string, () => void> = {
      ArrowLeft: () => moveFocus(addDays(focus, -1)),
      ArrowRight: () => moveFocus(addDays(focus, 1)),
      ArrowUp: () => moveFocus(addDays(focus, -7)),
      ArrowDown: () => moveFocus(addDays(focus, 7)),
      PageUp: () => moveFocus(addMonths(focus, -1)),
      PageDown: () => moveFocus(addMonths(focus, 1)),
      Home: () => moveFocus(addDays(focus, -((focus.getDay() + 6) % 7))),
      End: () => moveFocus(addDays(focus, 6 - ((focus.getDay() + 6) % 7))),
    };
    if (map[e.key]) {
      e.preventDefault();
      map[e.key]();
    }
  };

  const prevDisabled = !!minD && new Date(month.getFullYear(), month.getMonth(), 0) < minD;
  const nextDisabled = !!maxD && new Date(month.getFullYear(), month.getMonth() + 1, 1) > maxD;

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onCancel();
        }
      }}
      className={cn(
        "flex w-[444px] max-w-[calc(100vw-32px)] flex-col overflow-hidden rounded-[20px] border border-[var(--color-border-secondary,#e9eaeb)] bg-[var(--color-bg-primary,#fff)]",
        "shadow-[0px_7px_15px_0px_rgba(24,24,27,0.08),0px_27px_27px_0px_rgba(24,24,27,0.07),0px_61px_37px_0px_rgba(24,24,27,0.04),0px_109px_44px_0px_rgba(24,24,27,0.01)]",
        className
      )}
    >
      <div className="flex w-full flex-col gap-2 p-4">
        {/* Month header */}
        <div className="flex w-full items-center rounded-2xl bg-[var(--color-bg-secondary,#f5f7fa)] p-1.5">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            disabled={prevDisabled}
            aria-label="Previous month"
            className="flex h-10 w-[52px] shrink-0 items-center justify-center rounded-xl bg-[var(--color-bg-primary,#fff)] drop-shadow-[0px_1px_0.25px_rgba(24,24,27,0.04)] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
          >
            <Chevron dir="left" />
          </button>
          <p id={titleId} aria-live="polite" className="min-w-0 flex-1 text-center text-[14px] font-semibold leading-5 tracking-[-0.21px] text-[var(--color-text-primary,#252b37)]">
            {MONTHS[month.getMonth()]}, {month.getFullYear()}
          </p>
          <button
            type="button"
            onClick={() => changeMonth(1)}
            disabled={nextDisabled}
            aria-label="Next month"
            className="flex h-10 w-[52px] shrink-0 items-center justify-center rounded-xl bg-[var(--color-bg-primary,#fff)] drop-shadow-[0px_1px_0.25px_rgba(24,24,27,0.04)] transition-opacity hover:opacity-80 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
          >
            <Chevron dir="right" />
          </button>
        </div>

        {/* Weekdays + days */}
        <div role="grid" aria-labelledby={titleId} ref={gridRef} onKeyDown={onGridKey} className="flex w-full flex-col">
          <div role="row" className="flex w-full">
            {WEEKDAYS.map((w, i) => (
              <div key={i} role="columnheader" aria-label={w.long} className="flex h-10 min-w-0 flex-1 items-center justify-center text-[12px] leading-[18px] tracking-[-0.18px] text-[var(--color-text-tertiary,#a4a7ae)]">
                {w.short}
              </div>
            ))}
          </div>
          {Array.from({ length: 6 }, (_, row) => (
            <div key={row} role="row" className="mt-2 flex w-full">
              {days.slice(row * 7, row * 7 + 7).map((d) => {
                const outside = d.getMonth() !== month.getMonth();
                const selected = sameDay(d, draft);
                const isToday = sameDay(d, today);
                const off = disabled(d);
                const isFocus = sameDay(d, focus);
                return (
                  <div key={toYMD(d)} role="gridcell" aria-selected={selected} className="min-w-0 flex-1">
                    <button
                      type="button"
                      data-day={toYMD(d)}
                      tabIndex={isFocus ? 0 : -1}
                      disabled={off}
                      aria-label={`${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}${isToday ? ", today" : ""}`}
                      aria-current={isToday ? "date" : undefined}
                      onClick={() => {
                        setDraft(d);
                        setFocus(d);
                        if (outside) setMonth(new Date(d.getFullYear(), d.getMonth(), 1));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setDraft(d);
                          if (e.key === "Enter" && sameDay(d, draft)) onApply(toYMD(d));
                        }
                      }}
                      className={cn(
                        "relative flex h-10 w-full items-center justify-center rounded-xl text-[14px] leading-5 tracking-[-0.21px] transition-colors",
                        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]",
                        selected
                          ? "bg-[var(--color-brand-bg,#89122e)] font-medium text-white"
                          : outside
                            ? "text-[var(--color-text-tertiary,#a4a7ae)] hover:bg-[var(--color-bg-secondary,#f5f7fa)]"
                            : "text-[var(--color-text-primary,#181b25)] hover:bg-[var(--color-bg-secondary,#f5f7fa)]",
                        off && "cursor-not-allowed text-[var(--color-text-disabled,#d0d5dd)] hover:bg-transparent"
                      )}
                    >
                      {d.getDate()}
                      {isToday && (
                        <span
                          aria-hidden
                          className={cn(
                            "absolute left-1/2 top-[31px] size-1 -translate-x-1/2 rounded-full",
                            selected ? "bg-white" : outside ? "bg-[var(--color-text-disabled,#d0d5dd)]" : "bg-[var(--color-brand-bg,#89122e)]"
                          )}
                        />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Footer actions */}
      <div className="flex w-full items-center justify-between border-t border-[var(--color-border-secondary,#e9eaeb)] px-4 py-3">
        <button
          type="button"
          onClick={onCancel}
          className="flex items-center justify-center rounded-full border border-[var(--color-neutral-200,#e1e4ea)] bg-white h-[var(--control-height)] whitespace-nowrap px-5 text-[16px] font-medium leading-6 tracking-[-0.1px] text-[var(--color-neutral-900,#181b25)] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] hover:bg-[var(--color-bg-secondary,#f5f7fa)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)]"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!draft}
          onClick={() => draft && onApply(toYMD(draft))}
          className="flex items-center justify-center gap-2 rounded-full bg-[var(--color-brand-bg,#89122e)] h-[var(--control-height)] whitespace-nowrap px-5 text-[16px] font-medium leading-6 tracking-[-0.1px] text-white shadow-[0px_2px_6px_0px_rgba(183,183,183,0.3),inset_0px_0px_6px_2px_rgba(0,0,0,0.04)] hover:bg-[var(--color-brand-bg-hover)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2"
        >
          Apply
          <ArrowRight size={20} color="currentColor" variant="Linear" />
        </button>
      </div>
    </div>
  );
}

/* ---------- Popover wrapper ---------- */

function usePopover() {
  const [open, setOpen] = React.useState(false);
  const [placement, setPlacement] = React.useState<{ up: boolean; right: boolean }>({ up: false, right: false });
  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const close = React.useCallback((refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  }, []);

  const show = () => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (r) {
      const panelH = 520;
      const panelW = Math.min(444, window.innerWidth - 32);
      setPlacement({
        up: r.bottom + panelH > window.innerHeight && r.top > panelH,
        right: r.left + panelW > window.innerWidth - 16,
      });
    }
    setOpen(true);
  };

  React.useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) close(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open, close]);

  // Move focus into the grid when the panel opens.
  React.useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      rootRef.current?.querySelector<HTMLButtonElement>('[role="grid"] button[tabindex="0"]')?.focus();
    }, 0);
    return () => clearTimeout(t);
  }, [open]);

  return { open, show, close, placement, rootRef, triggerRef };
}

/* ---------- DateField ---------- */

export interface DateFieldProps {
  label?: React.ReactNode;
  value: YMD | "";
  onChange?: (value: YMD | "") => void;
  /** Submits the value with a plain form (uncontrolled usage: pass defaultValue instead of value). */
  name?: string;
  min?: YMD;
  max?: YMD;
  placeholder?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  disabled?: boolean;
  /** Show a clear (×) button when a date is set. */
  clearable?: boolean;
  /** "md" matches Input/Select (pill, var(--control-height)); "sm" uses smaller text and padding. */
  size?: "md" | "sm";
  containerClassName?: string;
  triggerClassName?: string;
  id?: string;
  "aria-label"?: string;
}

export function DateField({
  label,
  value,
  onChange,
  name,
  min,
  max,
  placeholder = "Select date",
  error,
  hint,
  required,
  disabled,
  clearable,
  size = "md",
  containerClassName,
  triggerClassName,
  id,
  "aria-label": ariaLabel,
}: DateFieldProps) {
  const { open, show, close, placement, rootRef, triggerRef } = usePopover();
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;
  const message = error ?? hint;
  const text = formatDate(value);
  const labelText = typeof label === "string" ? label : ariaLabel;

  return (
    <div ref={rootRef} className={cn("relative flex w-full flex-col items-start gap-1.5", containerClassName)}>
      {label && (
        <label htmlFor={fieldId} className="w-full text-[length:var(--text-md)] font-medium leading-[var(--leading-md)] tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)]">
          {label}
          {required && <span className="sr-only"> (required)</span>}
        </label>
      )}
      {name && <input type="hidden" name={name} value={value} />}
      <div className="relative w-full">
        <button
          ref={triggerRef}
          id={fieldId}
          type="button"
          disabled={disabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-label={ariaLabel ? `${ariaLabel}${text ? `: ${text}` : ""}` : undefined}
          aria-describedby={message ? `${fieldId}-msg` : undefined}
          onClick={() => (open ? close(false) : show())}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && !open) {
              e.preventDefault();
              show();
            }
          }}
          className={cn(
            "flex w-full items-center gap-2 rounded-[var(--radius-full)] border bg-white text-left transition-shadow disabled:cursor-not-allowed disabled:opacity-50",
            size === "md" ? "h-[var(--control-height)] px-6 text-[length:var(--text-md)] leading-[var(--leading-md)]" : "h-[var(--control-height)] px-4 text-[length:var(--text-sm)]",
            error
              ? "border-[var(--color-error-300)] shadow-focus-error"
              : open
                ? "border-[var(--color-brand-500)] shadow-focus-brand"
                : "border-[var(--color-border-default)] focus-visible:border-[var(--color-brand-500)] focus-visible:shadow-focus-brand focus-visible:outline-none",
            clearable && value && "pr-12",
            triggerClassName
          )}
        >
          <span className={cn("min-w-0 flex-1 truncate", text ? "text-[var(--color-neutral-900)]" : "text-[var(--color-neutral-500)]")}>{text || placeholder}</span>
          {!(clearable && value) && <Calendar size={size === "md" ? 20 : 16} color="currentColor" className="shrink-0 text-[var(--color-neutral-500)]" />}
        </button>
        {clearable && value && !disabled && (
          <button
            type="button"
            aria-label={`Clear ${labelText ?? "date"}`}
            onClick={() => onChange?.("")}
            className={cn("absolute top-1/2 flex -translate-y-1/2 items-center justify-center rounded-full text-[var(--color-neutral-500)] hover:text-[var(--color-neutral-900)]", size === "md" ? "right-5" : "right-3")}
          >
            <CloseCircle size={size === "md" ? 20 : 16} color="currentColor" />
          </button>
        )}
      </div>
      {message && (
        <p id={`${fieldId}-msg`} className={cn("flex items-center gap-1 text-[length:var(--text-sm)]", error ? "text-[var(--color-error-500)]" : "text-[var(--color-text-tertiary)]")}>
          {error && <InfoCircle size={14} color="currentColor" />}
          {message}
        </p>
      )}
      {open && (
        <div className={cn("absolute z-[60]", placement.up ? "bottom-full mb-2" : "top-full mt-2", placement.right ? "right-0" : "left-0")}>
          <DatePickerPanel
            value={value}
            min={min}
            max={max}
            label={labelText ?? "Choose a date"}
            onCancel={() => close()}
            onApply={(v) => {
              onChange?.(v);
              close();
            }}
          />
        </div>
      )}
    </div>
  );
}

/** Uncontrolled DateField for server-rendered GET forms (filters). */
export function FormDateField({ defaultValue = "", ...props }: Omit<DateFieldProps, "value" | "onChange"> & { defaultValue?: string }) {
  const [value, setValue] = React.useState<YMD | "">(parseYMD(defaultValue) ? defaultValue : "");
  return <DateField {...props} value={value} onChange={setValue} />;
}

/* ---------- DateTimeField ---------- */

const isoToParts = (iso: string | null): { date: YMD | ""; time: string } => {
  if (!iso) return { date: "", time: "" };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: "", time: "" };
  return { date: toYMD(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` };
};
const partsToIso = (date: YMD | "", time: string): string | null => {
  const d = parseYMD(date);
  if (!d) return null;
  const [h, m] = (time || "00:00").split(":").map(Number);
  d.setHours(h || 0, m || 0, 0, 0);
  return d.toISOString();
};

export interface DateTimeFieldProps {
  label: string;
  /** ISO timestamp or null. Shown and edited in the browser's time zone (Asia/Dhaka for staff). */
  value: string | null;
  onChange: (iso: string | null) => void;
  hint?: string;
  error?: string;
  min?: YMD;
  defaultTime?: string;
}

export function DateTimeField({ label, value, onChange, hint, error, min, defaultTime = "00:00" }: DateTimeFieldProps) {
  const { date, time } = isoToParts(value);
  const timeId = React.useId();
  return (
    <div className="flex w-full flex-col gap-1.5">
      <div className="flex w-full items-end gap-2">
        <DateField
          label={label}
          value={date}
          min={min}
          clearable
          onChange={(d) => onChange(d ? partsToIso(d, time || defaultTime) : null)}
          containerClassName="min-w-0 flex-1"
        />
        <label htmlFor={timeId} className="sr-only">{`${label} time`}</label>
        <input
          id={timeId}
          type="time"
          value={time}
          disabled={!date}
          onChange={(e) => onChange(partsToIso(date, e.target.value))}
          className="h-[var(--control-height)] w-[124px] shrink-0 rounded-[var(--radius-full)] border border-[var(--color-border-default)] bg-white px-4 text-[length:var(--text-md)] text-[var(--color-neutral-900)] outline-none focus:border-[var(--color-brand-500)] focus:shadow-focus-brand disabled:cursor-not-allowed disabled:opacity-50"
        />
      </div>
      {(error ?? hint) && <p className={cn("text-[length:var(--text-sm)]", error ? "text-[var(--color-error-500)]" : "text-[var(--color-text-tertiary)]")}>{error ?? hint}</p>}
    </div>
  );
}

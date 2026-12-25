"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { Minus } from "@/lib/iconsax";
import { CheckIcon } from "@/components/ui/check-icon";

/**
 * MIROON Toggle (switch) — Figma 61:2495.
 *  - "md": 44px track, 22px knob · "sm": 32 × 20px track, 16px knob · 2px inner padding
 *  - Off: neutral-100 track, white knob with a grey Vuesax minus
 *  - On: brand-500 track, knob on the right with a brand check
 * Use for settings that take effect on their own (show/hide, enable/disable). For choices
 * submitted with a form, pass `name` and it posts "on" like a checkbox.
 */
export interface ToggleProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onChange" | "value"> {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: "md" | "sm";
  /** Visible label. Without one, pass aria-label. */
  label?: React.ReactNode;
  /** Optional helper line under the label. */
  description?: React.ReactNode;
  /** Form field name: renders a hidden input with "on" when checked. */
  name?: string;
}

export const Toggle = React.forwardRef<HTMLButtonElement, ToggleProps>(
  ({ checked, defaultChecked, onCheckedChange, size = "md", label, description, name, disabled, className, id, ...props }, ref) => {
    const [inner, setInner] = React.useState(Boolean(defaultChecked));
    const on = checked ?? inner;
    const generatedId = React.useId();
    const btnId = id ?? generatedId;
    const sm = size === "sm";

    const sw = (
      <button
        ref={ref}
        id={btnId}
        type="button"
        role="switch"
        aria-checked={on}
        disabled={disabled}
        onClick={() => {
          if (checked === undefined) setInner(!on);
          onCheckedChange?.(!on);
        }}
        className={cn(
          "relative inline-flex shrink-0 items-start overflow-clip rounded-[var(--radius-full)] p-[var(--spacing-xxs)] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-200)] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50",
          sm ? "h-5 w-8" : "h-[26px] w-11",
          on ? "bg-[var(--color-brand-500)]" : "bg-[var(--color-neutral-100)]",
          !label && className
        )}
        {...props}
      >
        <span
          aria-hidden
          className={cn(
            "flex items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-neutral-0,#fff)] shadow-[0px_1px_2px_0px_rgba(13,13,18,0.08)] transition-transform duration-150",
            sm ? "size-4" : "size-[22px]",
            on && (sm ? "translate-x-3" : "translate-x-[18px]")
          )}
        >
          {on ? (
            <CheckIcon size={sm ? 10 : 14} strokeWidth={2} className="text-[var(--color-brand-500)]" />
          ) : (
            <Minus size={sm ? 10 : 14} color="var(--color-neutral-400)" />
          )}
        </span>
      </button>
    );
    const hidden = name && on ? <input type="hidden" name={name} value="on" /> : null;

    if (!label) return hidden ? <>{sw}{hidden}</> : sw;
    return (
      <div className={cn("flex items-start justify-between gap-[var(--spacing-lg)]", className)}>
        <label htmlFor={btnId} className={cn("flex min-w-0 flex-col", disabled ? "cursor-not-allowed" : "cursor-pointer")}>
          <span className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{label}</span>
          {description ? <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{description}</span> : null}
        </label>
        {sw}
        {hidden}
      </div>
    );
  }
);
Toggle.displayName = "Toggle";

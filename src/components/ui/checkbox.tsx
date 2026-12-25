"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { Minus } from "@/lib/iconsax";
import { CheckIcon } from "@/components/ui/check-icon";

/**
 * MIROON Checkbox — Figma 53:3406.
 *  - Sizes: "md" 20px (6px radius), "sm" 16px (4px radius)
 *  - Unchecked: white, 1px neutral-200 border · hover: neutral-50 fill
 *  - Checked / indeterminate: brand-500 fill with a white Vuesax check / minus
 *  - Focus (keyboard): 2px ring (neutral-50, or brand-100 when on) + 1px inner line (neutral-200 / brand-600)
 *  - Disabled: neutral-50 fill, neutral-200 border, grey glyph
 * Works controlled (`checked`) or uncontrolled (`defaultChecked`); `indeterminate` shows the minus.
 */
export interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size" | "type"> {
  label?: React.ReactNode;
  size?: "md" | "sm";
  indeterminate?: boolean;
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ className, label, id, checked, defaultChecked, onChange, size = "md", indeterminate = false, disabled, ...props }, ref) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const innerRef = React.useRef<HTMLInputElement | null>(null);
    const [inner, setInner] = React.useState(Boolean(defaultChecked));
    const isOn = Boolean(checked ?? inner) || indeterminate;

    React.useEffect(() => {
      if (innerRef.current) innerRef.current.indeterminate = indeterminate;
    }, [indeterminate]);

    const setRefs = (el: HTMLInputElement | null) => {
      innerRef.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
    };

    const sm = size === "sm";
    const box = (
      <span
        aria-hidden
        className={cn(
          "relative flex shrink-0 items-center justify-center overflow-clip border transition-[background-color,border-color,box-shadow]",
          sm ? "size-4 rounded-[var(--radius-xs)]" : "size-5 rounded-[var(--radius-sm)]",
          disabled
            ? "border-[var(--color-neutral-200)] bg-[var(--color-neutral-50)] text-[var(--color-neutral-400)]"
            : isOn
              ? "border-[var(--color-brand-500)] bg-[var(--color-brand-500)] text-white peer-focus-visible:border-[var(--color-brand-200)] peer-focus-visible:shadow-[0px_0px_0px_2px_var(--color-brand-100),inset_0px_0px_0px_1px_var(--color-brand-600)]"
              : "border-[var(--color-neutral-200)] bg-white group-hover/cb:bg-[var(--color-neutral-50)] peer-focus-visible:shadow-[0px_0px_0px_2px_var(--color-neutral-50),inset_0px_0px_0px_1px_var(--color-neutral-200)]",
          className
        )}
      >
        {isOn ? indeterminate ? <Minus size={sm ? 12 : 14} color="currentColor" /> : <CheckIcon size={sm ? 12 : 14} strokeWidth={2} /> : null}
      </span>
    );

    const input = (
      <input
        ref={setRefs}
        id={inputId}
        type="checkbox"
        checked={checked}
        defaultChecked={checked === undefined ? defaultChecked : undefined}
        disabled={disabled}
        aria-checked={indeterminate ? "mixed" : undefined}
        onChange={(e) => {
          if (checked === undefined) setInner(e.target.checked);
          onChange?.(e);
        }}
        className="peer sr-only"
        {...props}
      />
    );

    if (!label) {
      return (
        <span className={cn("group/cb relative inline-flex", disabled ? "cursor-not-allowed" : "cursor-pointer")}>
          {input}
          {box}
        </span>
      );
    }

    return (
      <label
        htmlFor={inputId}
        className={cn(
          "group/cb flex w-full items-center gap-2 text-[length:var(--text-md)] leading-[var(--leading-md)] tracking-[var(--tracking-regular)]",
          disabled ? "cursor-not-allowed text-[var(--color-text-disabled)]" : "cursor-pointer text-[var(--color-text-primary)]"
        )}
      >
        {input}
        {box}
        {label}
      </label>
    );
  }
);
Checkbox.displayName = "Checkbox";

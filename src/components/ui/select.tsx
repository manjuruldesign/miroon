"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { ArrowDown2, InfoCircle } from "@/lib/iconsax";

/**
 * MIROON select — same pill shell as Input (border-default, focus → brand
 * ring, error → error ring) so a form mixing both reads as one system.
 * Native <select> under the hood: no custom listbox, so it gets keyboard
 * and screen-reader behaviour for free.
 */
export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps
  extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label?: React.ReactNode;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  (
    { className, containerClassName, label, options, placeholder, error, hint, id, onFocus, onBlur, ...props },
    ref
  ) => {
    const [focused, setFocused] = React.useState(false);
    const generatedId = React.useId();
    const selectId = id ?? generatedId;
    const message = error ?? hint;

    return (
      <div className={cn("flex w-full flex-col items-start gap-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={selectId}
            className="w-full text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)]"
          >
            {label}
          </label>
        )}
        <div
          className={cn(
            "flex h-[var(--control-height)] w-full items-center gap-2 rounded-[var(--radius-full)] border bg-white px-6 transition-shadow",
            error
              ? "border-[var(--color-error-300)] shadow-focus-error"
              : focused
                ? "border-[var(--color-brand-500)] shadow-focus-brand"
                : "border-[var(--color-border-default)]"
          )}
        >
          <select
            ref={ref}
            id={selectId}
            aria-invalid={!!error}
            onFocus={(e) => {
              setFocused(true);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            className={cn(
              "w-full min-w-0 flex-1 appearance-none bg-transparent text-[length:var(--text-md)] leading-[var(--leading-md)] tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)] focus:outline-none",
              !props.value && placeholder && "text-[var(--color-neutral-500)]",
              className
            )}
            {...props}
          >
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ArrowDown2
            variant="Linear"
            size={16}
            className="shrink-0 text-[var(--color-neutral-500)]"
          />
        </div>
        {message && (
          <div
            className={cn(
              "flex w-full items-center gap-1 text-[length:var(--text-md)] leading-[1.5]",
              error ? "text-[var(--color-error-500)]" : "text-[var(--color-neutral-500)]"
            )}
          >
            {error && <InfoCircle variant="Linear" size={16} className="shrink-0" />}
            <span className="flex-1">{message}</span>
          </div>
        )}
      </div>
    );
  }
);
Select.displayName = "Select";

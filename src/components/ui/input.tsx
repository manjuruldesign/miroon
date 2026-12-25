"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { InfoCircle } from "@/lib/iconsax";

/**
 * MIROON text input — Figma "Text Input" (53:3013).
 *
 * Variants
 *  - Height: var(--control-height) for every size (56px storefront, 48px admin), matching buttons.
 *  - size  "lg" (Large, default): px 24 (phone: px 20) · "sm" (Small): px 16
 *  - phone: Bangladesh flag + "+880" prefix before the number (MIROON only ships in Bangladesh,
 *           so the country is fixed and the prefix is not a menu)
 * States
 *  - Default:  white · 1px neutral-200 · pill
 *  - Focused:  brand-500 border + Focus/Button (3px brand-100 ring, 1px inner brand-600)
 *  - Filled:   neutral-900 text
 *  - Disabled: neutral-500 text, not editable
 *  - Error:    error-300 border + Focus/Error (3px #fef2f3 ring, 1px inner #ec778d);
 *              hint row turns error-500 with an alert icon
 * Label: text-md medium neutral-900 · Hint: text-md regular neutral-500 · gap 6
 */

export function BangladeshFlag({ className }: { className?: string }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden className={cn("shrink-0 rounded-full", className)}>
      <circle cx="10" cy="10" r="10" fill="#006a4e" />
      <circle cx="9" cy="10" r="4.6" fill="#f42a41" />
    </svg>
  );
}

export interface InputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: React.ReactNode;
  /** Adds a muted "(optional)" after the label. */
  optional?: boolean;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  error?: string;
  /** Error styling only, for forms that render their own error message. */
  invalid?: boolean;
  hint?: React.ReactNode;
  size?: "lg" | "sm";
  /** Bangladesh phone number: shows the flag and +880 before the number. */
  phone?: boolean;
  containerClassName?: string;
  /** Extra classes for the pill box around the input. */
  fieldClassName?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      containerClassName,
      fieldClassName,
      label,
      optional,
      leadingIcon,
      trailingIcon,
      error,
      invalid,
      hint,
      size = "lg",
      phone,
      id,
      disabled,
      type,
      inputMode,
      autoComplete,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id ?? generatedId;
    const messageId = `${inputId}-message`;
    const message = error ?? hint;

    return (
      <div className={cn("flex w-full flex-col items-start gap-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={inputId}
            className="flex w-full items-baseline gap-1 text-[length:var(--text-md)] font-medium leading-[var(--leading-md)] tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)]"
          >
            <span>{label}</span>
            {optional && <span className="font-normal text-[var(--color-neutral-500)]">(optional)</span>}
          </label>
        )}
        <div
          className={cn(
            "flex w-full items-center gap-2 rounded-[var(--radius-full)] border bg-[var(--color-neutral-00,#fff)] transition-[border-color,box-shadow]",
            "h-[var(--control-height)]", size === "lg" ? (phone ? "px-5" : "px-6") : "px-4",
            error || invalid
              ? "border-[var(--color-error-300)] shadow-focus-error"
              : "border-[var(--color-neutral-200)] focus-within:border-[var(--color-brand-500)] focus-within:shadow-focus-brand",
            disabled && "cursor-not-allowed",
            fieldClassName
          )}
        >
          {phone && (
            <span className="flex shrink-0 items-center gap-1" aria-hidden>
              <BangladeshFlag />
              <span className="text-[length:var(--text-md)] leading-[var(--leading-md)] tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)]">+880</span>
            </span>
          )}
          {leadingIcon && <span className="flex size-5 shrink-0 items-center justify-center text-[var(--color-neutral-500)]">{leadingIcon}</span>}
          <input
            ref={ref}
            id={inputId}
            type={phone ? "tel" : type}
            inputMode={phone ? "tel" : inputMode}
            autoComplete={phone ? (autoComplete ?? "tel-national") : autoComplete}
            disabled={disabled}
            aria-invalid={error || invalid ? true : undefined}
            aria-describedby={message ? messageId : undefined}
            className={cn(
              "w-full min-w-0 flex-1 bg-transparent text-[length:var(--text-md)] leading-[var(--leading-md)] tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)] outline-none placeholder:text-[var(--color-neutral-500)]",
              "disabled:cursor-not-allowed disabled:text-[var(--color-neutral-500)]",
              className
            )}
            {...props}
          />
          {trailingIcon && <span className="flex shrink-0 items-center justify-center text-[var(--color-neutral-500)]">{trailingIcon}</span>}
        </div>
        {message && (
          <div
            id={messageId}
            className={cn(
              "flex w-full items-center text-[length:var(--text-md)] leading-[var(--leading-md)] tracking-[var(--tracking-regular)]",
              error ? "gap-1 text-[var(--color-error-500)]" : "gap-2 text-[var(--color-neutral-500)]"
            )}
          >
            {error && <InfoCircle variant="Linear" size={16} color="currentColor" className="shrink-0" />}
            <span className="flex-1">{message}</span>
          </div>
        )}
      </div>
    );
  }
);
Input.displayName = "Input";

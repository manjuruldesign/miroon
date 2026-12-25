"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { InfoCircle } from "@/lib/iconsax";

/** Multi-line counterpart to Input — same pill-on-focus / error treatment. */
export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: React.ReactNode;
  error?: string;
  hint?: string;
  containerClassName?: string;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, containerClassName, label, error, hint, id, rows = 4, onFocus, onBlur, ...props }, ref) => {
    const [focused, setFocused] = React.useState(false);
    const generatedId = React.useId();
    const textareaId = id ?? generatedId;
    const message = error ?? hint;

    return (
      <div className={cn("flex w-full flex-col items-start gap-1.5", containerClassName)}>
        {label && (
          <label
            htmlFor={textareaId}
            className="w-full text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)]"
          >
            {label}
          </label>
        )}
        <div
          className={cn(
            "flex w-full items-start gap-2 rounded-[var(--radius-2xl)] border bg-white px-6 py-4 transition-shadow",
            error
              ? "border-[var(--color-error-300)] shadow-focus-error"
              : focused
                ? "border-[var(--color-brand-500)] shadow-focus-brand"
                : "border-[var(--color-border-default)]"
          )}
        >
          <textarea
            ref={ref}
            id={textareaId}
            rows={rows}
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
              "w-full min-w-0 flex-1 resize-none bg-transparent text-[length:var(--text-md)] leading-[var(--leading-md)] tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)] placeholder:text-[var(--color-neutral-500)] focus:outline-none",
              className
            )}
            {...props}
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
Textarea.displayName = "Textarea";

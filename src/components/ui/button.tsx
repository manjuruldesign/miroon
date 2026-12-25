import * as React from "react";
import Link from "next/link";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/cn";

/**
 * MIROON Button — matches the "Button" component set on the Figma
 * Assets → Components page (node 60:4197).
 *
 * Confirmed from Figma (Medium/Default, all four types):
 *  - Primary:     bg brand-500 (#89122e), white text, 1px white border, pill
 *  - Secondary:   white bg, 1px neutral-200 border, neutral-900 text, pill
 *  - Tertiary:    no fill/border, neutral-900 text — link-style button
 *  - Destructive: bg error-500 (#c42c15), white text, pill
 *
 * Size paddings below are confirmed exactly for Medium; Big/Small/XSmall
 * are a close approximation from the symbols' pixel dimensions — refine
 * against Figma if a specific flow needs an exact match.
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-[var(--spacing-md)] whitespace-nowrap rounded-[var(--radius-full)] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-focus-ring)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        primary:
          "border border-[var(--color-neutral-0)] bg-[var(--color-brand-bg)] text-[var(--color-brand-on-brand)] shadow-[0px_2px_6px_0px_rgba(183,183,183,0.3)] hover:bg-[var(--color-brand-bg-hover)] disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[#f9d4cc] disabled:text-white disabled:!opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]",
        secondary:
          "border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-secondary)]",
        tertiary:
          "text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]",
        destructive:
          "bg-[var(--color-error-500)] text-[var(--color-neutral-0)] shadow-[0px_1px_2px_0px_rgba(13,13,18,0.06)] hover:bg-[var(--color-error-600)]",
      },
      size: {
        big: "h-[var(--control-height)] px-[var(--spacing-2xl)] text-[length:var(--text-md)] leading-[var(--leading-md)]",
        medium: "h-[var(--control-height)] px-[var(--spacing-xl)] text-[length:var(--text-md)] leading-[var(--leading-md)]",
        small: "h-[var(--control-height)] px-[var(--spacing-xl)] text-[length:var(--text-sm)] leading-[var(--leading-sm)]",
        xsmall: "h-[var(--control-height)] px-[var(--spacing-lg)] text-[length:var(--text-sm)] leading-[var(--leading-sm)]",
      },
      iconOnly: {
        true: "aspect-square px-0",
        false: "",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "medium",
      iconOnly: false,
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, iconOnly, ...props }: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size, iconOnly }), className)}
      {...props}
    />
  );
}

export interface LinkButtonProps
  extends React.ComponentPropsWithoutRef<typeof Link>,
    VariantProps<typeof buttonVariants> {}

/**
 * Button-styled `next/link`, for a server-renderable page (no "use client"
 * boundary) that still needs a primary action to look like a Button —
 * e.g. an "Add product" link on a server-component list page.
 */
export function LinkButton({ className, variant, size, iconOnly, ...props }: LinkButtonProps) {
  return (
    <Link
      className={cn(buttonVariants({ variant, size, iconOnly }), className)}
      {...props}
    />
  );
}

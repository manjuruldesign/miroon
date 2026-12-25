"use client";

import * as React from "react";
import { cn } from "@/lib/cn";
import { Add } from "@/lib/iconsax";

/**
 * X close button — Figma 61:4694.
 * 32px square, 8px radius, 20px Vuesax outline "add" icon turned 45°.
 * Hover: weak surface fill. Use for every close / dismiss control (dialogs, drawers, panels, banners).
 * `tone="inverse"` is for dark backgrounds (e.g. the announcement bar).
 */
export interface XCloseProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  /** Accessible name. Defaults to "Close". */
  label?: string;
  tone?: "default" | "inverse";
}

export const XClose = React.forwardRef<HTMLButtonElement, XCloseProps>(
  ({ label = "Close", tone = "default", className, type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center gap-[10px] rounded-[var(--radius-md)] transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50",
        tone === "inverse"
          ? "text-white/80 hover:bg-white/15 hover:text-white"
          : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-secondary)] hover:text-[var(--color-text-primary)]",
        className
      )}
      {...props}
    >
      <Add variant="Outline" size={20} color="currentColor" className="rotate-45" aria-hidden />
    </button>
  )
);
XClose.displayName = "XClose";

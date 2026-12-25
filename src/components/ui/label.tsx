import * as React from "react";
import { cn } from "@/lib/cn";

export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label
      className={cn(
        "text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium text-[var(--color-text-primary)]",
        className
      )}
      {...props}
    />
  );
}

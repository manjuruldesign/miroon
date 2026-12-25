import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";

export function Skeleton({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      className={cn("animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-tertiary)]", className)}
      style={style}
      aria-hidden="true"
    />
  );
}

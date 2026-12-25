import { cn } from "@/lib/cn";
import type { Tone } from "@/lib/orders/types";

const TONES: Record<Tone, string> = {
  brand: "bg-[var(--color-brand-50)] text-[var(--color-brand-600)]",
  success: "bg-[var(--color-success-100)] text-[var(--color-success-900)]",
  warning: "bg-[var(--color-warning-100)] text-[var(--color-warning-800)]",
  error: "bg-[var(--color-status-error-bg-subtle)] text-[var(--color-status-error-text)]",
  neutral: "border border-[var(--color-border-default)] text-[var(--color-text-secondary)]",
};

export function Pill({ tone, children, dot, className }: { tone: Tone; children: React.ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[length:var(--text-xs)] font-medium", TONES[tone], className)}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden />}
      {children}
    </span>
  );
}

export const bdt = (n: number) => `৳${Math.round(n).toLocaleString("en-IN")}`;
export const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const CARD = "flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]";

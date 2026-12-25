import Link from "next/link";
import { ArrowLeft2, ArrowRight2 } from "@/lib/iconsax";
import { fmtDate } from "@/lib/finance/period";

export function shiftMonth(month: string, n: number) {
  const d = new Date(`${month}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 7);
}

/** Previous / next month switcher for monthly planning pages. */
export function MonthNav({ month, base }: { month: string; base: string }) {
  const btn = "flex size-12 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-tertiary)]";
  return (
    <div className="flex items-center gap-[var(--spacing-md)]">
      <Link href={`${base}?month=${shiftMonth(month, -1)}`} className={btn} aria-label="Previous month">
        <ArrowLeft2 size={18} color="currentColor" />
      </Link>
      <span className="min-w-[150px] text-center text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">{fmtDate(`${month}-01`, { month: "long", year: "numeric" })}</span>
      <Link href={`${base}?month=${shiftMonth(month, 1)}`} className={btn} aria-label="Next month">
        <ArrowRight2 size={18} color="currentColor" />
      </Link>
    </div>
  );
}

/** Progress bar on the brand subtle colour; red when over a limit. */
export function Progress({ value, max, over }: { value: number; max: number; over?: boolean }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-2 overflow-hidden rounded-[var(--radius-full)] bg-[var(--color-bg-tertiary)]" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className={`h-full rounded-[var(--radius-full)] ${over ? "bg-[var(--color-error-500)]" : "bg-[var(--color-brand-bg-subtle)]"}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

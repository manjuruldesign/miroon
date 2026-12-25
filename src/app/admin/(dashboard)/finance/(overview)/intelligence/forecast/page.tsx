import Link from "next/link";
import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { PairBarChart } from "@/components/admin/finance/charts";
import { PlannedItemActions, PlannedItemForm } from "@/components/admin/finance/bi-forms";
import { CardTitle, FCARD, StatementLine, TextLink } from "@/components/admin/finance/ui";
import { getCashForecast } from "@/lib/finance/bi";
import { formatTaka } from "@/lib/finance/types";
import { fmtDate } from "@/lib/finance/period";

const HORIZONS = [7, 30, 90] as const;

export default async function ForecastPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const { days } = await searchParams;
  const horizon = (HORIZONS.find((h) => String(h) === days) ?? 30) as 7 | 30 | 90;
  const f = await getCashForecast(horizon);
  const db = await createClient();
  const { data: planned } = await db.from("fin_planned_items").select("*").eq("status", "planned").order("expected_date");

  // Weekly (or daily for 7 days) bars of money in vs out.
  const bucket = horizon === 7 ? 1 : 7;
  const points: { label: string; a: number; b: number; extra: { label: string; value: number }[] }[] = [];
  for (let i = 0; i < f.series.length; i += bucket) {
    const days = f.series.slice(i, i + bucket).map((s) => s.date);
    const evs = f.events.filter((e) => days.includes(e.date));
    points.push({
      label: fmtDate(days[0], { day: "numeric", month: "short" }),
      a: evs.filter((e) => e.amount > 0).reduce((s, e) => s + e.amount, 0),
      b: -evs.filter((e) => e.amount < 0).reduce((s, e) => s + e.amount, 0),
      extra: [{ label: "Balance after", value: f.series[Math.min(i + bucket, f.series.length) - 1].balance }],
    });
  }

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <div className="flex flex-wrap items-center justify-between gap-[var(--spacing-md)]">
        <div className="flex gap-[var(--spacing-xs)]">
          {HORIZONS.map((h) => (
            <Link
              key={h}
              href={`/admin/finance/intelligence/forecast?days=${h}`}
              aria-current={h === horizon ? "page" : undefined}
              className={cn(
                "rounded-[var(--radius-full)] px-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-sm)] font-medium",
                h === horizon ? "bg-[var(--color-brand-50)] text-[var(--color-brand-text)]" : "bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]"
              )}
            >
              {h} days
            </Link>
          ))}
        </div>
        <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
          COD settles {f.settings.codSettlementDays} days after delivery · suppliers paid {f.settings.supplierTermsDays} days after receipt ·{" "}
          <Link href="/admin/finance/settings" className="text-[var(--color-brand-text)] hover:underline">
            change assumptions
          </Link>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-5">
        <section className={cn(FCARD, "xl:col-span-2")}>
          <CardTitle>Estimated cash · next {horizon} days</CardTitle>
          <div className="flex flex-col">
            <StatementLine label="Cash today (actual)" amount={f.opening} level="subtotal" />
            {f.groups.filter((g) => g.amount > 0).map((g) => (
              <StatementLine key={g.group} label={g.group} amount={g.amount} note={g.basis.includes("assumption") ? "Estimated timing" : g.basis.includes("planned") ? "Planned by you" : "Recorded"} />
            ))}
            {f.groups.filter((g) => g.amount < 0).map((g) => (
              <StatementLine key={g.group} label={g.group} amount={-g.amount} deduct note={g.basis.includes("assumption") ? "Estimated timing" : g.basis.includes("planned") ? "Planned by you" : "Recorded"} />
            ))}
            <StatementLine label={`Expected cash on ${fmtDate(f.end)}`} amount={f.closing} level="total" />
          </div>
          <div className="flex flex-wrap gap-[var(--spacing-md)]">
            <Badge tone={f.lowest.balance < 0 ? "error" : "neutral"}>
              Lowest {formatTaka(f.lowest.balance)} on {fmtDate(f.lowest.date, { day: "numeric", month: "short" })}
            </Badge>
            {f.daysBelowReserve ? <Badge tone="warning">{f.daysBelowReserve} days below your reserve</Badge> : null}
          </div>
        </section>
        <section className={cn(FCARD, "xl:col-span-3")}>
          <CardTitle>{horizon === 7 ? "Daily" : "Weekly"} money in and out (estimated)</CardTitle>
          <PairBarChart aLabel="Expected in" bLabel="Expected out" emptyText="Nothing expected in this window." points={points} />
        </section>
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-3">
        <section className={cn(FCARD, "xl:col-span-2")}>
          <CardTitle action={<TextLink href="/admin/finance/cash-flow">Actual cash flow</TextLink>}>Planned items</CardTitle>
          {(planned ?? []).length === 0 ? (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
              No planned items yet.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)]">
              {(planned ?? []).map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-[var(--spacing-md)] py-[var(--spacing-md)] text-[length:var(--text-sm)]">
                  <div className="min-w-0">
                    <p className="text-[var(--color-text-primary)]">{p.title}</p>
                    <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                      {fmtDate(p.expected_date)}
                      {p.recurrence !== "none" ? ` · repeats ${p.recurrence}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-[var(--spacing-lg)]">
                    <span className={cn("tabular-nums", p.direction === "in" ? "text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]")}>
                      {p.direction === "in" ? "+" : "−"}
                      {formatTaka(Number(p.amount))}
                    </span>
                    <PlannedItemActions id={p.id} recurring={p.recurrence !== "none"} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={FCARD}>
          <CardTitle>Add a planned item</CardTitle>
          <PlannedItemForm today={f.today} />
        </section>
      </div>
    </div>
  );
}

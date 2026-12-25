import { cn } from "@/lib/cn";
import { BudgetEditor } from "@/components/admin/finance/bi-forms";
import { MonthNav, Progress, shiftMonth } from "@/components/admin/finance/month-nav";
import { CardTitle, FCARD } from "@/components/admin/finance/ui";
import { getBudgetMonth } from "@/lib/finance/bi";
import { formatTaka } from "@/lib/finance/types";
import { dhakaToday } from "@/lib/finance/period";

export default async function BudgetPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month: m } = await searchParams;
  const month = m && /^\d{4}-\d{2}$/.test(m) ? m : dhakaToday().slice(0, 7);
  const { rows } = await getBudgetMonth(month);
  const budgeted = rows.filter((r) => r.budget !== null);
  const totalBudget = budgeted.reduce((s, r) => s + (r.budget ?? 0), 0);
  const totalActual = budgeted.reduce((s, r) => s + r.actual, 0);

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <MonthNav month={month} base="/admin/finance/intelligence/budget" />
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-5">
        <section className={cn(FCARD, "xl:col-span-3")}>
          <CardTitle>Budget vs actual</CardTitle>
          {budgeted.length ? (
            <p className="-mt-[var(--spacing-md)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
              {formatTaka(totalActual)} spent of {formatTaka(totalBudget)} budgeted ({totalBudget ? Math.round((totalActual / totalBudget) * 100) : 0}%).
            </p>
          ) : null}
          <ul className="flex flex-col gap-[var(--spacing-lg)]">
            {rows.map((r) => {
              const over = r.budget !== null && r.actual > r.budget;
              return (
                <li key={r.area} className="flex flex-col gap-[var(--spacing-xs)]">
                  <div className="flex items-baseline justify-between gap-[var(--spacing-md)] text-[length:var(--text-sm)]">
                    <span className="text-[var(--color-text-primary)]">{r.label}</span>
                    <span className={cn("tabular-nums", over ? "text-[var(--color-status-error-text)]" : "text-[var(--color-text-secondary)]")}>
                      {formatTaka(r.actual)} {r.budget !== null ? `of ${formatTaka(r.budget)}` : "· no budget"}
                      {over ? ` · ${formatTaka(r.actual - (r.budget ?? 0))} over` : ""}
                    </span>
                  </div>
                  {r.budget !== null ? <Progress value={r.actual} max={r.budget} over={over} /> : null}
                </li>
              );
            })}
          </ul>
        </section>
        <section className={cn(FCARD, "xl:col-span-2")}>
          <CardTitle>Set budget</CardTitle>
          <BudgetEditor key={month} month={month} prevMonth={shiftMonth(month, -1)} rows={rows} />
        </section>
      </div>
    </div>
  );
}

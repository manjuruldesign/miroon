import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { TargetsEditor } from "@/components/admin/finance/bi-forms";
import { MonthNav, Progress } from "@/components/admin/finance/month-nav";
import { CardTitle, FCARD } from "@/components/admin/finance/ui";
import { getTargetsMonth } from "@/lib/finance/bi";
import { getFinanceSettings, getAccountBalances } from "@/lib/finance/queries";
import { formatTaka, isMoneyAccount } from "@/lib/finance/types";
import { dhakaToday } from "@/lib/finance/period";

export default async function TargetsPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { month: m } = await searchParams;
  const today = dhakaToday();
  const month = m && /^\d{4}-\d{2}$/.test(m) ? m : today.slice(0, 7);
  const [{ rows }, settings, balances] = await Promise.all([getTargetsMonth(month), getFinanceSettings(), getAccountBalances(today)]);
  const cash = balances.filter(isMoneyAccount).reduce((s, a) => s + a.balance, 0);
  const show = (v: number, money: boolean) => (money ? formatTaka(v) : String(Math.round(v)));

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <MonthNav month={month} base="/admin/finance/intelligence/targets" />
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-5">
        <section className={cn(FCARD, "xl:col-span-3")}>
          <CardTitle>Progress</CardTitle>
          <ul className="flex flex-col gap-[var(--spacing-lg)]">
            {rows.map((r) => {
              const hit = r.target !== null && (r.lowerIsBetter ? r.actual <= r.target : r.actual >= r.target);
              const over = r.target !== null && r.lowerIsBetter && r.actual > r.target;
              return (
                <li key={r.metric} className="flex flex-col gap-[var(--spacing-xs)]">
                  <div className="flex flex-wrap items-baseline justify-between gap-[var(--spacing-md)] text-[length:var(--text-sm)]">
                    <span className="text-[var(--color-text-primary)]">
                      {r.label}
                      {r.lowerIsBetter ? <span className="text-[var(--color-text-tertiary)]"> · limit</span> : null}
                    </span>
                    <span className="flex items-center gap-[var(--spacing-md)] tabular-nums text-[var(--color-text-secondary)]">
                      {show(r.actual, r.money)} {r.target !== null ? `of ${show(r.target, r.money)}` : "· no target"}
                      {r.target !== null ? <Badge tone={over ? "error" : hit ? "success" : "neutral"}>{over ? "Over limit" : hit ? "On track" : `${r.target ? Math.round((r.actual / r.target) * 100) : 0}%`}</Badge> : null}
                    </span>
                  </div>
                  {r.target !== null ? <Progress value={r.actual} max={r.target} over={over} /> : null}
                </li>
              );
            })}
            <li className="flex flex-col gap-[var(--spacing-xs)]">
              <div className="flex flex-wrap items-baseline justify-between gap-[var(--spacing-md)] text-[length:var(--text-sm)]">
                <span className="text-[var(--color-text-primary)]">Minimum cash reserve (today)</span>
                <span className="flex items-center gap-[var(--spacing-md)] tabular-nums text-[var(--color-text-secondary)]">
                  {formatTaka(cash)} {settings.minCashReserve > 0 ? `of ${formatTaka(settings.minCashReserve)}` : "· not set"}
                  {settings.minCashReserve > 0 ? <Badge tone={cash >= settings.minCashReserve ? "success" : "error"}>{cash >= settings.minCashReserve ? "Above reserve" : "Below reserve"}</Badge> : null}
                </span>
              </div>
              {settings.minCashReserve > 0 ? <Progress value={cash} max={settings.minCashReserve} /> : null}
            </li>
          </ul>
        </section>
        <section className={cn(FCARD, "xl:col-span-2")}>
          <CardTitle>Set targets</CardTitle>
          <TargetsEditor key={month} month={month} rows={rows} />
        </section>
      </div>
    </div>
  );
}

import { cn } from "@/lib/cn";
import { LinkButton } from "@/components/ui/button";
import { AllocationForm, DeleteAllocationButton, type AllocationBasis } from "@/components/admin/finance/bi-forms";
import { shiftMonth } from "@/components/admin/finance/month-nav";
import { CardTitle, FCARD, MetricTile, TableShell, TD, TH, TR } from "@/components/admin/finance/ui";
import { getCampaignResults, getCapitalSummary } from "@/lib/finance/bi";
import { getFinanceSettings, getPnl } from "@/lib/finance/queries";
import { formatTaka } from "@/lib/finance/types";
import { dhakaToday, fmtDate } from "@/lib/finance/period";

export default async function CapitalPage() {
  const today = dhakaToday();
  const thisMonth = today.slice(0, 7);
  const months = Array.from({ length: 6 }, (_, i) => shiftMonth(thisMonth, -i));
  const monthEnd = (m: string) => new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)), 0)).toISOString().slice(0, 10);
  const [cap, settings, campaigns, ...pnls] = await Promise.all([getCapitalSummary(), getFinanceSettings(), getCampaignResults(), ...months.map((m) => getPnl(`${m}-01`, monthEnd(m)))]);

  const allocatedKeys = new Set(cap.allocations.map((a) => (a.basis === "campaign" ? `c:${a.campaign_id}` : `p:${a.period_from}`)));
  const bases: AllocationBasis[] = [
    ...months.map((m, i) => ({
      key: `p:${m}-01`,
      label: `${fmtDate(`${m}-01`, { month: "long", year: "numeric" })}${m === thisMonth ? " (so far)" : ""}`,
      basis: "period" as const,
      from: `${m}-01`,
      to: monthEnd(m),
      netProfit: Math.round(pnls[i].netProfit * 100) / 100,
    })),
    ...campaigns.map((c) => ({ key: `c:${c.id}`, label: `Campaign ${c.code}`, basis: "campaign" as const, campaignId: c.id, netProfit: c.netProfit })),
  ].filter((b) => !allocatedKeys.has(b.key));

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <div className="grid grid-cols-2 gap-[var(--spacing-md)] md:grid-cols-4">
        <MetricTile label="Initial founder capital" value={formatTaka(cap.initial)} hint="First capital or opening balance" />
        <MetricTile label="Additional capital" value={formatTaka(cap.additional)} />
        <MetricTile label="Total invested" value={formatTaka(cap.totalInvested)} />
        <MetricTile label="Owner withdrawals" value={formatTaka(cap.withdrawals)} />
        <MetricTile label="Profit to date" value={formatTaka(cap.lifetimeProfit)} hint="All posted transactions" />
        <MetricTile label="Capital in use" value={formatTaka(cap.deployed)} hint="Net worth not held as cash: stock, COD, receivables" />
        <MetricTile label="Capital remaining as cash" value={formatTaka(cap.cash)} />
        <MetricTile label="Reinvested profit" value={formatTaka(cap.reinvested)} hint={`Reserve ${formatTaka(cap.reserved)} · founder ${formatTaka(cap.founderAllocated)}`} />
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-5">
        <section className="flex flex-col gap-[var(--spacing-md)] xl:col-span-3">
          <CardTitle
            action={
              <LinkButton href={`/admin/finance/transactions/new?kind=owner_capital&back=${encodeURIComponent("/admin/finance/intelligence/capital")}`} size="small" variant="secondary">
                Add capital
              </LinkButton>
            }
          >
            Profit allocations
          </CardTitle>
          {cap.allocations.length === 0 ? (
            <p className={cn(FCARD, "text-[length:var(--text-sm)] text-[var(--color-text-secondary)]")}>No allocations yet.</p>
          ) : (
            <TableShell>
              <thead>
                <tr className="border-b border-[var(--color-border-default)]">
                  <th className={TH}>Profit</th>
                  <th className={`${TH} text-right`}>Net profit</th>
                  <th className={`${TH} text-right`}>Founder</th>
                  <th className={`${TH} text-right`}>Reinvest</th>
                  <th className={`${TH} text-right`}>Reserve</th>
                  <th className={TH} />
                </tr>
              </thead>
              <tbody>
                {cap.allocations.map((a) => (
                  <tr key={a.id} className={TR}>
                    <td className={TD}>
                      <span className="text-[var(--color-text-primary)]">{a.label}</span>
                      {a.notes ? <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{a.notes}</span> : null}
                    </td>
                    <td className={`${TD} text-right tabular-nums`}>{formatTaka(a.net_profit)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{formatTaka(a.founder_reward)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{formatTaka(a.reinvestment)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{formatTaka(a.reserve)}</td>
                    <td className={TD}>
                      <div className="flex items-center justify-end gap-[var(--spacing-md)]">
                        {a.founder_reward > 0 ? (
                          <LinkButton
                            href={`/admin/finance/transactions/new?kind=owner_withdrawal&back=${encodeURIComponent("/admin/finance/intelligence/capital")}`}
                            size="xsmall"
                            variant="tertiary"
                          >
                            Pay reward
                          </LinkButton>
                        ) : null}
                        <DeleteAllocationButton id={a.id} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          )}
        </section>
        <section className={cn(FCARD, "xl:col-span-2")}>
          <CardTitle>Allocate profit</CardTitle>
          <AllocationForm bases={bases} defaults={{ founder: settings.founderRewardPct, reinvest: settings.reinvestmentPct, reserve: settings.reservePct }} />
          <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
            Default split {settings.founderRewardPct}% founder · {settings.reinvestmentPct}% reinvest · {settings.reservePct}% reserve, from Finance settings.
          </p>
        </section>
      </div>
    </div>
  );
}

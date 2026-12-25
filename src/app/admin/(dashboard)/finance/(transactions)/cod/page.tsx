import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { CardTitle, FCARD, MetricTile, PageHeader, TableShell, TD, TH, TR } from "@/components/admin/finance/ui";
import { CodSettlementForm } from "@/components/admin/finance/cod-settlement-form";
import { getCodReconciliation, NO_COURIER } from "@/lib/finance/cod";
import { formatTaka } from "@/lib/finance/types";
import { dhakaToday, fmtDate } from "@/lib/finance/period";

export const metadata = { title: "COD reconciliation" };

export default async function CodReconciliationPage({ searchParams }: { searchParams: Promise<{ courier?: string }> }) {
  const { courier } = await searchParams;
  const r = await getCodReconciliation();
  const over14 = r.couriers.reduce((t, c) => t + c.over14, 0);
  const gap = Math.round((r.clearingBalance - r.totals.outstanding) * 100) / 100;

  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader
        title="COD reconciliation"
        description="Cash couriers still owe you"
      />

      <div className="grid grid-cols-2 gap-[var(--spacing-lg)] xl:grid-cols-5">
        <MetricTile label="Due from couriers" value={formatTaka(r.totals.outstanding)} hint={`${r.totals.openOrders} order${r.totals.openOrders === 1 ? "" : "s"}`} />
        <MetricTile label="Waiting over 14 days" value={formatTaka(over14)} hint="Chase these first" />
        <MetricTile label="Settled to date" value={formatTaka(r.totals.collected)} hint="Cash couriers reported collecting" />
        <MetricTile
          label="Courier charges"
          value={formatTaka(r.totals.fees)}
          hint={r.totals.feeRate === null ? "No payouts yet" : `${(r.totals.feeRate * 100).toFixed(1)}% of cash collected`}
        />
        <MetricTile label="Written off" value={formatTaka(r.totals.writtenOff)} hint="Shortfalls you won't recover" />
      </div>

      <section className={FCARD}>
        <CardTitle>Ledger check</CardTitle>
        <div className="grid grid-cols-1 gap-[var(--spacing-md)] text-[length:var(--text-sm)] md:grid-cols-3">
          <div>
            <p className="text-[var(--color-text-secondary)]">COD clearing balance</p>
            <p className="font-medium tabular-nums text-[var(--color-text-primary)]">{formatTaka(r.clearingBalance)}</p>
          </div>
          <div>
            <p className="text-[var(--color-text-secondary)]">Due on open orders</p>
            <p className="font-medium tabular-nums text-[var(--color-text-primary)]">{formatTaka(r.totals.outstanding)}</p>
          </div>
          <div>
            <p className="text-[var(--color-text-secondary)]">Difference</p>
            <p className="font-medium tabular-nums text-[var(--color-text-primary)]">{gap === 0 ? "None — they match" : formatTaka(gap)}</p>
          </div>
        </div>
        {gap !== 0 ? (
          <p className="text-[length:var(--text-xs)] leading-[var(--leading-xs)] text-[var(--color-text-tertiary)]">
            {gap < 0
              ? "Clearing is below what orders show as due."
              : "Clearing is above what orders show as due."}
            {r.unmatchedCleared > 0
              ? ` ${formatTaka(r.unmatchedCleared)} cleared without picking orders.`
              : ""}
          </p>
        ) : null}
      </section>

      <section className={FCARD}>
        <CardTitle>By courier</CardTitle>
        {r.couriers.length === 0 ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Nothing is waiting on a courier payout.</p>
        ) : (
          <TableShell>
            <thead>
              <tr className="border-b border-[var(--color-border-default)]">
                <th className={TH}>Courier</th>
                <th className={`${TH} text-right`}>Orders</th>
                <th className={`${TH} text-right`}>Due</th>
                <th className={`${TH} text-right`}>Over 14 days</th>
                <th className={TH}>Oldest</th>
                <th className={TH} />
              </tr>
            </thead>
            <tbody>
              {r.couriers.map((c) => (
                <tr key={c.courier} className={TR}>
                  <td className={`${TD} font-medium text-[var(--color-text-primary)]`}>{c.courier}</td>
                  <td className={`${TD} text-right tabular-nums`}>{c.orders}</td>
                  <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(c.outstanding)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{c.over14 > 0 ? formatTaka(c.over14) : "—"}</td>
                  <td className={TD}>
                    {c.oldestDays > 14 ? <Badge tone="warning">{c.oldestDays} days</Badge> : `${c.oldestDays} day${c.oldestDays === 1 ? "" : "s"}`}
                  </td>
                  <td className={`${TD} text-right`}>
                    <Link href={`/admin/finance/cod?courier=${encodeURIComponent(c.courier)}#record`} className="font-medium text-[var(--color-brand-text)] hover:underline">
                      Record payout
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </section>

      <section id="record" className={FCARD}>
        <CardTitle>Record a courier payout</CardTitle>
        <CodSettlementForm
          key={courier ?? "default"}
          orders={r.open.map((o) => ({
            orderId: o.orderId,
            orderNo: o.orderNo,
            courier: o.courier,
            customer: o.customer,
            tracking: o.tracking,
            outstanding: o.outstanding,
            ageDays: o.ageDays,
          }))}
          couriers={r.couriers.map((c) => c.courier)}
          noCourierLabel={NO_COURIER}
          depositAccounts={r.depositAccounts}
          today={dhakaToday()}
          initialCourier={courier}
        />
      </section>

      <section className={FCARD}>
        <CardTitle>Payout history</CardTitle>
        {r.settlements.length === 0 ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">No payouts recorded against orders yet.</p>
        ) : (
          <TableShell>
            <thead>
              <tr className="border-b border-[var(--color-border-default)]">
                <th className={TH}>Date</th>
                <th className={TH}>Courier</th>
                <th className={`${TH} text-right`}>Orders</th>
                <th className={`${TH} text-right`}>Collected</th>
                <th className={`${TH} text-right`}>Charge</th>
                <th className={`${TH} text-right`}>Written off</th>
                <th className={`${TH} text-right`}>Received</th>
                <th className={TH}>Into</th>
                <th className={TH}>Entry</th>
              </tr>
            </thead>
            <tbody>
              {r.settlements.map((s) => (
                <tr key={s.id} className={TR}>
                  <td className={TD}>{fmtDate(s.settledOn)}</td>
                  <td className={`${TD} text-[var(--color-text-primary)]`}>
                    {s.courier}
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>{s.orders}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(s.collected)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(s.fee)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{s.writtenOff > 0 ? formatTaka(s.writtenOff) : "—"}</td>
                  <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(s.received)}</td>
                  <td className={TD}>{s.depositTo}</td>
                  <td className={TD}>
                    <div className="flex items-center gap-[var(--spacing-sm)]">
                      <Link href={`/admin/finance/transactions/${s.entryId}`} className="font-medium text-[var(--color-brand-text)] hover:underline">
                        {s.entryNo ? `TXN-${s.entryNo}` : "View"}
                      </Link>
                      {s.reversed ? <Badge tone="warning">Reversed</Badge> : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        )}
      </section>
    </div>
  );
}

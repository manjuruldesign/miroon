import Link from "next/link";
import { ReceiptText } from "@/lib/iconsax";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/admin/empty-state";
import { ListBody, ListPagination, paginate } from "@/components/admin/list-frame";
import { PeriodFilter } from "@/components/admin/finance/period-filter";
import { MetricTile, TD, TH, TR } from "@/components/admin/finance/ui";
import { createClient } from "@/lib/supabase/server";
import { getFinanceSettings } from "@/lib/finance/queries";
import { outputVatByOrder } from "@/lib/finance/tax-queries";
import { formatTaka } from "@/lib/finance/types";
import { fmtDate, resolvePeriod } from "@/lib/finance/period";

export default async function SalesVatPage({ searchParams }: { searchParams: Promise<{ period?: string; from?: string; to?: string; page?: string }> }) {
  const sp = await searchParams;
  const settings = await getFinanceSettings();
  const period = resolvePeriod(sp, settings.fiscalYearStartMonth);
  const all = await outputVatByOrder(period.from, period.to);
  const { page, pages, total, rows } = paginate(all, sp.page);

  const db = await createClient();
  const { data: orders } = rows.length
    ? await db.from("orders").select("id, order_no, customers(full_name)").in("id", rows.map((r) => r.orderId))
    : { data: [] };
  const info = new Map(
    (orders ?? []).map((o) => {
      const c = o.customers as { full_name: string | null } | { full_name: string | null }[] | null;
      return [o.id, { no: o.order_no, customer: (Array.isArray(c) ? c[0]?.full_name : c?.full_name) ?? null }];
    })
  );

  const base = Object.fromEntries(Object.entries({ period: sp.period, from: sp.from, to: sp.to }).filter(([, v]) => v)) as Record<string, string>;
  const sales = all.reduce((s, r) => s + r.sales, 0);
  const vat = all.reduce((s, r) => s + r.vat, 0);
  const uncovered = all.filter((r) => !r.covered).length;

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <PeriodFilter period={period.key} from={period.from} to={period.to} />
      <div className="grid grid-cols-2 gap-[var(--spacing-md)] xl:grid-cols-4">
        <MetricTile label="Taxable sales" value={formatTaka(sales)} hint={period.label} />
        <MetricTile label="Output VAT" value={formatTaka(vat)} hint="Inside delivered sales" />
        <MetricTile label="Orders" value={String(all.length)} />
        <MetricTile label="Orders without a VAT rule" value={String(uncovered)} hint={uncovered ? "Add a rule in Tax rules" : "Every order covered"} />
      </div>
      <section className="overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
        <ListBody empty={all.length === 0}>
          {all.length === 0 ? (
            <EmptyState icon={ReceiptText} title="No delivered sales in this period" description="Shows once orders are delivered." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
                <thead>
                  <tr className="border-b border-[var(--color-border-default)]">
                    <th className={TH}>Order</th>
                    <th className={TH}>Recognised</th>
                    <th className={`${TH} text-right`}>Net sales</th>
                    <th className={`${TH} text-right`}>Rate</th>
                    <th className={TH}>Pricing</th>
                    <th className={`${TH} text-right`}>Output VAT</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const o = info.get(r.orderId);
                    return (
                      <tr key={r.orderId} className={TR}>
                        <td className={TD}>
                          <Link href={`/admin/orders/${r.orderId}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                            {o ? `#${o.no}` : r.orderId.slice(0, 8)}
                          </Link>
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>{fmtDate(r.date)}</td>
                        <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.sales)}</td>
                        <td className={`${TD} text-right tabular-nums`}>{r.rate === null ? "—" : r.rate === "mixed" ? "Mixed" : `${r.rate}%`}</td>
                        <td className={TD}>{r.covered ? (r.inclusive ? "VAT included" : "VAT added") : <Badge tone="warning">No VAT rule</Badge>}</td>
                        <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(r.vat)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </ListBody>
        <ListPagination page={page} pages={pages} total={total} noun="order" hrefFor={(n) => `/admin/finance/tax/sales?${new URLSearchParams({ ...base, page: String(n) })}`} />
      </section>
    </div>
  );
}

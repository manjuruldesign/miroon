import Link from "next/link";
import { Card } from "@/lib/iconsax";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/admin/empty-state";
import { ListBody, ListPagination, paginate } from "@/components/admin/list-frame";
import { PeriodFilter } from "@/components/admin/finance/period-filter";
import { MetricTile, PageHeader, TD, TH, TR } from "@/components/admin/finance/ui";
import { ONLINE_STATUS } from "@/components/admin/orders/online-payment-card";
import { createClient } from "@/lib/supabase/server";
import { getFinanceSettings } from "@/lib/finance/queries";
import { sslConfig } from "@/lib/payments/sslcommerz";
import { formatTaka } from "@/lib/finance/types";
import { fmtDate, resolvePeriod } from "@/lib/finance/period";

const TONE: Record<string, BadgeTone> = { success: "success", warning: "warning", error: "error", neutral: "neutral", brand: "brand" };
const STATUS_OPTIONS = [{ value: "all", label: "All statuses" }, ...Object.entries(ONLINE_STATUS).map(([value, s]) => ({ value, label: s.label }))];

export default async function OnlinePaymentsPage({ searchParams }: { searchParams: Promise<{ period?: string; from?: string; to?: string; status?: string; page?: string }> }) {
  const sp = await searchParams;
  const settings = await getFinanceSettings();
  const period = resolvePeriod(sp, settings.fiscalYearStartMonth);
  const status = STATUS_OPTIONS.some((o) => o.value === sp.status) ? sp.status! : "all";
  const db = await createClient();
  let q = db
    .from("payment_transactions")
    .select("id, order_id, tran_id, status, amount, paid_amount, fee, store_amount, refunded_amount, card_type, mode, initiated_at, orders(order_no)")
    .gte("initiated_at", `${period.from}T00:00:00+06:00`)
    .lte("initiated_at", `${period.to}T23:59:59+06:00`)
    .order("initiated_at", { ascending: false });
  if (status !== "all") q = q.eq("status", status);
  const { data } = await q;
  const all = data ?? [];
  const paid = all.filter((p) => p.status === "paid");
  const sum = (rows: typeof all, f: (p: (typeof all)[number]) => number) => rows.reduce((s, p) => s + f(p), 0);
  const review = all.filter((p) => p.status === "risk_review" || p.status === "amount_mismatch").length;
  const { page, pages, total, rows } = paginate(all, sp.page);
  const base = Object.fromEntries(Object.entries({ period: sp.period, from: sp.from, to: sp.to, status: sp.status }).filter(([, v]) => v)) as Record<string, string>;
  const c = sslConfig();

  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader
        title="Online payments"
        description="SSLCommerz payments, fees and payouts"
      />
      {!c.configured ? (
        <p className="rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
          SSLCommerz isn&apos;t connected yet. <Link href="/admin/settings/payments" className="font-medium text-[var(--color-brand-text)] hover:underline">Set it up in Settings → Payments</Link>.
        </p>
      ) : null}
      <PeriodFilter period={period.key} from={period.from} to={period.to} extra={{ name: "status", value: status, label: "Status", options: STATUS_OPTIONS }} />
      <div className="grid grid-cols-2 gap-[var(--spacing-md)] xl:grid-cols-4">
        <MetricTile label="Collected" value={formatTaka(sum(paid, (p) => Number(p.paid_amount ?? p.amount)))} hint={`${paid.length} paid`} />
        <MetricTile label="SSLCommerz fees" value={formatTaka(sum(paid, (p) => Number(p.fee ?? 0)))} />
        <MetricTile label="Net to settle" value={formatTaka(sum(paid, (p) => Number(p.store_amount ?? p.paid_amount ?? p.amount) - Number(p.refunded_amount)))} hint="After fees and refunds" />
        <MetricTile label="Needs review" value={String(review)} hint="Flagged or amount mismatch" />
      </div>
      <section className="overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
        <ListBody empty={all.length === 0}>
          {all.length === 0 ? (
            <EmptyState icon={Card} title="No online payments in this period" description="Payments customers make through SSLCommerz show here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead>
                  <tr className="border-b border-[var(--color-border-default)]">
                    <th className={TH}>Transaction</th>
                    <th className={TH}>Order</th>
                    <th className={TH}>Date</th>
                    <th className={TH}>Method</th>
                    <th className={`${TH} text-right`}>Amount</th>
                    <th className={`${TH} text-right`}>Fee</th>
                    <th className={`${TH} text-right`}>Refunded</th>
                    <th className={TH}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => {
                    const s = ONLINE_STATUS[p.status] ?? { label: p.status, tone: "neutral" };
                    const o = p.orders as { order_no: number } | { order_no: number }[] | null;
                    const no = (Array.isArray(o) ? o[0] : o)?.order_no;
                    return (
                      <tr key={p.id} className={TR}>
                        <td className={`${TD} font-mono text-[length:var(--text-xs)]`}>
                          {p.tran_id}
                          {p.mode === "sandbox" ? <span className="ml-1 font-sans text-[var(--color-text-tertiary)]">test</span> : null}
                        </td>
                        <td className={TD}>
                          <Link href={`/admin/orders/${p.order_id}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                            {no ? `#${no}` : "Order"}
                          </Link>
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>{fmtDate(p.initiated_at.slice(0, 10))}</td>
                        <td className={TD}>{p.card_type ?? "—"}</td>
                        <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(Number(p.paid_amount ?? p.amount))}</td>
                        <td className={`${TD} text-right tabular-nums`}>{p.fee != null ? formatTaka(Number(p.fee)) : "—"}</td>
                        <td className={`${TD} text-right tabular-nums`}>{Number(p.refunded_amount) > 0 ? formatTaka(Number(p.refunded_amount)) : "—"}</td>
                        <td className={TD}>
                          <Badge tone={TONE[s.tone] ?? "neutral"}>{s.label}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </ListBody>
        <ListPagination page={page} pages={pages} total={total} noun="payment" hrefFor={(n) => `/admin/finance/online-payments?${new URLSearchParams({ ...base, page: String(n) })}`} />
      </section>
    </div>
  );
}

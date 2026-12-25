import { ProductThumb } from "@/components/admin/product-thumb";
import Link from "next/link";
import { Box1 } from "@/lib/iconsax";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/admin/empty-state";
import { RouteDrawer } from "@/components/admin/route-drawer";
import { ListBody, ListPagination, paginate } from "@/components/admin/list-frame";
import { PeriodFilter } from "@/components/admin/finance/period-filter";
import { PurchaseVatForm } from "@/components/admin/finance/purchase-vat-form";
import { MetricTile, TD, TH, TR } from "@/components/admin/finance/ui";
import { getFinanceSettings } from "@/lib/finance/queries";
import { listPurchaseVat, PURCHASE_VAT_STATUS, type PurchaseVatStatus } from "@/lib/finance/vat";
import { formatTaka } from "@/lib/finance/types";
import { fmtDate, resolvePeriod } from "@/lib/finance/period";

const STATUS_OPTIONS = [
  { value: "all", label: "All statuses" },
  ...(Object.keys(PURCHASE_VAT_STATUS) as PurchaseVatStatus[]).map((k) => ({ value: k, label: PURCHASE_VAT_STATUS[k].label })),
];

export default async function PurchaseVatPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; from?: string; to?: string; status?: string; page?: string; batch?: string }>;
}) {
  const sp = await searchParams;
  const settings = await getFinanceSettings();
  const period = resolvePeriod(sp, settings.fiscalYearStartMonth, "fiscal_year");
  const status = STATUS_OPTIONS.some((o) => o.value === sp.status) ? sp.status! : "all";
  const all = await listPurchaseVat(period.from, period.to);
  const list = status === "all" ? all : all.filter((r) => r.status === status);
  const { page, pages, total, rows } = paginate(list, sp.page);

  const base = Object.fromEntries(Object.entries({ period: sp.period, from: sp.from, to: sp.to, status: sp.status, page: sp.page }).filter(([, v]) => v)) as Record<string, string>;
  const href = (extra: Record<string, string>) => `/admin/finance/tax/purchases?${new URLSearchParams({ ...base, ...extra })}`;
  const closeHref = href({});
  const selected = sp.batch ? (all.find((r) => r.batchId === sp.batch) ?? null) : null;
  const sum = (k: "vatAmount" | "eligibleInput" | "nonCreditable") => all.reduce((s, r) => s + r[k], 0);

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <PeriodFilter period={period.key} from={period.from} to={period.to} extra={{ name: "status", value: status, label: "Status", options: STATUS_OPTIONS }} />
      <div className="grid grid-cols-2 gap-[var(--spacing-md)] xl:grid-cols-4">
        <MetricTile label="VAT on purchases" value={formatTaka(sum("vatAmount"))} hint={period.label} />
        <MetricTile label="Eligible input VAT" value={formatTaka(sum("eligibleInput"))} hint="Verified invoices only" />
        <MetricTile label="Non-creditable tax" value={formatTaka(sum("nonCreditable"))} hint="A cost, not a credit" />
        <MetricTile label="Needs attention" value={String(all.filter((r) => r.status === "not_assessed" || r.status === "pending").length)} hint="Not assessed or not verified" />
      </div>

      <section className="overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
        <ListBody empty={list.length === 0}>
          {list.length === 0 ? (
            <EmptyState icon={Box1} title="No purchases in this period" description="Received stock shows here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] text-left">
                <thead>
                  <tr className="border-b border-[var(--color-border-default)]">
                    <th className={TH}>Purchase</th>
                    <th className={TH}>Supplier</th>
                    <th className={TH}>Product</th>
                    <th className={`${TH} text-right`}>Purchase</th>
                    <th className={`${TH} text-right`}>Taxable</th>
                    <th className={`${TH} text-right`}>Rate</th>
                    <th className={`${TH} text-right`}>VAT</th>
                    <th className={`${TH} text-right`}>Eligible input</th>
                    <th className={`${TH} text-right`}>Non-creditable</th>
                    <th className={TH}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.batchId} className={TR}>
                      <td className={TD}>
                        <Link href={href({ batch: r.batchId })} scroll={false} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                          {r.ref}
                        </Link>
                      </td>
                      <td className={TD}>
                        {r.supplier ?? "—"}
                      </td>
                      <td className={TD}>
                        <span className="flex items-center gap-3">
                          <ProductThumb src={r.imageUrl} />
                          <span className="max-w-[180px] truncate">{r.product}</span>
                        </span>
                      </td>
                      <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.purchaseAmount)}</td>
                      <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.taxableAmount)}</td>
                      <td className={`${TD} text-right tabular-nums`}>{r.vatRate}%</td>
                      <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.vatAmount)}</td>
                      <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(r.eligibleInput)}</td>
                      <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.nonCreditable)}</td>
                      <td className={TD}>
                        <Badge tone={PURCHASE_VAT_STATUS[r.status].tone}>{PURCHASE_VAT_STATUS[r.status].label}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ListBody>
        <ListPagination page={page} pages={pages} total={total} noun="purchase" hrefFor={(n) => href({ page: String(n) })} />
      </section>

      {selected ? (
        <RouteDrawer title={`${selected.ref} · ${selected.product}`} description={`${selected.supplier ?? "No supplier"} · ${fmtDate(selected.date)} · ${selected.qty} units`} closeHref={closeHref}>
          <div className="flex flex-col gap-[var(--spacing-xl)]">
            <p className="rounded-[var(--radius-xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{selected.basis}</p>
            <PurchaseVatForm
              key={selected.batchId}
              closeHref={closeHref}
              draft={{
                batchId: selected.batchId,
                invoiceNo: selected.invoiceNo ?? "",
                invoiceDate: selected.invoiceDate ?? "",
                supplierBin: selected.supplierBin ?? "",
                taxableAmount: selected.taxableAmount,
                vatRate: selected.vatRate,
                vatAmount: selected.status === "not_assessed" ? null : selected.vatAmount,
                otherTax: selected.otherTax,
                verified: selected.verified,
                notes: selected.notes ?? "",
                suggestedRate: selected.suggestedRate,
              }}
            />
          </div>
        </RouteDrawer>
      ) : null}
    </div>
  );
}

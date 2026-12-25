import { ProductThumb } from "@/components/admin/product-thumb";
import Link from "next/link";
import { Box1 } from "@/lib/iconsax";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/admin/empty-state";
import { FCARD, MetricTile, PageHeader, TableShell, TD, TH, TR } from "@/components/admin/finance/ui";
import { getInventoryValuation, getPositions } from "@/lib/finance/queries";
import { formatTaka } from "@/lib/finance/types";
import { dhakaToday } from "@/lib/finance/period";

export default async function InventoryValuePage() {
  const today = dhakaToday();
  const [{ rows, totals }, pos] = await Promise.all([getInventoryValuation(), getPositions(today, today)]);
  const variance = pos.current.inventory - totals.unsold;

  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader
        title="Inventory value"
        description="Stock at landed cost"
      />

      <div className="grid grid-cols-2 gap-[var(--spacing-md)] md:grid-cols-3 xl:grid-cols-6">
        <MetricTile label="Available stock" value={formatTaka(totals.available)} />
        <MetricTile label="Reserved for orders" value={formatTaka(totals.reserved)} />
        <MetricTile label="Low-stock items" value={formatTaka(totals.lowStock)} />
        <MetricTile label="Damaged" value={formatTaka(totals.damaged)} hint="Written off" />
        <MetricTile label="Capital in stock" value={formatTaka(totals.unsold)} hint="Available + reserved" />
        <MetricTile label="Expected revenue" value={formatTaka(totals.expectedRevenue)} hint="If on-hand stock sells at today's price" />
      </div>

      {Math.abs(variance) >= 1 ? (
        <section className={FCARD}>
          <p className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">
            Ledger {formatTaka(pos.current.inventory)} · stock records {formatTaka(totals.unsold)} · difference {formatTaka(variance)}
          </p>
        </section>
      ) : null}

      {rows.length === 0 ? (
        <EmptyState icon={Box1} title="No stock received yet" description="Receive stock in Inventory and its value shows here." actionLabel="Receive stock" actionHref="/admin/inventory/new" />
      ) : (
        <TableShell>
          <thead>
            <tr className="border-b border-[var(--color-border-default)]">
              <th className={TH}>Product</th>
              <th className={`${TH} text-right`}>Weighted avg. cost</th>
              <th className={`${TH} text-right`}>Price</th>
              <th className={`${TH} text-right`}>Bought</th>
              <th className={`${TH} text-right`}>Sold</th>
              <th className={`${TH} text-right`}>On hand</th>
              <th className={`${TH} text-right`}>Stock value</th>
              <th className={`${TH} text-right`}>Damaged</th>
              <th className={`${TH} text-right`}>Acquisition cost</th>
              <th className={`${TH} text-right`}>COGS</th>
              <th className={`${TH} text-right`}>Realised gross profit</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.variantId} className={TR}>
                <td className={TD}>
                  <Link href={`/admin/inventory?variant=${r.variantId}`} className="flex items-center gap-3 font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                    <ProductThumb src={r.imageUrl} />
                    <span>
                      {r.product}
                      {r.label ? ` · ${r.label}` : ""}
                    </span>
                    {r.lowStock ? <Badge tone="warning">Low</Badge> : null}
                  </Link>
                </td>
                <td className={`${TD} text-right tabular-nums`}>{formatTaka(Math.round(r.avgLandedCost * 100) / 100)}</td>
                <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.sellingPrice)}</td>
                <td className={`${TD} text-right tabular-nums`}>{r.purchasedQty}</td>
                <td className={`${TD} text-right tabular-nums`}>{r.soldQty}</td>
                <td className={`${TD} text-right tabular-nums`}>
                  {r.availableQty}
                </td>
                <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(r.availableValue + r.reservedValue)}</td>
                <td className={`${TD} text-right tabular-nums`}>{r.damagedQty ? `${r.damagedQty} · ${formatTaka(r.damagedValue)}` : "—"}</td>
                <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.stockInvestment)}</td>
                <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.cogs)}</td>
                <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.realizedGrossProfit)}</td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}
    </div>
  );
}

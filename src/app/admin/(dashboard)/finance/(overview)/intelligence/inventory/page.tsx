import Link from "next/link";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { FCARD, MetricTile, TableShell, TD, TH, TR } from "@/components/admin/finance/ui";
import { getInventoryRisk } from "@/lib/finance/bi";
import { formatTaka } from "@/lib/finance/types";
import { fmtDate } from "@/lib/finance/period";

const FLAG: Record<string, { label: string; tone: BadgeTone }> = {
  dead: { label: "Dead stock", tone: "error" },
  slow: { label: "Slow-moving", tone: "warning" },
  overstock: { label: "Overstocked", tone: "warning" },
  shortage: { label: "Running low", tone: "warning" },
  margin_down: { label: "Margin falling", tone: "neutral" },
  cost_up: { label: "Cost up", tone: "neutral" },
};

export default async function InventoryRiskPage() {
  const { rows, settings } = await getInventoryRisk();
  const sum = (f: string) => rows.filter((r) => r.flags.includes(f as never)).reduce((s, r) => s + r.availableValue, 0);
  const flagged = rows.filter((r) => r.flags.length).sort((a, b) => b.availableValue - a.availableValue);

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <div className="grid grid-cols-2 gap-[var(--spacing-md)] md:grid-cols-4">
        <MetricTile label="Dead stock" value={formatTaka(sum("dead"))} hint={`No sale in ${settings.deadStockDays}+ days`} />
        <MetricTile label="Slow-moving" value={formatTaka(sum("slow"))} hint={`No sale in ${settings.slowMovingDays}+ days`} />
        <MetricTile label="Overstocked" value={formatTaka(sum("overstock"))} hint={`Over ${settings.deadStockDays} days of cover`} />
        <MetricTile label="Running low" value={String(rows.filter((r) => r.flags.includes("shortage")).length)} hint="At or below reorder level, still selling" />
      </div>
      {flagged.length === 0 ? (
        <p className={`${FCARD} text-[length:var(--text-sm)] text-[var(--color-text-secondary)]`}>No inventory risks right now.</p>
      ) : (
        <TableShell>
          <thead>
            <tr className="border-b border-[var(--color-border-default)]">
              <th className={TH}>Product</th>
              <th className={TH}>Flags</th>
              <th className={`${TH} text-right`}>On hand</th>
              <th className={`${TH} text-right`}>Value</th>
              <th className={`${TH} text-right`}>Sold 30 / 90 days</th>
              <th className={`${TH} text-right`}>Days of cover</th>
              <th className={TH}>Last sold</th>
              <th className={`${TH} text-right`}>Margin now / before</th>
            </tr>
          </thead>
          <tbody>
            {flagged.map((r) => (
              <tr key={r.variantId} className={TR}>
                <td className={TD}>
                  <Link href={`/admin/inventory?variant=${r.variantId}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                    {r.product}
                  </Link>
                  <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{r.sku}</span>
                </td>
                <td className={TD}>
                  <div className="flex flex-wrap gap-[var(--spacing-xs)]">
                    {r.flags.map((f) => (
                      <Badge key={f} tone={FLAG[f].tone}>
                        {FLAG[f].label}
                        {f === "cost_up" && r.costChangePct !== null ? ` +${r.costChangePct.toFixed(0)}%` : ""}
                      </Badge>
                    ))}
                  </div>
                </td>
                <td className={`${TD} text-right tabular-nums`}>{r.availableQty}</td>
                <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(r.availableValue)}</td>
                <td className={`${TD} text-right tabular-nums`}>
                  {r.sold30} / {r.sold90}
                </td>
                <td className={`${TD} text-right tabular-nums`}>{r.daysOfCover === null ? "No sales" : Math.round(r.daysOfCover)}</td>
                <td className={`${TD} whitespace-nowrap`}>{r.lastSoldAt ? fmtDate(r.lastSoldAt) : "Never"}</td>
                <td className={`${TD} text-right tabular-nums`}>
                  {r.marginNow === null ? "—" : `${r.marginNow.toFixed(0)}%`} / {r.marginBefore === null ? "—" : `${r.marginBefore.toFixed(0)}%`}
                </td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}
    </div>
  );
}

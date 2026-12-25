import { ProductThumb } from "@/components/admin/product-thumb";
import Link from "next/link";
import { Box1 } from "@/lib/iconsax";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/admin/empty-state";
import { RouteDrawer } from "@/components/admin/route-drawer";
import { ListBody, ListPagination, paginate } from "@/components/admin/list-frame";
import { PricingCalculator } from "@/components/admin/finance/pricing-calculator";
import { TD, TH, TR } from "@/components/admin/finance/ui";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { getPriceHistory, getProductCosts, getVariantBatches, type ProductCostRow } from "@/lib/finance/costing";
import type { CostProfile } from "@/lib/finance/pricing";
import { formatTaka } from "@/lib/finance/types";
import { fmtDate } from "@/lib/finance/period";

const pct = (n: number | null) => (n === null ? "—" : `${n.toFixed(1)}%`);
const BASE = "/admin/finance/costing/products";

type Sp = { page?: string; variant?: string; q?: string; status?: string; sort?: string };

const STATUS: Record<string, { label: string; test: (r: ProductCostRow) => boolean }> = {
  loss: { label: "Selling at a loss", test: (r) => r.landed.total > 0 && r.estimate.profit < 0 },
  low: { label: "Margin under 15%", test: (r) => r.landed.total > 0 && r.estimate.profit >= 0 && (r.estimate.marginPct ?? 0) < 15 },
  healthy: { label: "Margin 15% or more", test: (r) => r.landed.total > 0 && (r.estimate.marginPct ?? 0) >= 15 },
  no_cost: { label: "No stock received", test: (r) => r.landed.total <= 0 },
  own: { label: "Own order costs", test: (r) => r.customProfile },
};
const SORTS: Record<string, { label: string; fn: (a: ProductCostRow, b: ProductCostRow) => number }> = {
  margin_low: { label: "Lowest margin first", fn: (a, b) => (a.estimate.marginPct ?? 999) - (b.estimate.marginPct ?? 999) },
  margin_high: { label: "Highest margin first", fn: (a, b) => (b.estimate.marginPct ?? -999) - (a.estimate.marginPct ?? -999) },
  profit_high: { label: "Highest profit per unit", fn: (a, b) => b.estimate.profit - a.estimate.profit },
  sold: { label: "Most sold", fn: (a, b) => b.soldQty - a.soldQty },
  name: { label: "Name A–Z", fn: (a, b) => a.product.localeCompare(b.product) },
};

export default async function CostingPage({ searchParams }: { searchParams: Promise<Sp> }) {
  const sp = await searchParams;
  const data = await getProductCosts();
  const status = sp.status && STATUS[sp.status] ? sp.status : "all";
  const sort = sp.sort && SORTS[sp.sort] ? sp.sort : "margin_low";
  const term = (sp.q ?? "").trim().toLowerCase();
  const searched = term ? data.rows.filter((r) => `${r.product} ${r.sku} ${r.label ?? ""}`.toLowerCase().includes(term)) : data.rows;
  const list = (status === "all" ? searched : searched.filter(STATUS[status].test)).sort(SORTS[sort].fn);


  const { page, pages, total, rows } = paginate(list, sp.page);
  const params: Record<string, string> = { q: sp.q ?? "", status, sort };
  const DEFAULTS: Record<string, string> = { status: "all", sort: "margin_low", page: "1" };
  const href = (extra: Record<string, string>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, page: String(page), ...extra })) if (v && v !== DEFAULTS[k]) q.set(k, v);
    const str = q.toString();
    return `${BASE}${str ? `?${str}` : ""}`;
  };
  const keep = href;
  const closeHref = href({});
  const filtered = Boolean(term) || status !== "all";
  const selected = sp.variant ? (list.find((r) => r.variantId === sp.variant) ?? null) : null;

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      {!data.hasDefaults ? (
        <section className="rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
          Order costs (packaging, delivery, COD and gateway fees, marketing, returns) aren&apos;t set yet, so estimates only include the landed cost.{" "}
          <Link href="/admin/finance/costing?view=order-costs" className="font-medium text-[var(--color-brand-text)] hover:underline">
            Set your default order costs
          </Link>
          .
        </section>
      ) : null}

      <section className="flex flex-col overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
        <ListToolbar
          key={JSON.stringify(params)}
          basePath={BASE}
          params={params}
          searchPlaceholder="Product or SKU"
          statusKey="status"
          statusOptions={[
            { value: "all", label: `All products (${searched.length})` },
            ...Object.entries(STATUS).map(([value, st]) => ({ value, label: `${st.label} (${searched.filter(st.test).length})` })),
          ]}
          filters={[{ key: "sort", label: "Sort by", type: "select", defaultValue: "margin_low", options: Object.entries(SORTS).map(([value, x]) => ({ value, label: x.label })) }]}
        />
        {term ? (
          <div className="-mt-[var(--spacing-md)] flex flex-wrap items-center gap-2 px-[var(--spacing-xl)] pb-[var(--spacing-lg)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
            <span className="rounded-full bg-[var(--color-bg-tertiary)] px-2.5 py-1">“{sp.q}”</span>
            <Link href={status === "all" ? BASE : `${BASE}?status=${status}`} className="font-medium text-[var(--color-brand-text)] hover:underline">
              Clear all
            </Link>
          </div>
        ) : null}
        <ListBody empty={list.length === 0}>
          {list.length === 0 ? (
            filtered ? (
              <EmptyState icon={Box1} title="No products match" description="Try another search or status." />
            ) : (
              <EmptyState icon={Box1} title="No products yet" description="Receive stock to see margins." actionLabel="Receive stock" actionHref="/admin/inventory/new" />
            )
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left">
                <thead>
                  <tr className="border-b border-[var(--color-border-default)]">
                    <th className={TH}>Product</th>
                    <th className={`${TH} text-right`}>Price</th>
                    <th className={`${TH} text-right`}>Main cost</th>
                    <th className={`${TH} text-right`}>Total cost</th>
                    <th className={`${TH} text-right`}>Est. profit</th>
                    <th className={`${TH} text-right`}>Margin</th>
                    <th className={`${TH} text-right`}>Break-even</th>
                    <th className={`${TH} text-right`}>Actual gross / unit</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const has = r.landed.total > 0;
                    return (
                      <tr key={r.variantId} className={TR}>
                        <td className={TD}>
                          <Link href={keep({ variant: r.variantId })} scroll={false} className="flex items-center gap-3 font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                            <ProductThumb src={r.imageUrl} />
                            <span>
                              {r.product}
                              {r.label ? ` · ${r.label}` : ""}
                            </span>
                          </Link>
                        </td>
                        <td className={`${TD} text-right tabular-nums`}>{r.price > 0 ? formatTaka(r.price) : "—"}</td>
                        <td className={`${TD} text-right tabular-nums`}>{has ? formatTaka(r.landed.total) : "Not received"}</td>
                        <td className={`${TD} text-right tabular-nums`}>{has ? formatTaka(r.estimate.totalCost) : "—"}</td>
                        <td className={`${TD} text-right tabular-nums ${has && r.estimate.profit < 0 ? "text-[#D54033]" : ""}`}>{has ? formatTaka(r.estimate.profit) : "—"}</td>
                        <td className={`${TD} text-right tabular-nums`}>
                          {has && r.estimate.profit < 0 ? <Badge tone="error">{pct(r.estimate.marginPct)}</Badge> : has ? pct(r.estimate.marginPct) : "—"}
                        </td>
                        <td className={`${TD} text-right tabular-nums`}>{has && r.estimate.breakEvenPrice !== null ? formatTaka(r.estimate.breakEvenPrice) : "—"}</td>
                        <td className={`${TD} text-right tabular-nums`}>{r.actualGrossPerUnit === null ? "—" : formatTaka(r.actualGrossPerUnit)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </ListBody>
        <ListPagination page={page} pages={pages} total={total} noun="product" hrefFor={(n) => href({ page: String(n) })} />
      </section>

      {selected ? (
        <RouteDrawer title={selected.product} description={`${selected.sku}${selected.label ? ` · ${selected.label}` : ""}`} closeHref={closeHref}>
          <VariantCost row={selected} unitsPerOrder={data.unitsPerOrder} profile={data.byVariant.get(selected.variantId) ?? data.defaults} />
        </RouteDrawer>
      ) : null}
    </div>
  );
}

const H3 = "text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]";

async function VariantCost({ row, unitsPerOrder, profile }: { row: ProductCostRow; unitsPerOrder: number; profile: CostProfile }) {
  const [batches, history] = await Promise.all([getVariantBatches(row.variantId), getPriceHistory(row.variantId)]);
  const l = row.landed;
  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <section className="flex flex-col gap-[var(--spacing-md)]">
        <h3 className={H3}>Main cost per unit</h3>
        <dl className="grid grid-cols-2 gap-[var(--spacing-md)] @xl:grid-cols-5">
          {(
            [
              ["Supplier cost", l.supplier],
              ["Inbound delivery", l.inbound],
              ["Import duties", l.duties],
              ["Other procurement", l.other],
              ["Landed cost", l.total],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="flex flex-col gap-[var(--spacing-xxs)] rounded-[var(--radius-xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-md)]">
              <dt className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{k}</dt>
              <dd className="text-[length:var(--text-sm)] font-medium tabular-nums text-[var(--color-text-primary)]">{formatTaka(v)}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
          Weighted average over {l.units} unit{l.units === 1 ? "" : "s"} received in {batches.length} batch{batches.length === 1 ? "" : "es"}.
        </p>
      </section>

      <section className="flex flex-col gap-[var(--spacing-md)]">
        <h3 className={H3}>Pricing calculator</h3>
        <PricingCalculator
          key={row.variantId}
          variantId={row.variantId}
          profile={profile}
          hasOverride={row.customProfile}
          mainCost={l.total}
          price={row.price}
          vatRate={row.vatRate}
          pricesIncludeVat={row.pricesIncludeVat}
          unitsPerOrder={unitsPerOrder}
        />
      </section>

      <section className="flex flex-col gap-[var(--spacing-md)]">
        <h3 className={H3}>Estimated vs actual</h3>
        <dl className="grid grid-cols-1 gap-[var(--spacing-md)] @xl:grid-cols-3">
          {[
            ["Estimated gross profit / unit", formatTaka(row.estimatedGrossPerUnit), "Net price − landed cost"],
            ["Actual gross profit / unit", row.actualGrossPerUnit === null ? "No deliveries yet" : formatTaka(row.actualGrossPerUnit), `${row.soldQty} delivered`],
            ["Difference", row.actualGrossPerUnit === null ? "—" : formatTaka(row.actualGrossPerUnit - row.estimatedGrossPerUnit), "Actual uses the price and cost on each order"],
          ].map(([k, v, h]) => (
            <div key={k} className="flex flex-col gap-[var(--spacing-xxs)] rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] p-[var(--spacing-md)]">
              <dt className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{k}</dt>
              <dd className="text-[length:var(--text-sm)] font-medium tabular-nums text-[var(--color-text-primary)]">{v}</dd>
              <span className="text-[length:var(--text-xxs)] text-[var(--color-text-tertiary)]">{h}</span>
            </div>
          ))}
        </dl>
      </section>

      <section className="flex flex-col gap-[var(--spacing-md)]">
        <h3 className={H3}>Batches</h3>
        {batches.length === 0 ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No stock received for this product yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-2xl)] border border-[var(--color-border-subtle)]">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-[var(--color-border-default)]">
                  <th className={TH}>Received</th>
                  <th className={`${TH} text-right`}>Left / units</th>
                  <th className={`${TH} text-right`}>Supplier</th>
                  <th className={`${TH} text-right`}>Delivery, duty, other</th>
                  <th className={`${TH} text-right`}>Landed</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => (
                  <tr key={b.id} className={TR}>
                    <td className={TD}>
                      <Link href={`/admin/inventory?batch=${b.id}`} className="text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                        {fmtDate(b.date)}
                      </Link>
                    </td>
                    <td className={`${TD} text-right tabular-nums`}>
                      {b.remaining}/{b.qty}
                    </td>
                    <td className={`${TD} text-right tabular-nums`}>{formatTaka(b.supplierUnit)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{formatTaka(b.inboundUnit + b.dutiesUnit + b.otherUnit)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{formatTaka(b.landed)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="flex flex-col gap-[var(--spacing-md)]">
        <h3 className={H3}>Price history</h3>
        {history.length === 0 ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No price changes recorded.</p>
        ) : (
          <ul className="flex flex-col divide-y divide-[var(--color-border-subtle)] text-[length:var(--text-sm)]">
            {history.map((h) => (
              <li key={h.at} className="flex justify-between gap-[var(--spacing-md)] py-[var(--spacing-sm)]">
                <span className="text-[var(--color-text-secondary)]">{fmtDate(h.at.slice(0, 10))}</span>
                <span className="flex gap-[var(--spacing-xs)] tabular-nums">
                  {h.old === null ? <span className="text-[var(--color-text-tertiary)]">First recorded</span> : <span className="text-[#99A0AE] line-through">{formatTaka(h.old)}</span>}
                  <span className="text-[#D54033]">{formatTaka(h.price)}</span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

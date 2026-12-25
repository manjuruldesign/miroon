import { ProductThumb } from "@/components/admin/product-thumb";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Box1, Calculator, Chart } from "@/lib/iconsax";
import { Badge } from "@/components/ui/badge";
import { SectionCards, type SectionCard } from "@/components/admin/finance/section-cards";
import { CardTitle, FCARD, MetricTile, TD, TH, TR, TextLink } from "@/components/admin/finance/ui";
import { getProductCosts } from "@/lib/finance/costing";
import { getBreakEvenBaseline } from "@/lib/finance/bi";
import { RouteDrawer } from "@/components/admin/route-drawer";
import OrderCostsPage from "./order-costs/page";
import BreakEvenPage from "./break-even/page";
import { formatTaka } from "@/lib/finance/types";

const pct = (n: number | null) => (n === null ? "—" : `${n.toFixed(1)}%`);

export default async function CostingLanding({ searchParams }: { searchParams: Promise<{ variant?: string; defaults?: string; view?: string }> }) {
  const sp = await searchParams;
  // Older links opened the product drawer or the defaults drawer from here.
  if (sp.variant) redirect(`/admin/finance/costing/products?variant=${encodeURIComponent(sp.variant)}`);
  if (sp.defaults) redirect("/admin/finance/costing?view=order-costs");
  const VIEWS: Record<string, { title: string; description: string; node: React.ReactNode; wide?: boolean }> = {
    "order-costs": { title: "Order costs", description: "Default costs added to every order", node: <OrderCostsPage /> },
    "break-even": { title: "Break-even", description: "Sales needed to cover your fixed costs", node: <BreakEvenPage />, wide: true },
  };
  const openView = sp.view ? VIEWS[sp.view] : undefined;

  const [data, be] = await Promise.all([getProductCosts(), getBreakEvenBaseline()]);
  const costed = data.rows.filter((r) => r.landed.total > 0 && r.price > 0);
  const loss = costed.filter((r) => r.estimate.profit < 0);
  const avg = costed.length ? costed.reduce((s, r) => s + (r.estimate.marginPct ?? 0), 0) / costed.length : null;
  const sold = data.rows.reduce((s, r) => s + r.soldQty, 0);
  const lowest = [...costed].sort((a, b) => (a.estimate.marginPct ?? 0) - (b.estimate.marginPct ?? 0)).slice(0, 5);

  const cards: SectionCard[] = [
    {
      href: "/admin/finance/costing/products",
      title: "Product costs",
      description: "Cost and margin per product.",
      icon: Box1,
      stat: loss.length ? `${loss.length} selling at a loss` : `${costed.length} of ${data.rows.length} costed`,
      alert: loss.length > 0,
    },
    {
      href: "/admin/finance/costing?view=order-costs",
      title: "Order costs",
      description: "Costs added to every order.",
      icon: Calculator,
      stat: data.hasDefaults ? "Set" : "Not set yet",
      alert: !data.hasDefaults,
    },
    {
      href: "/admin/finance/costing?view=break-even",
      title: "Break-even",
      description: "Sales to cover fixed costs.",
      icon: Chart,
      stat: `${formatTaka(be.fixedMonthly)} fixed costs / month`,
    },
  ];

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      <SectionCards label="Cost and pricing pages" cards={cards} />

      <h2 className="mt-[var(--spacing-md)] text-[length:var(--text-lg)] font-medium text-[var(--color-text-primary)]">At a glance</h2>
      {!data.hasDefaults ? (
        <section className={`${FCARD} flex-row flex-wrap items-center justify-between`}>
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Order costs aren&apos;t set, so margins look higher than they are.</p>
          <TextLink href="/admin/finance/costing?view=order-costs">Set order costs</TextLink>
        </section>
      ) : null}
      <div className="grid grid-cols-2 gap-[var(--spacing-md)] xl:grid-cols-4">
        <MetricTile label="Products with costs" value={`${costed.length} of ${data.rows.length}`} hint="Stock received and a selling price" />
        <MetricTile label="Average estimated margin" value={pct(avg)} hint="After all order costs" />
        <MetricTile label="Selling at a loss" value={String(loss.length)} hint="Estimated profit below zero" />
        <MetricTile label="Delivered units" value={String(sold)} hint={`Average order: ${data.unitsPerOrder.toFixed(1)} units`} />
      </div>

      <section className={FCARD}>
        <CardTitle action={<TextLink href="/admin/finance/costing/products">All products</TextLink>}>Lowest margins</CardTitle>
        {lowest.length === 0 ? (
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No costed products yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="border-b border-[var(--color-border-default)]">
                  <th className={TH}>Product</th>
                  <th className={`${TH} text-right`}>Price</th>
                  <th className={`${TH} text-right`}>Total cost</th>
                  <th className={`${TH} text-right`}>Est. profit</th>
                  <th className={`${TH} text-right`}>Margin</th>
                </tr>
              </thead>
              <tbody>
                {lowest.map((r) => (
                  <tr key={r.variantId} className={TR}>
                    <td className={TD}>
                      <Link href={`/admin/finance/costing/products?variant=${r.variantId}`} className="flex items-center gap-3 font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                        <ProductThumb src={r.imageUrl} />
                        <span>
                          {r.product}
                          {r.label ? ` · ${r.label}` : ""}
                        </span>
                      </Link>
                    </td>
                    <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.price)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.estimate.totalCost)}</td>
                    <td className={`${TD} text-right tabular-nums ${r.estimate.profit < 0 ? "text-[#D54033]" : ""}`}>{formatTaka(r.estimate.profit)}</td>
                    <td className={`${TD} text-right tabular-nums`}>{r.estimate.profit < 0 ? <Badge tone="error">{pct(r.estimate.marginPct)}</Badge> : pct(r.estimate.marginPct)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {openView ? (
        <RouteDrawer title={openView.title} description={openView.description} closeHref="/admin/finance/costing" size={openView.wide ? "wide" : "default"}>
          {openView.node}
        </RouteDrawer>
      ) : null}
    </div>
  );
}

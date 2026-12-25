import { PricingCalculator } from "@/components/admin/finance/pricing-calculator";
import { FCARD } from "@/components/admin/finance/ui";
import { getProductCosts } from "@/lib/finance/costing";

export default async function OrderCostsPage() {
  const data = await getProductCosts({ variantIds: [] });
  return (
    <section className={`${FCARD} @container`}>
      <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
        These apply to every product unless it has its own costs. Per-order amounts are spread over the units in an average order ({data.unitsPerOrder.toFixed(1)}).
      </p>
      <PricingCalculator variantId={null} profile={data.defaults} mainCost={0} price={0} vatRate={0} pricesIncludeVat unitsPerOrder={data.unitsPerOrder} defaultsOnly />
    </section>
  );
}

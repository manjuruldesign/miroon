import { cn } from "@/lib/cn";
import { createClient } from "@/lib/supabase/server";
import { CampaignForm, DeleteCampaignButton } from "@/components/admin/finance/bi-forms";
import { PairBarChart } from "@/components/admin/finance/charts";
import { CardTitle, FCARD, TableShell, TD, TH, TR } from "@/components/admin/finance/ui";
import { getCampaignResults } from "@/lib/finance/bi";
import { listCategories } from "@/lib/catalog/queries";
import { formatTaka, pct } from "@/lib/finance/types";
import { dhakaToday, fmtDate } from "@/lib/finance/period";

export default async function CampaignsPage() {
  const db = await createClient();
  const [results, { rows: categories }, { data: products }] = await Promise.all([
    getCampaignResults(),
    listCategories(),
    db.from("products").select("id, name, category_id").order("name"),
  ]);

  return (
    <div className="flex flex-col gap-[var(--spacing-lg)]">
      {results.length ? (
        <>
          <section className={FCARD}>
            <CardTitle>Compare campaigns</CardTitle>
            <PairBarChart
              aLabel="Net sales"
              bLabel="Net profit"
              emptyText="No campaign sales yet."
              points={results.map((r) => ({ label: r.code, a: r.grossSales - r.discounts, b: r.netProfit, extra: r.margin === null ? [] : [{ label: "Margin", value: r.margin, pct: true }] }))}
            />
          </section>
          <TableShell>
            <thead>
              <tr className="border-b border-[var(--color-border-default)]">
                <th className={TH}>Campaign</th>
                <th className={`${TH} text-right`}>Orders</th>
                <th className={`${TH} text-right`}>Gross sales</th>
                <th className={`${TH} text-right`}>Discounts</th>
                <th className={`${TH} text-right`}>Product cost</th>
                <th className={`${TH} text-right`}>Marketing</th>
                <th className={`${TH} text-right`}>Delivery</th>
                <th className={`${TH} text-right`}>Packaging</th>
                <th className={`${TH} text-right`}>Other</th>
                <th className={`${TH} text-right`}>Net profit</th>
                <th className={`${TH} text-right`}>Margin</th>
                <th className={TH} />
              </tr>
            </thead>
            <tbody>
              {results.map((r) => (
                <tr key={r.id} className={TR}>
                  <td className={TD}>
                    <span className="font-medium text-[var(--color-text-primary)]">{r.code}</span> · {r.name}
                    <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                      {fmtDate(r.start)} – {fmtDate(r.end)} · {r.products ? `${r.products} product/category pick${r.products === 1 ? "" : "s"}` : "all products"}
                    </span>
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>
                    {r.delivered}/{r.totalOrders}
                    <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{r.cancelled} cancelled</span>
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.grossSales)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.discounts)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.productCost)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.marketing)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.delivery)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.packaging)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatTaka(r.other)}</td>
                  <td className={cn(TD, "text-right font-medium tabular-nums", r.netProfit < 0 ? "text-[var(--color-status-error-text)]" : "text-[var(--color-text-primary)]")}>{formatTaka(r.netProfit)}</td>
                  <td className={`${TD} text-right tabular-nums`}>{pct(r.margin)}</td>
                  <td className={TD}>
                    <DeleteCampaignButton id={r.id} code={r.code} />
                  </td>
                </tr>
              ))}
            </tbody>
          </TableShell>
        </>
      ) : null}

      <section className={FCARD}>
        <CardTitle>New campaign</CardTitle>
        <CampaignForm
          today={dhakaToday()}
          categories={categories.map((c) => ({ id: c.id, name: c.name }))}
          products={(products ?? []).map((p) => ({ id: p.id, name: p.name, categoryId: p.category_id }))}
        />
      </section>
    </div>
  );
}

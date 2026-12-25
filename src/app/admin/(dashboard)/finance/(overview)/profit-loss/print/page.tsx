import Link from "next/link";
import { PrintButton } from "@/components/admin/orders/print-button";
import { PnlStatement } from "@/components/admin/finance/pnl-statement";
import { getFinanceSettings, getProfitAndLoss } from "@/lib/finance/queries";
import { estimateProvision } from "@/lib/finance/tax-queries";
import { PNL_BASIS, formatTaka, pct } from "@/lib/finance/types";
import { resolvePeriod } from "@/lib/finance/period";
import { orderFormOptions } from "@/lib/orders/form-options";

export const dynamic = "force-dynamic";

const PRINT_CSS = `
@media print {
  @page { size: A4; margin: 14mm; }
  body * { visibility: hidden !important; }
  #statement, #statement * { visibility: visible !important; }
  #statement { position: absolute; inset: 0 auto auto 0; width: 100%; box-shadow: none !important; border-radius: 0 !important; padding: 0 !important; }
}`;

/** Print-ready P&L. "Save as PDF" in the print dialog produces the PDF. */
export default async function PnlPrintPage({ searchParams }: { searchParams: Promise<{ period?: string; from?: string; to?: string }> }) {
  const params = await searchParams;
  const settings = await getFinanceSettings();
  const period = resolvePeriod(params, settings.fiscalYearStartMonth);
  const [{ current: cur, previous: prev }, { business }] = await Promise.all([
    getProfitAndLoss(period.from, period.to, period.prevFrom, period.prevTo),
    orderFormOptions(),
  ]);
  const [pc, pp] = await Promise.all([
    estimateProvision(period.to, cur.profitBeforeTax, cur.incomeTax),
    estimateProvision(period.prevTo, prev.profitBeforeTax, prev.incomeTax),
  ]);
  const q = new URLSearchParams({ period: period.key, from: period.from, to: period.to }).toString();

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <style>{PRINT_CSS}</style>
      <div className="flex items-center justify-between gap-[var(--spacing-md)]">
        <Link href={`/admin/finance/profit-loss?${q}`} className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]">
          ← Back to profit & loss
        </Link>
        <div className="flex items-center gap-[var(--spacing-md)]">
          <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Choose “Save as PDF” in the print dialog</span>
          <PrintButton />
        </div>
      </div>
      <article id="statement" className="mx-auto flex w-full max-w-[820px] flex-col gap-[var(--spacing-xl)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-4xl)]">
        <header className="flex items-start justify-between gap-[var(--spacing-xl)]">
          <div>
            <h1 className="text-[length:var(--text-xl)] font-medium text-[var(--color-text-primary)]">Profit & loss statement</h1>
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{period.label}</p>
            <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Compared with {period.prevLabel} · Amounts in BDT</p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/miroon-logo.svg" alt={business.name || "MIROON"} className="h-10 w-auto" />
        </header>
        <PnlStatement cur={cur} prev={prev} curLabel="This period" prevLabel="Previous" provision={{ current: pc.amount, previous: pp.amount, note: pc.note }} />
        <dl className="grid grid-cols-2 gap-[var(--spacing-md)] border-t border-[var(--color-border-subtle)] pt-[var(--spacing-lg)] text-[length:var(--text-xs)] sm:grid-cols-4">
          {[
            ["Gross margin", pct(cur.metrics.grossMargin)],
            ["Net margin", pct(cur.metrics.netMargin)],
            ["Delivered orders", String(cur.deliveredOrders)],
            ["Average order value", cur.metrics.aov === null ? "—" : formatTaka(Math.round(cur.metrics.aov))],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="text-[var(--color-text-tertiary)]">{k}</dt>
              <dd className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{v}</dd>
            </div>
          ))}
        </dl>
        <footer className="text-[length:var(--text-xxs)] leading-[var(--leading-xxs)] text-[var(--color-text-tertiary)]">
          {PNL_BASIS} Prepared from MIROON&apos;s ledger for management use. Not an audited statement.
        </footer>
      </article>
    </div>
  );
}

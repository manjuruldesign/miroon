"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/toggle";
import { Alert } from "@/components/ui/alert";
import { DrawerFooter } from "@/components/admin/route-drawer";
import { computePricing, type CostProfile } from "@/lib/finance/pricing";
import { resetCostProfile, saveCostProfile } from "@/lib/finance/costing-actions";
import { formatTaka } from "@/lib/finance/types";

type Field = { key: keyof CostProfile; label: string; hint?: string; pct?: boolean };

const ORDER_FIELDS: Field[] = [
  { key: "packaging", label: "Packaging per order" },
  { key: "outboundDelivery", label: "Delivery you pay the courier", hint: "Per order" },
  { key: "customerDeliveryCharge", label: "Delivery charge the customer pays", hint: "Income, kept separate; only the shortfall is a cost" },
  { key: "marketingPerOrder", label: "Marketing per order", hint: "Ad spend ÷ orders" },
  { key: "otherPerUnit", label: "Other cost per unit" },
];
const PCT_FIELDS: Field[] = [
  { key: "codFeePct", label: "COD charge", pct: true },
  { key: "gatewayFeePct", label: "Payment gateway fee", pct: true },
  { key: "returnAllowancePct", label: "Return and damage allowance", pct: true, hint: "Share of sales lost to returns" },
  { key: "targetMarginPct", label: "Target profit margin", pct: true, hint: "Used for the recommended price" },
];

const num = (s: string) => {
  const v = Number(s);
  return Number.isFinite(v) ? v : 0;
};

export function PricingCalculator({
  variantId,
  profile,
  hasOverride = false,
  mainCost,
  price,
  vatRate,
  pricesIncludeVat,
  unitsPerOrder,
  defaultsOnly = false,
}: {
  /** Null edits the defaults every product uses. */
  variantId: string | null;
  profile: CostProfile;
  hasOverride?: boolean;
  mainCost: number;
  price: number;
  vatRate: number;
  pricesIncludeVat: boolean;
  unitsPerOrder: number;
  /** Defaults editor: no product, so no price maths. */
  defaultsOnly?: boolean;
}) {
  const router = useRouter();
  const [vals, setVals] = React.useState<Record<keyof CostProfile, string>>(
    () => Object.fromEntries(Object.entries(profile).map(([k, v]) => [k, String(v)])) as Record<keyof CostProfile, string>
  );
  const [p, setP] = React.useState(String(price));
  const [cost, setCost] = React.useState(String(Math.round(mainCost * 100) / 100));
  const [rate, setRate] = React.useState(String(vatRate));
  const [incl, setIncl] = React.useState(pricesIncludeVat);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = React.useTransition();

  const prof = Object.fromEntries(Object.entries(vals).map(([k, v]) => [k, num(v)])) as unknown as CostProfile;
  const r = computePricing({ ...prof, mainCost: num(cost), price: num(p), vatRate: num(rate), pricesIncludeVat: incl, unitsPerOrder });

  const save = () =>
    start(async () => {
      const res = await saveCostProfile(variantId, prof);
      setMsg(res.success ? { ok: true, text: variantId ? "Saved costs for this product." : "Saved default costs." } : { ok: false, text: res.error });
      if (res.success) router.refresh();
    });
  const reset = () =>
    start(async () => {
      if (!variantId) return;
      const res = await resetCostProfile(variantId);
      setMsg(res.success ? { ok: true, text: "This product uses the default costs again." } : { ok: false, text: res.error });
      if (res.success) router.refresh();
    });

  const field = (f: Field) => (
    <Input
      key={f.key}
      label={f.pct ? `${f.label} (%)` : `${f.label} (৳)`}
      hint={f.hint}
      type="number"
      inputMode="decimal"
      min={0}
      step="0.01"
      value={vals[f.key]}
      onChange={(e) => setVals((v) => ({ ...v, [f.key]: e.target.value }))}
    />
  );

  const line = (label: string, v: number, strong = false) => (
    <div className={`flex justify-between gap-[var(--spacing-md)] ${strong ? "border-t border-[var(--color-border-subtle)] pt-[var(--spacing-md)] font-medium text-[var(--color-text-primary)]" : "text-[var(--color-text-secondary)]"}`}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{formatTaka(v)}</dd>
    </div>
  );

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      {!defaultsOnly ? (
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] @xl:grid-cols-3">
          <Input label="Selling price (৳)" type="number" min={0} step="0.01" value={p} onChange={(e) => setP(e.target.value)} hint="Try a price; this doesn't change the product" />
          <Input label="Main cost per unit (৳)" type="number" min={0} step="0.01" value={cost} onChange={(e) => setCost(e.target.value)} hint="Weighted average landed cost" />
          <Input label="VAT rate (%)" type="number" min={0} max={100} step="0.01" value={rate} onChange={(e) => setRate(e.target.value)} hint="From your tax rules" />
          <div className="@xl:col-span-3">
            <Toggle checked={incl} onCheckedChange={setIncl} label="Selling price includes VAT" description="Off: VAT is added on top at checkout" />
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] @xl:grid-cols-2">{ORDER_FIELDS.map(field)}</div>
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] @xl:grid-cols-2">{PCT_FIELDS.map(field)}</div>
      {defaultsOnly ? null : (
        <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
          Per-order costs are spread over {unitsPerOrder.toFixed(1)} units, the average delivered order.
        </p>
      )}

      {!defaultsOnly ? (
        <section className="flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-2xl)] border border-[var(--color-border-subtle)] p-[var(--spacing-xl)]">
          <h3 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">Per unit</h3>
          <dl className="flex flex-col gap-[var(--spacing-sm)] text-[length:var(--text-sm)]">
            {line("Customer pays", r.customerPays)}
            {line("VAT", r.vat)}
            {line("Net revenue", r.netRevenue, true)}
            {line("Main cost", r.mainCost)}
            {line("Packaging", r.packaging)}
            {line("Delivery (business-paid shortfall)", r.delivery)}
            {line("Payment and COD fees", r.paymentFees)}
            {line("Marketing", r.marketing)}
            {line("Return allowance", r.returnAllowance)}
            {line("Other", r.other)}
            {line("Total cost", r.totalCost, true)}
            {line("Expected profit", r.profit, true)}
          </dl>
          <div className="grid grid-cols-1 gap-[var(--spacing-md)] @xl:grid-cols-3">
            {[
              ["Margin", r.marginPct === null ? "—" : `${r.marginPct.toFixed(1)}%`],
              ["Break-even price", r.breakEvenPrice === null ? "Not reachable" : formatTaka(r.breakEvenPrice)],
              ["Recommended price", r.recommendedPrice === null ? "Lower the target" : formatTaka(r.recommendedPrice)],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-[var(--spacing-xxs)] rounded-[var(--radius-xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-lg)]">
                <span className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{k}</span>
                <span className={`text-[length:var(--text-md)] font-medium tabular-nums ${k === "Margin" && r.profit < 0 ? "text-[#D54033]" : "text-[var(--color-text-primary)]"}`}>{v}</span>
              </div>
            ))}
          </div>
          <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
            Break-even and recommended prices use the same VAT basis as the selling price ({incl ? "VAT included" : "before VAT"}). Margin is profit ÷ net revenue.
          </p>
        </section>
      ) : null}

      {msg ? <Alert status={msg.ok ? "success" : "error"} title={msg.text} /> : null}
      <DrawerFooter>
        <div className="flex w-full flex-wrap items-center justify-end gap-[var(--spacing-md)]">
          {variantId && hasOverride ? (
            <Button type="button" variant="secondary" size="small" onClick={reset} disabled={pending}>
              Use default costs
            </Button>
          ) : null}
          <Button type="button" size="small" onClick={save} disabled={pending}>
            {pending ? "Saving…" : variantId ? "Save costs for this product" : "Save default costs"}
          </Button>
        </div>
      </DrawerFooter>
    </div>
  );
}

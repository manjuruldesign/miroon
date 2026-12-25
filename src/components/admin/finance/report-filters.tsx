"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui/select";
import { DateField } from "@/components/ui/date-picker";
import { Button } from "@/components/ui/button";
import { PERIOD_OPTIONS, type PeriodKey } from "@/lib/finance/period";

type Opt = { value: string; label: string };

/** Filter bar for a report. Only the filters the report supports are shown. */
export function ReportFilters({
  filters,
  period,
  from,
  to,
  asOf,
  accounts,
  groups,
  categories,
}: {
  filters: string[];
  period: PeriodKey;
  from: string;
  to: string;
  asOf: string;
  accounts: Opt[];
  groups: Opt[];
  categories: Opt[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [key, setKey] = React.useState<PeriodKey>(period);
  const [f, setF] = React.useState(from);
  const [t, setT] = React.useState(to);

  function go(next: Record<string, string | null>) {
    const q = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (!v) q.delete(k);
      else q.set(k, v);
    }
    router.push(`${pathname}?${q.toString()}`);
  }

  if (!filters.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-[var(--spacing-md)]">
      {filters.includes("period") ? (
        <>
          <Select
            aria-label="Period"
            value={key}
            containerClassName="w-[200px]"
            onChange={(e) => {
              const v = e.target.value as PeriodKey;
              setKey(v);
              if (v !== "custom") go({ period: v, from: null, to: null });
            }}
            options={PERIOD_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
          />
          {key === "custom" ? (
            <>
              <DateField value={f} onChange={setF} max={t || undefined} containerClassName="w-[180px]" placeholder="From" aria-label="From" />
              <DateField value={t} onChange={setT} min={f || undefined} containerClassName="w-[180px]" placeholder="To" aria-label="To" />
              <Button size="small" variant="secondary" disabled={!f || !t} onClick={() => go({ period: "custom", from: f, to: t })}>
                Apply
              </Button>
            </>
          ) : null}
        </>
      ) : null}
      {filters.includes("asOf") ? (
        <DateField value={asOf} onChange={(d) => go({ asOf: d })} containerClassName="w-[200px]" aria-label="As of date" placeholder="As of" />
      ) : null}
      {filters.includes("account") ? (
        <Select aria-label="Account" value={params.get("account") ?? "all"} containerClassName="w-[240px]" onChange={(e) => go({ account: e.target.value === "all" ? null : e.target.value })} options={[{ value: "all", label: "All money accounts" }, ...accounts]} />
      ) : null}
      {filters.includes("expenseGroup") ? (
        <Select aria-label="Category" value={params.get("group") ?? "all"} containerClassName="w-[240px]" onChange={(e) => go({ group: e.target.value === "all" ? null : e.target.value })} options={[{ value: "all", label: "All categories" }, ...groups]} />
      ) : null}
      {filters.includes("category") ? (
        <Select aria-label="Product category" value={params.get("category") ?? "all"} containerClassName="w-[220px]" onChange={(e) => go({ category: e.target.value === "all" ? null : e.target.value })} options={[{ value: "all", label: "All product categories" }, ...categories]} />
      ) : null}
    </div>
  );
}

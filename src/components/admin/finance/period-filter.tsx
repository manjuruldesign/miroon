"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui/select";
import { DateField } from "@/components/ui/date-picker";
import { Button } from "@/components/ui/button";
import { PERIOD_OPTIONS, type PeriodKey } from "@/lib/finance/period";

/** Period picker shared by Finance pages. Writes ?period=&from=&to= and keeps other params. */
export function PeriodFilter({
  period,
  from,
  to,
  extra,
}: {
  period: PeriodKey;
  from: string;
  to: string;
  extra?: { name: string; value: string; options: { value: string; label: string }[]; label: string };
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
      if (v === null || v === "") q.delete(k);
      else q.set(k, v);
    }
    q.delete("page");
    router.push(`${pathname}?${q.toString()}`);
  }

  return (
    <div className="flex flex-wrap items-center gap-[var(--spacing-md)]">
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
          <DateField value={f} onChange={(v) => setF(v)} max={t || undefined} containerClassName="w-[180px]" placeholder="From" />
          <DateField value={t} onChange={(v) => setT(v)} min={f || undefined} containerClassName="w-[180px]" placeholder="To" />
          <Button size="small" variant="secondary" disabled={!f || !t} onClick={() => go({ period: "custom", from: f, to: t })}>
            Apply
          </Button>
        </>
      ) : null}
      {extra ? (
        <Select
          aria-label={extra.label}
          value={extra.value}
          containerClassName="w-[160px]"
          onChange={(e) => go({ [extra.name]: e.target.value })}
          options={extra.options}
        />
      ) : null}
    </div>
  );
}

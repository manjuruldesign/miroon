"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DateField } from "@/components/ui/date-picker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert } from "@/components/ui/alert";
import { recordCodSettlement } from "@/lib/finance/cod-actions";
import { formatTaka, fromPaisa, toPaisa } from "@/lib/finance/types";
import { TD, TH } from "@/components/admin/finance/ui";

export interface CodFormOrder {
  orderId: string;
  orderNo: number;
  courier: string;
  customer: string | null;
  tracking: string | null;
  outstanding: number;
  ageDays: number;
}

type Row = { on: boolean; collected: string; shortfall: "owed" | "write_off" };

const p = (s: string) => {
  const n = Number(s);
  return Number.isFinite(n) ? fromPaisa(toPaisa(n)) : NaN;
};

export function CodSettlementForm({
  orders,
  couriers,
  noCourierLabel,
  depositAccounts,
  today,
  initialCourier,
}: {
  orders: CodFormOrder[];
  couriers: string[];
  noCourierLabel: string;
  depositAccounts: { id: string; name: string }[];
  today: string;
  initialCourier?: string;
}) {
  const router = useRouter();
  const [courier, setCourier] = React.useState(initialCourier && couriers.includes(initialCourier) ? initialCourier : couriers[0] ?? "");
  const [courierName, setCourierName] = React.useState("");
  const [rows, setRows] = React.useState<Record<string, Row>>({});
  const [fee, setFee] = React.useState("");
  const [dep, setDep] = React.useState(depositAccounts[0]?.id ?? "");
  const [date, setDate] = React.useState(today);
  const [reference, setReference] = React.useState("");
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = React.useTransition();

  const list = orders.filter((o) => o.courier === courier);
  const row = (o: CodFormOrder): Row => rows[o.orderId] ?? { on: false, collected: String(o.outstanding), shortfall: "owed" };
  const patch = (id: string, base: Row, next: Partial<Row>) => setRows((r) => ({ ...r, [id]: { ...base, ...next } }));

  const picked = list.filter((o) => row(o).on);
  let collected = 0;
  let written = 0;
  let owed = 0;
  let invalid: string | null = null;
  for (const o of picked) {
    const r = row(o);
    const got = p(r.collected);
    if (!(got >= 0) || got > o.outstanding) {
      invalid = `Order #${o.orderNo}: collected must be between ৳0 and ${formatTaka(o.outstanding)}.`;
      continue;
    }
    const short = fromPaisa(toPaisa(o.outstanding - got));
    if (got === 0 && (short === 0 || r.shortfall === "owed")) invalid = `Order #${o.orderNo}: nothing collected. Untick it, or write the amount off.`;
    collected += got;
    if (short > 0) {
      if (r.shortfall === "write_off") written += short;
      else owed += short;
    }
  }
  const feeN = fee.trim() === "" ? 0 : p(fee);
  const received = fromPaisa(toPaisa(collected - (feeN || 0)));
  if (!invalid && !(feeN >= 0)) invalid = "The courier charge can't be negative.";
  if (!invalid && received < 0) invalid = "The courier charge is more than the cash collected.";

  const allOn = list.length > 0 && list.every((o) => row(o).on);
  const toggleAll = () => {
    const next = { ...rows };
    for (const o of list) next[o.orderId] = { ...row(o), on: !allOn };
    setRows(next);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const name = courier === noCourierLabel ? courierName.trim() : courier;
    if (!name) return setMsg({ ok: false, text: "Name the courier that paid out." });
    if (!picked.length) return setMsg({ ok: false, text: "Tick the orders this payout covers." });
    if (invalid) return setMsg({ ok: false, text: invalid });
    start(async () => {
      const r = await recordCodSettlement({
        courier: name,
        settledOn: date,
        depositAccountId: dep,
        fee: feeN || 0,
        reference,
        lines: picked.map((o) => ({ orderId: o.orderId, collected: p(row(o).collected), shortfall: row(o).shortfall })),
      });
      if (!r.success) return setMsg({ ok: false, text: r.error });
      setMsg({ ok: true, text: `Settlement recorded · ${picked.length} order${picked.length === 1 ? "" : "s"} cleared.` });
      setRows({});
      setFee("");
      setReference("");
      router.refresh();
    });
  };

  if (!couriers.length) {
    return (
      <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
        No COD orders waiting for payout.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-[var(--spacing-xl)]">
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] md:grid-cols-2">
        <Select
          label="Courier"
          value={courier}
          onChange={(e) => {
            setCourier(e.target.value);
            setMsg(null);
          }}
          options={couriers.map((c) => ({ value: c, label: c }))}
        />
        {courier === noCourierLabel ? (
          <Input label="Courier name" value={courierName} onChange={(e) => setCourierName(e.target.value)} required maxLength={80} placeholder="e.g. Steadfast" />
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-[var(--radius-2xl)] border border-[var(--color-border-default)]">
        <table className="w-full min-w-[760px] text-left">
          <thead>
            <tr className="border-b border-[var(--color-border-default)]">
              <th className={TH}>
                <Checkbox aria-label="Select all orders" checked={allOn} onChange={toggleAll} />
              </th>
              <th className={TH}>Order</th>
              <th className={TH}>Delivered</th>
              <th className={`${TH} text-right`}>Due from courier</th>
              <th className={TH}>Collected (৳)</th>
              <th className={TH}>If short</th>
            </tr>
          </thead>
          <tbody>
            {list.map((o) => {
              const r = row(o);
              const got = p(r.collected);
              const short = r.on && got >= 0 && got < o.outstanding;
              return (
                <tr key={o.orderId} className="border-b border-[var(--color-border-default)] last:border-b-0">
                  <td className={TD}>
                    <Checkbox aria-label={`Include order #${o.orderNo}`} checked={r.on} onChange={() => patch(o.orderId, r, { on: !r.on })} />
                  </td>
                  <td className={TD}>
                    <span className="font-medium text-[var(--color-text-primary)]">#{o.orderNo}</span>
                    <span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                      {[o.customer, o.tracking].filter(Boolean).join(" · ") || "—"}
                    </span>
                  </td>
                  <td className={TD}>{o.ageDays === 0 ? "Today" : `${o.ageDays} day${o.ageDays === 1 ? "" : "s"} ago`}</td>
                  <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(o.outstanding)}</td>
                  <td className={TD}>
                    <Input
                      aria-label={`Cash collected for order #${o.orderNo}`}
                      type="number"
                      min="0"
                      step="0.01"
                      max={o.outstanding}
                      size="sm"
                      disabled={!r.on}
                      value={r.collected}
                      onChange={(e) => patch(o.orderId, r, { collected: e.target.value })}
                    />
                  </td>
                  <td className={TD}>
                    {short ? (
                      <Select
                        aria-label={`What happens to the shortfall on order #${o.orderNo}`}
                        value={r.shortfall}
                        onChange={(e) => patch(o.orderId, r, { shortfall: e.target.value as Row["shortfall"] })}
                        options={[
                          { value: "owed", label: `Still owed (${formatTaka(fromPaisa(toPaisa(o.outstanding - got)))})` },
                          { value: "write_off", label: `Write off ${formatTaka(fromPaisa(toPaisa(o.outstanding - got)))}` },
                        ]}
                      />
                    ) : (
                      <span className="text-[var(--color-text-tertiary)]">—</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] md:grid-cols-2 xl:grid-cols-4">
        <Input label="Courier charge (৳)" type="number" min="0" step="0.01" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="0" hint="Delivery and COD charges taken from the payout." />
        <Select label="Deposited to" value={dep} onChange={(e) => setDep(e.target.value)} options={depositAccounts.map((a) => ({ value: a.id, label: a.name }))} />
        <DateField label="Payout date" value={date} onChange={setDate} max={today} required />
        <Input label="Payout reference" value={reference} onChange={(e) => setReference(e.target.value)} optional maxLength={80} placeholder="e.g. invoice or transfer ID" />
      </div>

      <dl className="grid grid-cols-2 gap-[var(--spacing-md)] rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-lg)] text-[length:var(--text-sm)] md:grid-cols-5">
        {[
          ["Orders", String(picked.length)],
          ["Cash collected", formatTaka(collected)],
          ["Courier charge", formatTaka(feeN || 0)],
          ["Written off", formatTaka(written)],
          ["Should reach your account", formatTaka(Math.max(0, received))],
        ].map(([k, v]) => (
          <div key={k} className="flex flex-col gap-[var(--spacing-xxs)]">
            <dt className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{k}</dt>
            <dd className="font-medium tabular-nums text-[var(--color-text-primary)]">{v}</dd>
          </div>
        ))}
      </dl>
      {owed > 0 ? (
        <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
          {formatTaka(owed)} stays on the courier&rsquo;s balance and shows here until a later payout covers it.
        </p>
      ) : null}

      {msg ? <Alert status={msg.ok ? "success" : "error"} title={msg.text} /> : null}
      <Button type="submit" disabled={pending || !depositAccounts.length} className="self-start">
        {pending ? "Recording…" : "Record settlement"}
      </Button>
    </form>
  );
}

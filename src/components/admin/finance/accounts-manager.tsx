"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DateField } from "@/components/ui/date-picker";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { Add } from "@/lib/iconsax";
import { addAccount, recordOpeningBalance, saveFinanceSettings } from "@/lib/finance/actions";
import type { FinanceSettings } from "@/lib/finance/types";

export function AddAccountForm() {
  const router = useRouter();
  const [name, setName] = React.useState("");
  const [subtype, setSubtype] = React.useState<"bank" | "cash" | "mfs" | "gateway">("bank");
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = React.useTransition();
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await addAccount({ name, subtype });
          if (!r.success) return setMsg({ ok: false, text: r.error });
          setMsg({ ok: true, text: `${name} added.` });
          setName("");
          router.refresh();
        });
      }}
    >
      {msg ? <Alert status={msg.ok ? "success" : "error"} title={msg.text} /> : null}
      <Input label="Account name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="e.g. City Bank current account" required />
      <Select
        label="Type"
        value={subtype}
        onChange={(e) => setSubtype(e.target.value as typeof subtype)}
        options={[
          { value: "bank", label: "Bank account" },
          { value: "mfs", label: "Mobile banking (bKash, Nagad, Rocket)" },
          { value: "cash", label: "Cash" },
          { value: "gateway", label: "Payment gateway" },
        ]}
      />
      <Button type="submit" size="small" disabled={pending || !name.trim()} className="self-start">
        <Add size={18} color="currentColor" />
        {pending ? "Adding…" : "Add account"}
      </Button>
    </form>
  );
}

export function OpeningBalanceForm({ accounts, today }: { accounts: { id: string; name: string }[]; today: string }) {
  const router = useRouter();
  const [accountId, setAccountId] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [date, setDate] = React.useState(today);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = React.useTransition();
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await recordOpeningBalance({ accountId, amount: Number(amount), date });
          if (!r.success) return setMsg({ ok: false, text: r.error });
          setMsg({ ok: true, text: "Opening balance posted." });
          setAmount("");
          router.refresh();
        });
      }}
    >
      {msg ? <Alert status={msg.ok ? "success" : "error"} title={msg.text} /> : null}
      <Select label="Account" value={accountId} onChange={(e) => setAccountId(e.target.value)} placeholder="Choose an account" options={accounts.map((a) => ({ value: a.id, label: a.name }))} required />
      <Input label="Balance on that date (৳)" type="number" inputMode="decimal" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
      <DateField label="As of" value={date} onChange={(d) => setDate(d)} max={today} />
      <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Use once per account, for money held before you started.</p>
      <Button type="submit" size="small" disabled={pending || !accountId || !(Number(amount) > 0)} className="self-start">
        {pending ? "Posting…" : "Post opening balance"}
      </Button>
    </form>
  );
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export function FinanceSettingsForm({ initial }: { initial: FinanceSettings }) {
  const router = useRouter();
  const toStr = (v: number | null) => (v === null ? "" : String(v));
  const [v, setV] = React.useState<Record<keyof FinanceSettings, string>>(
    Object.fromEntries(Object.entries(initial).map(([k, x]) => [k, toStr(x as number | null)])) as Record<keyof FinanceSettings, string>
  );
  const set = (k: keyof FinanceSettings) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((p) => ({ ...p, [k]: e.target.value }));
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = React.useTransition();
  const num = (k: keyof FinanceSettings) => (v[k] === "" ? null : Number(v[k]));
  const section = (title: string, hint: string) => (
    <div className="md:col-span-2">
      <h3 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">{title}</h3>
      <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{hint}</p>
    </div>
  );
  const field = (k: keyof FinanceSettings, label: string, hint?: string, opts: { optional?: boolean; step?: string } = {}) => (
    <Input label={label} type="number" min="0" step={opts.step ?? "1"} value={v[k]} onChange={set(k)} optional={opts.optional} hint={hint} />
  );
  const allocTotal = Number(v.founderRewardPct || 0) + Number(v.reinvestmentPct || 0) + Number(v.reservePct || 0);

  return (
    <form
      className="flex flex-col gap-[var(--spacing-xl)]"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const payload = Object.fromEntries((Object.keys(v) as (keyof FinanceSettings)[]).map((k) => [k, num(k)])) as unknown as FinanceSettings;
          const r = await saveFinanceSettings(payload);
          setMsg(r.success ? { ok: true, text: "Finance settings saved." } : { ok: false, text: r.error });
          if (r.success) router.refresh();
        });
      }}
    >
      {msg ? <Alert status={msg.ok ? "success" : "error"} title={msg.text} /> : null}
      <div className="grid grid-cols-1 gap-[var(--spacing-xl)] md:grid-cols-2">
        {section("General", "Currency and accounting method are fixed for MIROON.")}
        <Input label="Business currency" value="BDT (৳)" disabled />
        <Input label="Accounting method" value="Accrual, sales on delivery" disabled hint="Cash flow pages show the cash view." />
        <Select
          label="Fiscal year starts in"
          value={v.fiscalYearStartMonth}
          onChange={set("fiscalYearStartMonth")}
          options={MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))}
          hint="Bangladesh's income year runs July to June."
        />
        {field("minCashReserve", "Minimum cash reserve (৳)", "Critical alert below this. 0 turns it off.")}

        {section("Risk limits", "Leave a limit empty to switch that check off.")}
        {field("marketingCapPct", "Marketing limit (% of net sales)", undefined, { optional: true, step: "0.1" })}
        {field("maxInventoryInvestment", "Maximum inventory at cost (৳)", undefined, { optional: true })}
        {field("maxReturnRatePct", "Maximum return rate (%)", undefined, { optional: true, step: "0.1" })}
        {field("maxCancellationRatePct", "Maximum cancellation rate (%)", undefined, { optional: true, step: "0.1" })}
        {field("maxCodRejectionRatePct", "Maximum COD refusal rate (%)", undefined, { optional: true, step: "0.1" })}
        {field("minProductMarginPct", "Minimum product gross margin (%)", undefined, { optional: true, step: "0.1" })}
        {field("maxMonthlyWithdrawals", "Maximum owner withdrawals per 30 days (৳)", "Withdrawals above profit are always flagged.", { optional: true })}
        {field("missingReceiptAbove", "Flag payments without a receipt from (৳)", undefined, { optional: true })}

        {section("Planning assumptions", "Used for the cash forecast and ageing.")}
        {field("codSettlementDays", "COD settles after (days)")}
        {field("supplierTermsDays", "Suppliers are paid after (days)")}
        {field("slowMovingDays", "Slow-moving after no sale for (days)")}
        {field("deadStockDays", "Dead stock after no sale for (days)")}

        {section("Profit allocation", `Default split when you allocate profit. Must add up to 100% (now ${allocTotal}%).`)}
        {field("founderRewardPct", "Founder reward (%)", undefined, { step: "0.1" })}
        {field("reinvestmentPct", "Reinvestment (%)", undefined, { step: "0.1" })}
        {field("reservePct", "Reserve (%)", undefined, { step: "0.1" })}
      </div>
      <Button type="submit" size="small" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}

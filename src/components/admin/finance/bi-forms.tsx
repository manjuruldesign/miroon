"use client";

import * as React from "react";
import { XClose } from "@/components/ui/x-close";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DateField } from "@/components/ui/date-picker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert } from "@/components/ui/alert";
import { Add, Refresh2, TickCircle, Trash} from "@/lib/iconsax";
import {
  copyBudgets,
  deleteAllocation,
  deleteCampaign,
  deletePlannedItem,
  runRiskScan,
  saveAllocation,
  saveBudgets,
  saveCampaign,
  savePlannedItem,
  saveTargets,
  setPlannedStatus,
  setRiskStatus,
} from "@/lib/finance/bi-actions";
import { formatTaka } from "@/lib/finance/types";

type Msg = { ok: boolean; text: string } | null;

function useAction() {
  const router = useRouter();
  const [msg, setMsg] = React.useState<Msg>(null);
  const [pending, start] = React.useTransition();
  const run = (fn: () => Promise<{ success: boolean; error?: string }>, okText: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.success) return setMsg({ ok: false, text: r.error ?? "Something went wrong." });
      setMsg({ ok: true, text: okText });
      after?.();
      router.refresh();
    });
  return { msg, setMsg, pending, run };
}
const Feedback = ({ msg }: { msg: Msg }) => (msg ? <Alert status={msg.ok ? "success" : "error"} title={msg.text} /> : null);

function Modal({ title, children, onClose, footer }: { title: string; children: React.ReactNode; onClose: () => void; footer?: React.ReactNode }) {
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-[600px] flex-col gap-[var(--spacing-lg)] overflow-y-auto rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-[length:var(--text-lg)] font-medium">{title}</h2>
          <XClose onClick={onClose} />
        </div>
        {children}
        {footer ? <div className="flex justify-end gap-2">{footer}</div> : null}
      </div>
    </div>
  );
}

// ───────────────────────── Risks ─────────────────────────

export function RunScanButton() {
  const { msg, pending, run } = useAction();
  return (
    <div className="flex items-center gap-[var(--spacing-md)]">
      {msg && !msg.ok ? <span className="text-[length:var(--text-xs)] text-[var(--color-status-error-text)]">{msg.text}</span> : null}
      <Button size="small" variant="secondary" disabled={pending} onClick={() => run(runRiskScan, "Scan complete.")}>
        <Refresh2 size={18} color="currentColor" className={pending ? "animate-spin" : undefined} />
        {pending ? "Scanning…" : "Scan now"}
      </Button>
    </div>
  );
}

export function RiskActions({ id, status, title }: { id: string; status: string; title: string }) {
  const [open, setOpen] = React.useState(false);
  const [note, setNote] = React.useState("");
  const { msg, pending, run } = useAction();
  return (
    <div className="flex flex-wrap items-center gap-[var(--spacing-md)]">
      {status === "open" ? (
        <Button size="xsmall" variant="secondary" disabled={pending} onClick={() => run(() => setRiskStatus(id, "in_progress"), "Marked in progress.")}>
          Acknowledge
        </Button>
      ) : null}
      {status !== "resolved" ? (
        <Button size="xsmall" variant="secondary" disabled={pending} onClick={() => setOpen(true)}>
          <TickCircle size={16} color="currentColor" />
          Resolve
        </Button>
      ) : (
        <Button size="xsmall" variant="tertiary" disabled={pending} onClick={() => run(() => setRiskStatus(id, "open"), "Reopened.")}>
          Reopen
        </Button>
      )}
      {open ? (
        <Modal
          title={`Resolve “${title}”`}
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button size="small" variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button size="small" disabled={pending} onClick={() => run(() => setRiskStatus(id, "resolved", note), "Resolved.", () => setOpen(false))}>
                Resolve
              </Button>
            </>
          }
        >
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Stays resolved until the issue clears and returns.</p>
          <Feedback msg={msg} />
          <Textarea label="What did you do?" value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={500} />
        </Modal>
      ) : null}
    </div>
  );
}

// ───────────────────────── Planned items ─────────────────────────

const PLAN_CATEGORIES = [
  { value: "inventory_purchase", label: "Inventory purchase", dir: "out" },
  { value: "supplier_payment", label: "Supplier payment", dir: "out" },
  { value: "recurring_expense", label: "Recurring expense", dir: "out" },
  { value: "tax", label: "Tax payment", dir: "out" },
  { value: "owner_withdrawal", label: "Owner withdrawal", dir: "out" },
  { value: "customer_payment", label: "Expected customer payment", dir: "in" },
  { value: "capital", label: "Owner capital", dir: "in" },
  { value: "other", label: "Other", dir: "either" },
];

export function PlannedItemForm({ today }: { today: string }) {
  const [title, setTitle] = React.useState("");
  const [cat, setCat] = React.useState("inventory_purchase");
  const [dir, setDir] = React.useState<"in" | "out">("out");
  const [amount, setAmount] = React.useState("");
  const [date, setDate] = React.useState("");
  const [rec, setRec] = React.useState("none");
  const { msg, pending, run } = useAction();
  const c = PLAN_CATEGORIES.find((x) => x.value === cat)!;
  const direction = c.dir === "either" ? dir : (c.dir as "in" | "out");
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => savePlannedItem({ title: title || c.label, direction, category: cat, amount: Number(amount), expectedDate: date, recurrence: rec }), "Planned item added.", () => {
          setTitle("");
          setAmount("");
          setDate("");
        });
      }}
    >
      <Feedback msg={msg} />
      <Select label="What" value={cat} onChange={(e) => setCat(e.target.value)} options={PLAN_CATEGORIES.map((x) => ({ value: x.value, label: x.label }))} />
      {c.dir === "either" ? (
        <Select
          label="Direction"
          value={dir}
          onChange={(e) => setDir(e.target.value as "in" | "out")}
          options={[
            { value: "out", label: "Money out" },
            { value: "in", label: "Money in" },
          ]}
        />
      ) : null}
      <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} optional maxLength={160} placeholder={c.label} />
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] md:grid-cols-2">
        <Input label="Amount (৳)" type="number" min="0.01" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
        <DateField label="Expected date" value={date} onChange={setDate} min={today} required />
      </div>
      <Select
        label="Repeats"
        value={rec}
        onChange={(e) => setRec(e.target.value)}
        options={[
          { value: "none", label: "Doesn't repeat" },
          { value: "monthly", label: "Every month" },
          { value: "quarterly", label: "Every quarter" },
          { value: "yearly", label: "Every year" },
        ]}
        hint="Rent, software and salaries usually repeat monthly."
      />
      <Button type="submit" size="small" disabled={pending || !date} className="self-start">
        <Add size={18} color="currentColor" />
        Add to plan
      </Button>
    </form>
  );
}

export function PlannedItemActions({ id, recurring }: { id: string; recurring: boolean }) {
  const { pending, run } = useAction();
  return (
    <div className="flex items-center gap-[var(--spacing-md)]">
      <Button size="xsmall" variant="tertiary" disabled={pending} onClick={() => run(() => setPlannedStatus(id, "done"), "Updated.")}>
        {recurring ? "Done, next one" : "Done"}
      </Button>
      <button type="button" aria-label="Delete planned item" disabled={pending} onClick={() => run(() => deletePlannedItem(id), "Deleted.")} className="text-[var(--color-text-tertiary)] hover:text-[var(--color-status-error-text)]">
        <Trash size={18} color="currentColor" />
      </button>
    </div>
  );
}

// ───────────────────────── Budgets and targets ─────────────────────────

export function BudgetEditor({ month, rows, prevMonth }: { month: string; rows: { area: string; label: string; budget: number | null; actual: number }[]; prevMonth: string }) {
  const [vals, setVals] = React.useState<Record<string, string>>(Object.fromEntries(rows.map((r) => [r.area, r.budget === null ? "" : String(r.budget)])));
  const { msg, pending, run } = useAction();
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveBudgets(month, rows.map((r) => ({ area: r.area, amount: vals[r.area] === "" ? null : Number(vals[r.area]) }))), "Budget saved.");
      }}
    >
      <Feedback msg={msg} />
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] md:grid-cols-2">
        {rows.map((r) => (
          <Input key={r.area} label={r.label} type="number" min="0" step="1" value={vals[r.area]} onChange={(e) => setVals((p) => ({ ...p, [r.area]: e.target.value }))} placeholder="No budget" />
        ))}
      </div>
      <div className="flex flex-wrap gap-[var(--spacing-md)]">
        <Button type="submit" size="small" disabled={pending}>
          Save budget
        </Button>
        <Button type="button" size="small" variant="secondary" disabled={pending} onClick={() => run(() => copyBudgets(prevMonth, month), "Copied last month's budget.")}>
          Copy last month
        </Button>
      </div>
    </form>
  );
}

export function TargetsEditor({ month, rows }: { month: string; rows: { metric: string; label: string; target: number | null; money: boolean }[] }) {
  const [vals, setVals] = React.useState<Record<string, string>>(Object.fromEntries(rows.map((r) => [r.metric, r.target === null ? "" : String(r.target)])));
  const { msg, pending, run } = useAction();
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveTargets(month, rows.map((r) => ({ metric: r.metric, target: vals[r.metric] === "" ? null : Number(vals[r.metric]) }))), "Targets saved.");
      }}
    >
      <Feedback msg={msg} />
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] md:grid-cols-2">
        {rows.map((r) => (
          <Input key={r.metric} label={`${r.label}${r.money ? " (৳)" : ""}`} type="number" min="0" step="1" value={vals[r.metric]} onChange={(e) => setVals((p) => ({ ...p, [r.metric]: e.target.value }))} placeholder="No target" />
        ))}
      </div>
      <Button type="submit" size="small" disabled={pending} className="self-start">
        Save targets
      </Button>
    </form>
  );
}

// ───────────────────────── Campaigns ─────────────────────────

export function CampaignForm({
  categories,
  products,
  today,
}: {
  categories: { id: string; name: string }[];
  products: { id: string; name: string; categoryId: string | null }[];
  today: string;
}) {
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [start, setStart] = React.useState(today);
  const [end, setEnd] = React.useState("");
  const [cats, setCats] = React.useState<string[]>([]);
  const [prods, setProds] = React.useState<string[]>([]);
  const [q, setQ] = React.useState("");
  const { msg, pending, run } = useAction();
  const toggle = (arr: string[], id: string) => (arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id]);
  const shown = products.filter((p) => !q || p.name.toLowerCase().includes(q.toLowerCase())).slice(0, 40);
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveCampaign({ code, name, start, end, productIds: prods, categoryIds: cats }), "Campaign added.", () => {
          setCode("");
          setName("");
          setCats([]);
          setProds([]);
        });
      }}
    >
      <Feedback msg={msg} />
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] md:grid-cols-2">
        <Input label="Campaign ID" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required maxLength={24} placeholder="e.g. EID-2026" />
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} placeholder="e.g. Eid gift campaign" />
        <DateField label="Starts" value={start} onChange={setStart} required />
        <DateField label="Ends" value={end} onChange={setEnd} min={start || undefined} required />
      </div>
      <fieldset className="flex flex-col gap-[var(--spacing-md)]">
        <legend className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">Products included</legend>
        <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Leave empty to include every product.</p>
        <div className="flex flex-wrap gap-[var(--spacing-lg)]">
          {categories.map((c) => (
            <Checkbox key={c.id} label={c.name} checked={cats.includes(c.id)} onChange={() => setCats((p) => toggle(p, c.id))} />
          ))}
        </div>
        <Input aria-label="Find products" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a product" size="sm" />
        <div className="flex max-h-48 flex-col gap-[var(--spacing-xs)] overflow-y-auto">
          {shown.map((p) => (
            <Checkbox key={p.id} label={p.name} checked={prods.includes(p.id)} onChange={() => setProds((x) => toggle(x, p.id))} />
          ))}
        </div>
        {prods.length ? <span className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{prods.length} product{prods.length === 1 ? "" : "s"} selected</span> : null}
      </fieldset>
      <Button type="submit" size="small" disabled={pending || !end} className="self-start">
        <Add size={18} color="currentColor" />
        Add campaign
      </Button>
    </form>
  );
}

export function DeleteCampaignButton({ id, code }: { id: string; code: string }) {
  const [open, setOpen] = React.useState(false);
  const { msg, pending, run } = useAction();
  return (
    <>
      <button type="button" aria-label={`Delete ${code}`} onClick={() => setOpen(true)} className="text-[var(--color-text-tertiary)] hover:text-[var(--color-status-error-text)]">
        <Trash size={18} color="currentColor" />
      </button>
      {open ? (
        <Modal
          title={`Delete ${code}?`}
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button size="small" variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button size="small" variant="destructive" disabled={pending} onClick={() => run(() => deleteCampaign(id), "Deleted.", () => setOpen(false))}>
                Delete
              </Button>
            </>
          }
        >
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Its transactions stay, without the tag.</p>
          <Feedback msg={msg} />
        </Modal>
      ) : null}
    </>
  );
}

// ───────────────────────── Profit allocation ─────────────────────────

export interface AllocationBasis {
  key: string;
  label: string;
  basis: "period" | "campaign";
  from?: string;
  to?: string;
  campaignId?: string;
  netProfit: number;
}

export function AllocationForm({ bases, defaults }: { bases: AllocationBasis[]; defaults: { founder: number; reinvest: number; reserve: number } }) {
  const usable = bases.filter((b) => b.netProfit > 0);
  const [key, setKey] = React.useState(usable[0]?.key ?? "");
  const basis = usable.find((b) => b.key === key);
  const split = (b?: AllocationBasis) => ({
    founder: b ? String(Math.floor((b.netProfit * defaults.founder) / 100)) : "",
    reinvest: b ? String(Math.floor((b.netProfit * defaults.reinvest) / 100)) : "",
    reserve: b ? String(Math.floor((b.netProfit * defaults.reserve) / 100)) : "",
  });
  const [v, setV] = React.useState(split(basis));
  const [notes, setNotes] = React.useState("");
  const { msg, pending, run } = useAction();
  if (!usable.length) return <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">No recent month or campaign has a net profit to allocate.</p>;
  const total = Number(v.founder || 0) + Number(v.reinvest || 0) + Number(v.reserve || 0);
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        if (!basis) return;
        run(
          () =>
            saveAllocation({
              label: basis.label,
              basis: basis.basis,
              from: basis.from,
              to: basis.to,
              campaignId: basis.campaignId,
              netProfit: basis.netProfit,
              founderReward: Number(v.founder || 0),
              reinvestment: Number(v.reinvest || 0),
              reserve: Number(v.reserve || 0),
              notes,
            }),
          "Allocation saved."
        );
      }}
    >
      <Feedback msg={msg} />
      <Select
        label="Profit to allocate"
        value={key}
        onChange={(e) => {
          setKey(e.target.value);
          setV(split(usable.find((b) => b.key === e.target.value)));
        }}
        options={usable.map((b) => ({ value: b.key, label: `${b.label} · ${formatTaka(b.netProfit)}` }))}
      />
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] md:grid-cols-3">
        <Input label="Founder reward (৳)" type="number" min="0" value={v.founder} onChange={(e) => setV((p) => ({ ...p, founder: e.target.value }))} />
        <Input label="Reinvest (৳)" type="number" min="0" value={v.reinvest} onChange={(e) => setV((p) => ({ ...p, reinvest: e.target.value }))} />
        <Input label="Reserve (৳)" type="number" min="0" value={v.reserve} onChange={(e) => setV((p) => ({ ...p, reserve: e.target.value }))} />
      </div>
      <p className={`text-[length:var(--text-sm)] ${basis && total > basis.netProfit ? "text-[var(--color-status-error-text)]" : "text-[var(--color-text-secondary)]"}`}>
        Allocated {formatTaka(total)} of {formatTaka(basis?.netProfit ?? 0)}
        {basis && total < basis.netProfit ? ` · ${formatTaka(basis.netProfit - total)} left unallocated` : ""}
      </p>
      <Textarea label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={1000} />
      <Button type="submit" size="small" disabled={pending || !basis || total > (basis?.netProfit ?? 0)} className="self-start">
        Save allocation
      </Button>
    </form>
  );
}

export function DeleteAllocationButton({ id }: { id: string }) {
  const { pending, run } = useAction();
  return (
    <button type="button" aria-label="Delete allocation" disabled={pending} onClick={() => run(() => deleteAllocation(id), "Deleted.")} className="text-[var(--color-text-tertiary)] hover:text-[var(--color-status-error-text)]">
      <Trash size={18} color="currentColor" />
    </button>
  );
}

// ───────────────────────── Break-even calculator ─────────────────────────

function Out({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-[var(--spacing-xxs)] rounded-[var(--radius-2xl)] border border-[var(--color-border-subtle)] p-[var(--spacing-lg)]">
      <span className="text-[length:var(--text-xs)] font-medium text-[var(--color-text-secondary)]">{label}</span>
      <span className="text-[length:var(--text-lg)] font-medium tabular-nums text-[var(--color-text-primary)]">{value}</span>
      {hint ? <span className="text-[length:var(--text-xxs)] text-[var(--color-text-tertiary)]">{hint}</span> : null}
    </div>
  );
}

export interface BreakEvenBaseline {
  fixedMonthly: number;
  contributionPerOrder: number | null;
  aov: number | null;
  ordersPerMonth: number;
  cash: number;
  netCashPerMonth: number;
  cogsMonthly: number;
  from: string;
  to: string;
}

export function BreakEvenCalculator({ baseline, reserveMonthsDefault = 3 }: { baseline: BreakEvenBaseline; reserveMonthsDefault?: number }) {
  const init = {
    fixed: String(Math.round(baseline.fixedMonthly)),
    contribution: baseline.contributionPerOrder === null ? "" : String(Math.round(baseline.contributionPerOrder)),
    aov: baseline.aov === null ? "" : String(Math.round(baseline.aov)),
    orders: String(Math.round(baseline.ordersPerMonth)),
    cash: String(Math.round(baseline.cash)),
    stockDays: "30",
    reserveMonths: String(reserveMonthsDefault),
    cogsPct: baseline.aov && baseline.ordersPerMonth ? String(Math.round((baseline.cogsMonthly / (baseline.aov * baseline.ordersPerMonth)) * 100)) : "",
  };
  const [v, setV] = React.useState(init);
  const n = (k: keyof typeof v) => Number(v[k] || 0);
  const changed = (Object.keys(init) as (keyof typeof init)[]).some((k) => init[k] !== v[k]);

  const fixed = n("fixed");
  const contribution = n("contribution");
  const aov = n("aov");
  const orders = n("orders");
  const breakEvenOrders = contribution > 0 ? Math.ceil(fixed / contribution) : null;
  const breakEvenRevenue = breakEvenOrders !== null && aov > 0 ? breakEvenOrders * aov : null;
  const monthlyProfit = orders * contribution - fixed;
  const cogsMonthly = (orders * aov * n("cogsPct")) / 100;
  const workingCapital = (cogsMonthly / 30) * n("stockDays");
  const reserve = fixed * n("reserveMonths");
  const burn = -monthlyProfit;
  const runway = burn > 0 ? n("cash") / burn : null;

  const field = (k: keyof typeof v, label: string, hint?: string) => (
    <Input label={label} type="number" step="1" value={v[k]} onChange={(e) => setV((p) => ({ ...p, [k]: e.target.value }))} hint={hint} />
  );

  return (
    <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-5">
      <div className="flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)] xl:col-span-2">
        <div className="flex items-center justify-between gap-[var(--spacing-md)]">
          <h2 className="text-[length:var(--text-md)] font-medium">Assumptions</h2>
          {changed ? (
            <Button size="xsmall" variant="tertiary" onClick={() => setV(init)}>
              Reset to actuals
            </Button>
          ) : null}
        </div>
        <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
          Starts from your average for {baseline.from} – {baseline.to}. Change any number to try a scenario.
        </p>
        {field("fixed", "Fixed costs per month (৳)", "Operating costs except packaging, courier and payment fees.")}
        {field("contribution", "Contribution per delivered order (৳)", "Net sale minus product cost, packaging, courier and payment fees.")}
        {field("aov", "Average order value (৳)")}
        {field("orders", "Delivered orders per month")}
        {field("cogsPct", "Product cost as % of sales")}
        {field("stockDays", "Days of stock you keep")}
        {field("cash", "Cash available (৳)")}
        {field("reserveMonths", "Months of fixed costs to keep in reserve")}
      </div>
      <div className="flex flex-col gap-[var(--spacing-lg)] xl:col-span-3">
        <div className={`rounded-[var(--radius-2xl)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] ${changed ? "bg-[var(--color-warning-50)] text-[var(--color-text-primary)]" : "bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)]"}`}>
          {changed ? "Scenario, not actual results." : "Based on your actual averages."}
        </div>
        <div className="grid grid-cols-1 gap-[var(--spacing-md)] md:grid-cols-2">
          <Out label="Break-even orders per month" value={breakEvenOrders === null ? "—" : String(breakEvenOrders)} hint={breakEvenOrders === null ? "Contribution per order must be above zero" : `${formatTaka(fixed)} ÷ ${formatTaka(contribution)}`} />
          <Out label="Break-even revenue per month" value={breakEvenRevenue === null ? "—" : formatTaka(breakEvenRevenue)} hint="Break-even orders × average order value" />
          <Out label="Monthly profit at this volume" value={formatTaka(monthlyProfit)} hint={`${orders} orders × ${formatTaka(contribution)} − ${formatTaka(fixed)}`} />
          <Out label="Working capital for stock" value={formatTaka(workingCapital)} hint={`${v.stockDays} days of product cost`} />
          <Out label="Minimum cash reserve" value={formatTaka(reserve)} hint={`${v.reserveMonths} months of fixed costs`} />
          <Out
            label="Survival runway"
            value={runway === null ? "Not burning cash" : `${runway.toFixed(1)} months`}
            hint={runway === null ? "Profitable at this volume" : `${formatTaka(n("cash"))} ÷ ${formatTaka(burn)} monthly loss`}
          />
        </div>
        <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
          Actual average net cash movement for the same months: {formatTaka(baseline.netCashPerMonth)} per month (excluding capital and opening balances).
        </p>
      </div>
    </div>
  );
}

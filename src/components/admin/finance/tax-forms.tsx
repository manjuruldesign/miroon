"use client";

import * as React from "react";
import { XClose } from "@/components/ui/x-close";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { DateField } from "@/components/ui/date-picker";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert } from "@/components/ui/alert";
import { Add, DocumentUpload, Trash, TickCircle} from "@/lib/iconsax";
import {
  addTaxAdjustment,
  addTaxDocument,
  addTds,
  completeComplianceItem,
  confirmAssessment,
  deleteComplianceItem,
  deleteTaxAdjustment,
  deleteTaxDocument,
  deleteTaxRule,
  deleteTds,
  reopenComplianceItem,
  saveComplianceItem,
  saveTaxProfile,
  saveTaxRule,
  saveVatReturn,
} from "@/lib/finance/tax-actions";
import {
  COMPLIANCE_KIND_LABEL,
  DOC_TYPE_LABEL,
  STRUCTURE_LABEL,
  VAT_STATUS_LABEL,
  type BusinessStructure,
  type Slab,
  type TaxProfile,
  type VatStatus,
} from "@/lib/finance/tax";
import { formatTaka } from "@/lib/finance/types";

type Msg = { ok: boolean; text: string } | null;
type R = { success: true } | { success: false; error: string };

function useAction() {
  const router = useRouter();
  const [msg, setMsg] = React.useState<Msg>(null);
  const [pending, start] = React.useTransition();
  const run = (fn: () => Promise<R | { success: boolean; error?: string }>, okText: string, after?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.success) return setMsg({ ok: false, text: (r as { error: string }).error });
      setMsg({ ok: true, text: okText });
      after?.();
      router.refresh();
    });
  return { msg, setMsg, pending, run };
}

function Feedback({ msg }: { msg: Msg }) {
  return msg ? <Alert status={msg.ok ? "success" : "error"} title={msg.text} /> : null;
}

const MAX_FILE = 10 * 1024 * 1024;

/** Upload to the private finance-docs bucket; returns the stored path. */
function FileField({ label, value, name, onChange, hint }: { label: string; value: string; name: string; onChange: (path: string, name: string) => void; hint?: string }) {
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState<string | null>(null);
  return (
    <div className="flex flex-col gap-[var(--spacing-md)]">
      <span className="text-[length:var(--text-md)] font-medium leading-[var(--leading-md)] text-[var(--color-text-primary)]">
        {label} <span className="font-normal text-[var(--color-text-tertiary)]">(optional)</span>
      </span>
      {value ? (
        <div className="flex items-center justify-between gap-[var(--spacing-md)] rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] px-[var(--spacing-xl)] py-[var(--spacing-md)] text-[length:var(--text-sm)]">
          <span className="truncate">{name || value.split("/").pop()}</span>
          <Button type="button" size="xsmall" variant="tertiary" onClick={() => onChange("", "")}>
            Remove
          </Button>
        </div>
      ) : (
        <label className="flex h-12 cursor-pointer items-center justify-center gap-[var(--spacing-md)] rounded-[var(--radius-full)] border border-dashed border-[var(--color-border-strong)] text-[length:var(--text-sm)] font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-secondary)]">
          <DocumentUpload size={18} color="currentColor" />
          {busy ? "Uploading…" : "Upload a photo or PDF (up to 10 MB)"}
          <input
            type="file"
            className="sr-only"
            accept="image/jpeg,image/png,image/webp,image/heic,application/pdf"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              if (f.size > MAX_FILE) return setErr("Files can be up to 10 MB.");
              setBusy(true);
              setErr(null);
              const path = `tax/${crypto.randomUUID()}-${f.name.replace(/[^\w.\-]+/g, "-").slice(-80)}`;
              const { error } = await createClient().storage.from("finance-docs").upload(path, f, { contentType: f.type });
              setBusy(false);
              if (error) return setErr(`Upload failed: ${error.message}`);
              onChange(path, f.name);
            }}
          />
        </label>
      )}
      {err ? <span className="text-[length:var(--text-xs)] text-[var(--color-status-error-text)]">{err}</span> : null}
      {hint ? <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{hint}</span> : null}
    </div>
  );
}

function Modal({ title, children, onClose, footer }: { title: string; children: React.ReactNode; onClose: () => void; footer: React.ReactNode }) {
  React.useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-[560px] flex-col gap-[var(--spacing-lg)] overflow-y-auto rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)]">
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

/** Small "Delete" link with a confirm dialog. */
export function DeleteRow({ kind, id, label }: { kind: "rule" | "adjustment" | "tds" | "compliance" | "document"; id: string; label: string }) {
  const [open, setOpen] = React.useState(false);
  const { msg, pending, run } = useAction();
  const fn = { rule: deleteTaxRule, adjustment: deleteTaxAdjustment, tds: deleteTds, compliance: deleteComplianceItem, document: deleteTaxDocument }[kind];
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Delete ${label}`} className="text-[var(--color-text-tertiary)] hover:text-[var(--color-status-error-text)]">
        <Trash size={18} color="currentColor" />
      </button>
      {open ? (
        <Modal
          title={`Delete ${label}?`}
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button size="small" variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button size="small" variant="destructive" disabled={pending} onClick={() => run(() => fn(id), "Deleted.", () => setOpen(false))}>
                Delete
              </Button>
            </>
          }
        >
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">This can&apos;t be undone.</p>
          <Feedback msg={msg} />
        </Modal>
      ) : null}
    </>
  );
}

// ───────────────────────── Profile ─────────────────────────

export function TaxProfileForm({ initial }: { initial: TaxProfile }) {
  const [v, setV] = React.useState(initial);
  const set = <K extends keyof TaxProfile>(k: K, val: TaxProfile[K]) => setV((p) => ({ ...p, [k]: val }));
  const { msg, pending, run } = useAction();
  return (
    <form
      className="flex flex-col gap-[var(--spacing-xl)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveTaxProfile(v), "Tax profile saved.");
      }}
    >
      <Feedback msg={msg} />
      <div className="grid grid-cols-1 gap-[var(--spacing-xl)] md:grid-cols-2">
        <Input label="Business name" value={v.businessName} onChange={(e) => set("businessName", e.target.value)} placeholder="As on the trade license" maxLength={120} />
        <Select
          label="Business structure"
          value={v.structure}
          onChange={(e) => set("structure", e.target.value as BusinessStructure)}
          options={Object.entries(STRUCTURE_LABEL).map(([value, label]) => ({ value, label }))}
          hint={v.structure === "sole_proprietorship" ? "Business profit is taxed as part of the owner's personal income." : undefined}
        />
        <Input label="Taxpayer (owner) name" value={v.ownerName} onChange={(e) => set("ownerName", e.target.value)} maxLength={120} />
        <Input label="e-TIN" value={v.tin} onChange={(e) => set("tin", e.target.value.replace(/\D/g, "").slice(0, 12))} inputMode="numeric" placeholder="12 digits" optional />
        <Input label="Tax circle" value={v.taxCircle} onChange={(e) => set("taxCircle", e.target.value)} optional maxLength={120} />
        <Input label="Tax zone" value={v.taxZone} onChange={(e) => set("taxZone", e.target.value)} optional maxLength={120} />
        <Input label="Trade license number" value={v.tradeLicenseNo} onChange={(e) => set("tradeLicenseNo", e.target.value)} optional maxLength={120} />
        <Input label="Issued by" value={v.tradeLicenseAuthority} onChange={(e) => set("tradeLicenseAuthority", e.target.value)} placeholder="e.g. Khulna City Corporation" optional maxLength={120} />
        <Select
          label="VAT status"
          value={v.vatStatus}
          onChange={(e) => set("vatStatus", e.target.value as VatStatus)}
          options={Object.entries(VAT_STATUS_LABEL).map(([value, label]) => ({ value, label }))}
          hint="VAT returns and VAT on sales only apply when VAT registered."
        />
        <Input label="BIN" value={v.bin} onChange={(e) => set("bin", e.target.value)} optional maxLength={40} hint="Business Identification Number, if you have one." />
        <Textarea label="Business address" value={v.businessAddress} onChange={(e) => set("businessAddress", e.target.value)} rows={2} maxLength={1000} containerClassName="md:col-span-2" />
        <Textarea label="Notes" value={v.notes} onChange={(e) => set("notes", e.target.value)} rows={2} maxLength={1000} containerClassName="md:col-span-2" hint="e.g. your accountant's name and contact." />
      </div>
      <Button type="submit" size="small" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}

// ───────────────────────── Rules ─────────────────────────

export function IncomeRuleForm({ defaultFrom }: { defaultFrom: string }) {
  const [name, setName] = React.useState("");
  const [from, setFrom] = React.useState(defaultFrom);
  const [to, setTo] = React.useState("");
  const [method, setMethod] = React.useState<"slabs" | "flat">("slabs");
  const [slabs, setSlabs] = React.useState<{ upto: string; rate: string }[]>([
    { upto: "", rate: "" },
    { upto: "", rate: "" },
  ]);
  const [flat, setFlat] = React.useState("");
  const [minTax, setMinTax] = React.useState("");
  const [source, setSource] = React.useState("");
  const [reviewed, setReviewed] = React.useState(false);
  const { msg, pending, run } = useAction();

  return (
    <form
      className="flex flex-col gap-[var(--spacing-xl)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            saveTaxRule({
              kind: "income",
              name,
              effectiveFrom: from,
              effectiveTo: to || undefined,
              method,
              slabs: slabs.map((s, i) => ({ upto: i === slabs.length - 1 && s.upto === "" ? null : Number(s.upto), rate: Number(s.rate) })) as Slab[],
              flatRate: Number(flat),
              minimumTax: minTax === "" ? undefined : Number(minTax),
              source,
              reviewed,
            }),
          "Income tax rule added."
        );
      }}
    >
      <Feedback msg={msg} />
      <div className="grid grid-cols-1 gap-[var(--spacing-xl)] md:grid-cols-2">
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Individual rates, income year 2026–27" required maxLength={120} containerClassName="md:col-span-2" />
        <DateField label="Effective from" value={from} onChange={setFrom} required />
        <DateField label="Effective until" value={to} onChange={setTo} min={from || undefined} clearable placeholder="No end date" />
        <Select
          label="How tax is worked out"
          value={method}
          onChange={(e) => setMethod(e.target.value as "slabs" | "flat")}
          options={[
            { value: "slabs", label: "Bands (progressive rates)" },
            { value: "flat", label: "One flat rate (simple provision)" },
          ]}
          containerClassName="md:col-span-2"
        />
      </div>

      {method === "slabs" ? (
        <div className="flex flex-col gap-[var(--spacing-md)]">
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            Each band&apos;s upper limit of taxable income and its rate, lowest first. Leave the last limit empty for “everything above”. Use 0% for the tax-free band.
          </p>
          {slabs.map((s, i) => (
            <div key={i} className="grid grid-cols-[1fr_140px_auto] items-end gap-[var(--spacing-md)]">
              <Input
                label={i === 0 ? "Up to (৳)" : undefined}
                aria-label={`Band ${i + 1} upper limit`}
                type="number"
                min="0"
                value={s.upto}
                placeholder={i === slabs.length - 1 ? "Everything above" : "Upper limit"}
                onChange={(e) => setSlabs((p) => p.map((x, j) => (j === i ? { ...x, upto: e.target.value } : x)))}
              />
              <Input
                label={i === 0 ? "Rate (%)" : undefined}
                aria-label={`Band ${i + 1} rate`}
                type="number"
                min="0"
                max="100"
                step="0.01"
                required
                value={s.rate}
                onChange={(e) => setSlabs((p) => p.map((x, j) => (j === i ? { ...x, rate: e.target.value } : x)))}
              />
              <Button type="button" size="small" variant="tertiary" iconOnly aria-label={`Remove band ${i + 1}`} disabled={slabs.length === 1} onClick={() => setSlabs((p) => p.filter((_, j) => j !== i))}>
                <Trash size={18} color="currentColor" />
              </Button>
            </div>
          ))}
          <Button type="button" size="xsmall" variant="secondary" className="self-start" onClick={() => setSlabs((p) => [...p, { upto: "", rate: "" }])}>
            <Add size={16} color="currentColor" />
            Add band
          </Button>
        </div>
      ) : (
        <Input label="Rate on taxable income (%)" type="number" min="0" max="100" step="0.01" required value={flat} onChange={(e) => setFlat(e.target.value)} />
      )}

      <div className="grid grid-cols-1 gap-[var(--spacing-xl)] md:grid-cols-2">
        <Input label="Minimum tax (৳)" type="number" min="0" value={minTax} onChange={(e) => setMinTax(e.target.value)} optional hint="Applied when the worked-out tax is above zero but below this." />
        <Input label="Source" value={source} onChange={(e) => setSource(e.target.value)} required maxLength={300} placeholder="e.g. Finance Act 2026, confirmed by our accountant" />
      </div>
      <Checkbox checked={reviewed} onChange={(e) => setReviewed((e.target as HTMLInputElement).checked)} label="Reviewed by an accountant" />
      <Button type="submit" size="small" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Add rule"}
      </Button>
    </form>
  );
}

export function VatRuleForm({ defaultFrom, categories }: { defaultFrom: string; categories: { id: string; name: string }[] }) {
  const [name, setName] = React.useState("");
  const [from, setFrom] = React.useState(defaultFrom);
  const [to, setTo] = React.useState("");
  const [rate, setRate] = React.useState("");
  const [cat, setCat] = React.useState("");
  const [inclusive, setInclusive] = React.useState(true);
  const [source, setSource] = React.useState("");
  const [reviewed, setReviewed] = React.useState(false);
  const { msg, pending, run } = useAction();
  return (
    <form
      className="flex flex-col gap-[var(--spacing-xl)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveTaxRule({ kind: "vat", name, effectiveFrom: from, effectiveTo: to || undefined, vatRate: Number(rate), categoryId: cat || undefined, pricesIncludeVat: inclusive, source, reviewed }), "VAT rule added.");
      }}
    >
      <Feedback msg={msg} />
      <div className="grid grid-cols-1 gap-[var(--spacing-xl)] md:grid-cols-2">
        <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={120} placeholder="e.g. Standard rate" />
        <Input label="VAT rate (%)" type="number" min="0" max="100" step="0.01" required value={rate} onChange={(e) => setRate(e.target.value)} />
        <Select
          label="Applies to"
          value={cat}
          onChange={(e) => setCat(e.target.value)}
          options={[{ value: "", label: "All products (default)" }, ...categories.map((c) => ({ value: c.id, label: `Only ${c.name}` }))]}
          hint="A category rule overrides the default for that category."
        />
        <Select
          label="Your selling prices"
          value={inclusive ? "inc" : "exc"}
          onChange={(e) => setInclusive(e.target.value === "inc")}
          options={[
            { value: "inc", label: "Include VAT" },
            { value: "exc", label: "Exclude VAT" },
          ]}
        />
        <DateField label="Effective from" value={from} onChange={setFrom} required />
        <DateField label="Effective until" value={to} onChange={setTo} min={from || undefined} clearable placeholder="No end date" />
        <Input label="Source" value={source} onChange={(e) => setSource(e.target.value)} required maxLength={300} placeholder="e.g. VAT & SD Act schedule, confirmed by accountant" containerClassName="md:col-span-2" />
      </div>
      <Checkbox checked={reviewed} onChange={(e) => setReviewed((e.target as HTMLInputElement).checked)} label="Reviewed by an accountant" />
      <Button type="submit" size="small" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Add VAT rule"}
      </Button>
    </form>
  );
}

// ───────────────────────── Income tax ─────────────────────────

export function AdjustmentForm({ taxYear }: { taxYear: string }) {
  const [desc, setDesc] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [reviewed, setReviewed] = React.useState(false);
  const { msg, pending, run } = useAction();
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addTaxAdjustment({ taxYear, description: desc, amount: Number(amount), reviewed }), "Adjustment added.", () => {
          setDesc("");
          setAmount("");
        });
      }}
    >
      <Feedback msg={msg} />
      <Input label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} required maxLength={200} placeholder="e.g. Personal portion of internet bill" />
      <Input
        label="Amount (৳)"
        type="number"
        step="0.01"
        required
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        hint="Positive adds to taxable income; negative reduces it."
      />
      <Checkbox checked={reviewed} onChange={(e) => setReviewed((e.target as HTMLInputElement).checked)} label="Reviewed by an accountant" />
      <Button type="submit" size="small" disabled={pending} className="self-start">
        Add adjustment
      </Button>
    </form>
  );
}

export function TdsForm({ taxYear, today }: { taxYear: string; today: string }) {
  const [date, setDate] = React.useState(today);
  const [by, setBy] = React.useState("");
  const [desc, setDesc] = React.useState("");
  const [amount, setAmount] = React.useState("");
  const [file, setFile] = React.useState({ path: "", name: "" });
  const { msg, pending, run } = useAction();
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addTds({ taxYear, date, deductedBy: by, description: desc, amount: Number(amount), certificatePath: file.path || undefined }), "Tax deducted at source recorded.", () => {
          setBy("");
          setDesc("");
          setAmount("");
          setFile({ path: "", name: "" });
        });
      }}
    >
      <Feedback msg={msg} />
      <Input label="Deducted by" value={by} onChange={(e) => setBy(e.target.value)} required maxLength={120} placeholder="e.g. City Bank (interest), a corporate client" />
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] md:grid-cols-2">
        <DateField label="Date" value={date} onChange={setDate} required />
        <Input label="Amount (৳)" type="number" min="0.01" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
      </div>
      <Input label="What for" value={desc} onChange={(e) => setDesc(e.target.value)} optional maxLength={200} placeholder="Section or description on the certificate" />
      <FileField label="Certificate" value={file.path} name={file.name} onChange={(path, name) => setFile({ path, name })} />
      <Button type="submit" size="small" disabled={pending} className="self-start">
        Record TDS
      </Button>
    </form>
  );
}

export function AssessmentForm({ taxYear, today, estimate, advance }: { taxYear: string; today: string; estimate: number | null; advance: number }) {
  const [open, setOpen] = React.useState(false);
  const [amount, setAmount] = React.useState("");
  const [date, setDate] = React.useState(today);
  const [ref, setRef] = React.useState("");
  const [file, setFile] = React.useState({ path: "", name: "" });
  const { msg, pending, run } = useAction();
  const n = Number(amount || 0);
  return (
    <>
      <Button size="small" variant="secondary" onClick={() => setOpen(true)}>
        <TickCircle size={18} color="currentColor" />
        Confirm final tax
      </Button>
      {open ? (
        <Modal
          title={`Confirm income tax for ${taxYear.replace("-", "–")}`}
          onClose={() => setOpen(false)}
          footer={
            <>
              <Button size="small" variant="secondary" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button
                size="small"
                disabled={pending || !(n > 0)}
                onClick={() => run(() => confirmAssessment({ taxYear, amount: n, date, reference: ref, documentPath: file.path || undefined }), "Confirmed tax recorded.", () => setOpen(false))}
              >
                {pending ? "Saving…" : "Record confirmed tax"}
              </Button>
            </>
          }
        >
          <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            Use the figure from your filed return or assessment notice, not the estimate. It becomes the year&apos;s income tax in the ledger
            {advance > 0 ? `; ${formatTaka(Math.min(advance, n || advance))} is covered by advance tax already paid` : ""}, and anything still owed shows as income tax payable.
          </p>
          <Feedback msg={msg} />
          <Input label="Confirmed tax (৳)" type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} hint={estimate !== null ? `The estimate was ${formatTaka(estimate)}.` : undefined} />
          <DateField label="Date" value={date} onChange={setDate} />
          <Input label="Reference" value={ref} onChange={(e) => setRef(e.target.value)} optional maxLength={80} placeholder="Return or assessment number" />
          <FileField label="Return or assessment" value={file.path} name={file.name} onChange={(path, name) => setFile({ path, name })} />
        </Modal>
      ) : null}
    </>
  );
}

// ───────────────────────── VAT ─────────────────────────

export interface VatReturnDraft {
  id?: string;
  month: string;
  outputVat: string;
  inputVat: string;
  adjustments: string;
  status: "draft" | "filed" | "paid";
  filedOn: string;
  reference: string;
  notes: string;
  suggestion?: { amount: number; sales: number; covered: boolean };
  /** Eligible input VAT from verified purchase invoices that month. */
  inputSuggestion?: { eligible: number; unverified: number };
}

export function VatReturnForm({ initial, onDone }: { initial: VatReturnDraft; onDone?: () => void }) {
  const [v, setV] = React.useState(initial);
  const [file, setFile] = React.useState({ path: "", name: "" });
  const set = <K extends keyof VatReturnDraft>(k: K, val: VatReturnDraft[K]) => setV((p) => ({ ...p, [k]: val }));
  const { msg, pending, run } = useAction();
  const payable = Number(v.outputVat || 0) - Number(v.inputVat || 0) + Number(v.adjustments || 0);
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(
          () =>
            saveVatReturn({
              id: v.id,
              month: v.month,
              outputVat: Number(v.outputVat || 0),
              inputVat: Number(v.inputVat || 0),
              adjustments: Number(v.adjustments || 0),
              status: v.status,
              filedOn: v.filedOn,
              reference: v.reference,
              notes: v.notes,
              documentPath: file.path || undefined,
            }),
          "VAT return saved.",
          onDone
        );
      }}
    >
      <Feedback msg={msg} />
      <Input label="Month" type="month" value={v.month} onChange={(e) => set("month", e.target.value)} required disabled={!!v.id} />
      <Input
        label="Output VAT on sales (৳)"
        type="number"
        min="0"
        step="0.01"
        value={v.outputVat}
        onChange={(e) => set("outputVat", e.target.value)}
        hint={
          v.suggestion
            ? `Suggested ${formatTaka(v.suggestion.amount)} from ${formatTaka(v.suggestion.sales)} of sales recognised that month${v.suggestion.covered ? "" : " (some products have no VAT rule)"}. Check it against your sales records.`
            : undefined
        }
      />
      {v.suggestion && !v.id ? (
        <Button type="button" size="xsmall" variant="tertiary" className="-mt-[var(--spacing-md)] self-start" onClick={() => set("outputVat", String(v.suggestion!.amount))}>
          Use suggested amount
        </Button>
      ) : null}
      <Input
        label="Input VAT on purchases (৳)"
        type="number"
        min="0"
        step="0.01"
        value={v.inputVat}
        onChange={(e) => set("inputVat", e.target.value)}
        hint={
          v.inputSuggestion
            ? `Eligible ${formatTaka(v.inputSuggestion.eligible)} from verified invoices (Mushak 6.3) that month.${v.inputSuggestion.unverified > 0 ? ` ${formatTaka(v.inputSuggestion.unverified)} more is waiting for invoice verification and isn't claimable yet.` : ""}`
            : "From VAT invoices (Mushak 6.3) you received."
        }
      />
      {v.inputSuggestion && !v.id ? (
        <Button type="button" size="xsmall" variant="tertiary" className="-mt-[var(--spacing-md)] self-start" onClick={() => set("inputVat", String(v.inputSuggestion!.eligible))}>
          Use eligible input VAT
        </Button>
      ) : null}
      <Input label="Adjustments (৳)" type="number" step="0.01" value={v.adjustments} onChange={(e) => set("adjustments", e.target.value)} hint="Increasing (+) or decreasing (−) adjustments on the return." />
      <p className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">VAT payable: {formatTaka(payable)}</p>
      <Select
        label="Status"
        value={v.status}
        onChange={(e) => set("status", e.target.value as VatReturnDraft["status"])}
        options={[
          { value: "draft", label: "Draft (not in the ledger)" },
          { value: "filed", label: "Filed" },
          { value: "paid", label: "Filed and paid" },
        ]}
        hint="Filed returns post VAT payable."
      />
      {v.status !== "draft" ? <DateField label="Filed on" value={v.filedOn} onChange={(d) => set("filedOn", d)} required /> : null}
      <Input label="Reference" value={v.reference} onChange={(e) => set("reference", e.target.value)} optional maxLength={80} placeholder="Return submission number" />
      <FileField label="Return copy" value={file.path} name={file.name} onChange={(path, name) => setFile({ path, name })} />
      <Button type="submit" size="small" disabled={pending} className="self-start">
        {pending ? "Saving…" : "Save return"}
      </Button>
    </form>
  );
}

export function VatReturnDialog({ initial, label, variant = "primary" }: { initial: VatReturnDraft; label: string; variant?: "primary" | "secondary" | "tertiary" }) {
  const [open, setOpen] = React.useState(false);
  return (
    <>
      <Button size={variant === "tertiary" ? "xsmall" : "small"} variant={variant} onClick={() => setOpen(true)}>
        {variant === "primary" ? <Add size={18} color="currentColor" /> : null}
        {label}
      </Button>
      {open ? (
        <Modal title={initial.id ? `VAT return · ${initial.month}` : "New VAT return"} onClose={() => setOpen(false)} footer={null}>
          <VatReturnForm initial={initial} onDone={() => setOpen(false)} />
        </Modal>
      ) : null}
    </>
  );
}

// ───────────────────────── Compliance ─────────────────────────

export function ComplianceForm({ today }: { today: string }) {
  const [title, setTitle] = React.useState("");
  const [kind, setKind] = React.useState("trade_license");
  const [due, setDue] = React.useState("");
  const [rec, setRec] = React.useState("yearly");
  const [remind, setRemind] = React.useState("14");
  const [notes, setNotes] = React.useState("");
  const { msg, pending, run } = useAction();
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => saveComplianceItem({ title: title || COMPLIANCE_KIND_LABEL[kind], kind, dueDate: due, recurrence: rec, remindDays: Number(remind), notes }), "Deadline added.", () => {
          setTitle("");
          setDue("");
          setNotes("");
        });
      }}
    >
      <Feedback msg={msg} />
      <Select label="Type" value={kind} onChange={(e) => setKind(e.target.value)} options={Object.entries(COMPLIANCE_KIND_LABEL).map(([value, label]) => ({ value, label }))} />
      <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} optional maxLength={160} placeholder={COMPLIANCE_KIND_LABEL[kind]} />
      <DateField label="Due date" value={due} onChange={setDue} min={today} required hint="From your license or accountant." />
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] md:grid-cols-2">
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
        />
        <Input label="Remind (days before)" type="number" min="0" max="120" value={remind} onChange={(e) => setRemind(e.target.value)} />
      </div>
      <Textarea label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} maxLength={1000} />
      <Button type="submit" size="small" disabled={pending || !due} className="self-start">
        Add deadline
      </Button>
    </form>
  );
}

export function ComplianceActions({ id, status, today, title }: { id: string; status: string; today: string; title: string }) {
  const { msg, pending, run } = useAction();
  return (
    <div className="flex items-center gap-[var(--spacing-md)]">
      {status === "open" ? (
        <Button size="xsmall" variant="secondary" disabled={pending} onClick={() => run(() => completeComplianceItem(id, today), "Marked done.")}>
          <TickCircle size={16} color="currentColor" />
          Mark done
        </Button>
      ) : (
        <Button size="xsmall" variant="tertiary" disabled={pending} onClick={() => run(() => reopenComplianceItem(id), "Reopened.")}>
          Reopen
        </Button>
      )}
      <DeleteRow kind="compliance" id={id} label={title} />
      {msg && !msg.ok ? <span className="text-[length:var(--text-xs)] text-[var(--color-status-error-text)]">{msg.text}</span> : null}
    </div>
  );
}

// ───────────────────────── Documents ─────────────────────────

export function DocumentForm({ taxYears, defaultYear }: { taxYears: string[]; defaultYear: string }) {
  const [type, setType] = React.useState("trade_license");
  const [title, setTitle] = React.useState("");
  const [year, setYear] = React.useState(defaultYear);
  const [date, setDate] = React.useState("");
  const [file, setFile] = React.useState({ path: "", name: "" });
  const { msg, pending, run } = useAction();
  return (
    <form
      className="flex flex-col gap-[var(--spacing-lg)]"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => addTaxDocument({ docType: type, title: title || DOC_TYPE_LABEL[type], taxYear: year, docDate: date, filePath: file.path, fileName: file.name }), "Document saved.", () => {
          setTitle("");
          setFile({ path: "", name: "" });
        });
      }}
    >
      <Feedback msg={msg} />
      <Select label="Document type" value={type} onChange={(e) => setType(e.target.value)} options={Object.entries(DOC_TYPE_LABEL).map(([value, label]) => ({ value, label }))} />
      <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} optional maxLength={160} placeholder={DOC_TYPE_LABEL[type]} />
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] md:grid-cols-2">
        <Select label="Tax year" value={year} onChange={(e) => setYear(e.target.value)} options={[{ value: "", label: "Not year-specific" }, ...taxYears.map((y) => ({ value: y, label: y.replace("-", "–") }))]} />
        <DateField label="Document date" value={date} onChange={setDate} clearable />
      </div>
      <FileField label="File" value={file.path} name={file.name} onChange={(path, name) => setFile({ path, name })} hint="Stored privately. Only the owner can open it." />
      <Button type="submit" size="small" disabled={pending || !file.path} className="self-start">
        Save document
      </Button>
    </form>
  );
}

"use client";

import * as React from "react";
import { DrawerFooter } from "@/components/admin/route-drawer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Danger, InfoCircle, Lock, ReceiptEdit } from "@/lib/iconsax";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { createCustomer, updateCustomer } from "@/lib/customers/actions";
import {
  BD_DISTRICTS,
  SOURCE_LABEL,
  STAFF_SOURCES,
  type CustomerAddressInput,
  type CustomerFormInput,
  type CustomerSource,
} from "@/lib/customers/types";
import { cn } from "@/lib/cn";

const CARD = "flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]";
export const ADDRESS_LABELS = ["Home", "Office", "Parents", "Other"];

function Heading({ title, hint }: { title: string; hint?: string }) {
  return (
    <div>
      <h2 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">{title}</h2>
      {hint && <p className="mt-0.5 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{hint}</p>}
    </div>
  );
}

export function emptyAddress(): CustomerAddressInput {
  return { label: "Home", district: "Dhaka", area: "", address: "", landmark: "", is_default: true };
}

export function AddressFields({
  value,
  onChange,
  errors,
  prefix = "address.",
}: {
  value: CustomerAddressInput;
  onChange: (v: CustomerAddressInput) => void;
  errors: Record<string, string>;
  prefix?: string;
}) {
  const set = (patch: Partial<CustomerAddressInput>) => onChange({ ...value, ...patch });
  return (
    <>
      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
        <Select
          label="Address label"
          value={ADDRESS_LABELS.includes(value.label) ? value.label : "Other"}
          onChange={(e) => set({ label: e.target.value })}
          options={ADDRESS_LABELS.map((l) => ({ value: l, label: l }))}
          error={errors[`${prefix}label`]}
        />
        <Select
          label="District *"
          value={value.district}
          onChange={(e) => set({ district: e.target.value })}
          options={BD_DISTRICTS.map((d) => ({ value: d, label: d }))}
          error={errors[`${prefix}district`]}
        />
      </div>
      <Input label="Area / thana" value={value.area} placeholder="e.g. Mohammadpur" onChange={(e) => set({ area: e.target.value })} maxLength={60} />
      <Input
        label="Full address *"
        value={value.address}
        placeholder="House, road, block, area, postcode"
        onChange={(e) => set({ address: e.target.value })}
        error={errors[`${prefix}address`]}
        maxLength={300}
      />
      <Input
        label="Landmark"
        value={value.landmark}
        placeholder="e.g. Near Iqbal Road playground"
        hint="Helps the courier"
        onChange={(e) => set({ landmark: e.target.value })}
        maxLength={120}
      />
    </>
  );
}

/** Add a phone/social/walk-in customer, or edit an existing customer's contact details. */
export function CustomerForm({
  mode,
  customerId,
  initial,
  inDrawer = false,
}: {
  mode: "create" | "edit";
  customerId?: string;
  initial?: Partial<CustomerFormInput> & { source?: CustomerSource };
  /** Inside a RouteDrawer: the drawer shows the title, and the actions move to the bottom. */
  inDrawer?: boolean;
}) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const formId = React.useId();
  const [form, setForm] = React.useState<CustomerFormInput>({
    full_name: initial?.full_name ?? "",
    phone: initial?.phone ?? "",
    alt_phone: initial?.alt_phone ?? "",
    email: initial?.email ?? "",
    source: initial?.source ?? "facebook",
    social_handle: initial?.social_handle ?? "",
    address: mode === "create" ? emptyAddress() : null,
    note: "",
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [duplicate, setDuplicate] = React.useState<{ id: string; name: string } | null>(null);
  const set = (patch: Partial<CustomerFormInput>) => setForm((f) => ({ ...f, ...patch }));
  const backHref = mode === "edit" && customerId ? `/admin/customers/${customerId}` : "/admin/customers";

  function submit(allowDuplicate = false) {
    setFormError(null);
    setErrors({});
    start(async () => {
      if (mode === "edit" && customerId) {
        const res = await updateCustomer(customerId, form);
        if (!res.success) {
          setFormError(res.error);
          setErrors(res.fieldErrors ?? {});
          return;
        }
        router.push(`/admin/customers/${customerId}?saved=1`);
        router.refresh();
        return;
      }
      const res = await createCustomer(form, { allowDuplicatePhone: allowDuplicate });
      if (!res.success) {
        if (res.error.startsWith("DUPLICATE:")) {
          const [, id, ...name] = res.error.split(":");
          setDuplicate({ id, name: name.join(":") });
          return;
        }
        setFormError(res.error);
        setErrors(res.fieldErrors ?? {});
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      router.push(`/admin/customers/${res.data.id}?created=1`);
      router.refresh();
    });
  }

  const sourceLocked = mode === "edit" && form.source === "website";

  return (
    <div className="@container">
    <form
      id={formId}
      onSubmit={(e) => {
        e.preventDefault();
        submit(false);
      }}
      className="flex flex-col gap-[var(--spacing-xl)]"
    >
      {!inDrawer && (
      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <Link href={backHref} className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline">
            ← {mode === "edit" ? "Back to customer" : "Back to customers"}
          </Link>
          <h1 className="mt-1 text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)] text-[var(--color-text-primary)]">
            {mode === "edit" ? `Edit ${initial?.full_name ?? "customer"}` : "Add customer"}
          </h1>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            {mode === "edit"
              ? "Changes apply to new orders. Past orders keep the details used at the time."
              : "For phone, social media or walk-in customers. Website customers are created automatically at checkout."}
          </p>
        </div>
        <div className="flex gap-[var(--spacing-md)]">
          <Button type="button" variant="secondary" onClick={() => router.push(backHref)}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : mode === "edit" ? "Save changes" : "Save customer"}
          </Button>
        </div>
      </div>
      )}

      {formError && (
        <div role="alert" className="rounded-[var(--radius-2xl)] border border-[var(--color-error-300)] bg-[var(--color-error-50)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-error-600)]">
          {formError}
        </div>
      )}

      {duplicate && (
        <div role="alert" className="flex flex-col gap-3 rounded-[var(--radius-2xl)] border border-[var(--color-warning-300)] bg-[var(--color-warning-50)] p-[var(--spacing-xl)]">
          <p className="flex items-start gap-2 text-[length:var(--text-sm)] text-[var(--color-warning-800)]">
            <Danger size={18} color="currentColor" className="mt-0.5 shrink-0" />
            <span>
              <strong className="font-medium">{duplicate.name}</strong> already uses this mobile number. It may be the same person
              — open their profile instead, or save anyway if it&apos;s someone else (e.g. a family member sharing a phone).
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/admin/customers/${duplicate.id}`} className={cn("inline-flex h-12 items-center rounded-full bg-[var(--color-brand-bg)] px-5 text-[length:var(--text-sm)] font-medium text-white")}>
              Open {duplicate.name}
            </Link>
            <Button type="button" variant="secondary" size="small" disabled={pending} onClick={() => submit(true)}>
              Save as a new customer
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-[var(--spacing-md)] @3xl:grid-cols-[1fr_340px]">
        <div className="flex flex-col gap-[var(--spacing-md)]">
          <section className={CARD}>
            <Heading title="Contact" hint="Bangladesh mobile numbers: 11 digits starting 013–019. Saved as +880." />
            <Input label="Full name *" value={form.full_name} onChange={(e) => set({ full_name: e.target.value })} error={errors.full_name} maxLength={80} />
            <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
              <Input
                label="Mobile number *"
                type="tel"
                inputMode="tel"
                value={form.phone}
                placeholder="01XXXXXXXXX"
                onChange={(e) => {
                  set({ phone: e.target.value });
                  setDuplicate(null);
                }}
                hint={errors.phone ? undefined : "Used for delivery and courier SMS"}
                error={errors.phone}
              />
              <Input label="Alternate number" type="tel" inputMode="tel" value={form.alt_phone} placeholder="Optional" onChange={(e) => set({ alt_phone: e.target.value })} error={errors.alt_phone} />
              <Input label="Email" type="email" value={form.email} placeholder="Optional" onChange={(e) => set({ email: e.target.value })} error={errors.email} />
              {sourceLocked ? (
                <Input label="How did they reach us?" value={SOURCE_LABEL.website} disabled hint="Website account" />
              ) : mode === "edit" ? (
                <Input label="How did they reach us?" value={SOURCE_LABEL[form.source]} disabled hint="Set when the customer was added" />
              ) : (
                <Select
                  label="How did they reach us?"
                  value={form.source}
                  onChange={(e) => set({ source: e.target.value as CustomerSource })}
                  options={STAFF_SOURCES}
                  hint="For reporting only · not proof of identity"
                  error={errors.source}
                />
              )}
            </div>
            <Input
              label="Social profile name"
              value={form.social_handle}
              placeholder="e.g. Facebook: Nusrat Jahan"
              hint="Saved as unverified — never used to match records"
              onChange={(e) => set({ social_handle: e.target.value })}
              maxLength={80}
            />
          </section>

          {mode === "create" && form.address && (
            <section className={CARD}>
              <Heading title="Delivery address" hint="Used as the default for new orders. Add more later." />
              <AddressFields value={form.address} onChange={(address) => set({ address })} errors={errors} />
            </section>
          )}

          {mode === "create" && (
            <section className={CARD}>
              <Heading title="Internal note" hint="Optional · staff only" />
              <Input
                aria-label="Internal note"
                value={form.note}
                placeholder="e.g. Wants Attar Oud 12ml — message her on Instagram when it's back"
                onChange={(e) => set({ note: e.target.value })}
                maxLength={2000}
              />
            </section>
          )}
        </div>

        <aside className={cn(CARD, "h-fit")}>
          <Heading title="Good to know" />
          <ul className="flex flex-col gap-3 rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            <li className="flex gap-2">
              <InfoCircle size={16} color="currentColor" className="mt-0.5 shrink-0" />
              Phone and social profiles typed in by staff are saved as unverified.
            </li>
            <li className="flex gap-2">
              <Lock size={16} color="currentColor" className="mt-0.5 shrink-0" />
              Records are never merged automatically, even with the same phone or email.
            </li>
            <li className="flex gap-2">
              <ReceiptEdit size={16} color="currentColor" className="mt-0.5 shrink-0" />
              {mode === "create" ? "You can add more addresses after saving." : "Manage addresses from the customer's Addresses tab."}
            </li>
          </ul>
        </aside>
      </div>
      {inDrawer && (
        <DrawerFooter>
          <Button type="button" variant="secondary" onClick={() => router.push(backHref)}>
            Cancel
          </Button>
          <Button type="submit" form={formId} disabled={pending}>
            {pending ? "Saving…" : mode === "edit" ? "Save changes" : "Save customer"}
          </Button>
        </DrawerFooter>
      )}
    </form>
    </div>
  );
}

"use client";

import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import Link from "next/link";
import { Add, InfoCircle, Trash } from "@/lib/iconsax";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { CardHeading, FormMessages, PageTitle, SaveButton, Toggle, ToggleRow, UnsavedBar, useSettingsForm } from "@/components/admin/settings/settings-form";
import { SCARD } from "@/components/admin/settings/settings-styles";
import {
  PAYMENT_LABEL,
  type BusinessSettings,
  type DeliverySettings,
  type DeliveryZoneSetting,
  type GeneralSettings,
  type LoyaltySettings,
  type NotificationSettings,
  type PaymentMethodKey,
  type PaymentSettings,
} from "@/lib/settings/types";
import { cn } from "@/lib/cn";

const DIVISIONS = ["Barishal", "Chattogram", "Dhaka", "Khulna", "Mymensingh", "Rajshahi", "Rangpur", "Sylhet"];
const num = (v: string) => (v === "" ? NaN : Number(v));

/* ------------------------------------------------------------ business */

export function BusinessForm({ initial, readOnly }: { initial: BusinessSettings; readOnly: boolean }) {
  const f = useSettingsForm("business", initial);
  const v = f.value;
  const e = f.errors;
  const field = (k: keyof BusinessSettings, label: string, extra: Partial<React.ComponentProps<typeof Input>> = {}) => (
    <Input label={label} value={v[k]} onChange={(ev) => f.set({ [k]: ev.target.value } as Partial<BusinessSettings>)} error={e[k]} disabled={readOnly} {...extra} />
  );
  return (
    <>
      <PageTitle title="Business profile" subtitle="Who MIROON is: name, contact and address. Shown in the website footer and help pages." action={<SaveButton form={f} readOnly={readOnly} />} />
      <FormMessages form={f} readOnly={readOnly} />
      <section className={SCARD}>
        <CardHeading title="Brand" hint="The logo stays the official MIROON logo — it isn't changed from here." />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          {field("name", "Business name *", { hint: "Shown to customers and on invoices", maxLength: 60 })}
          {field("arabic_name", "Arabic name", { hint: "Optional · shown next to the logo", maxLength: 40, dir: "auto" })}
        </div>
        {field("tagline", "Tagline", { hint: `${v.tagline.length}/80`, maxLength: 80 })}
      </section>
      <section className={SCARD}>
        <CardHeading title="Contact" hint="How customers and couriers reach you. Changes show on the website straight away." />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          {field("email", "Contact email *", { type: "email" })}
          {field("phone", "Phone *", { type: "tel", placeholder: "+880 1XXX-XXXXXX" })}
          {field("whatsapp", "WhatsApp Business", { type: "tel", hint: "Used for order updates" })}
          {field("support_hours", "Support hours", { placeholder: "Sat–Thu, 10:00–20:00", maxLength: 60 })}
        </div>
      </section>
      <section className={SCARD}>
        <CardHeading title="Address and storage location" hint="One storage location for now. Used as the pickup address for couriers." />
        {field("address", "Address *", { maxLength: 200 })}
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-3">
          {field("city", "City / area *", { maxLength: 60 })}
          {field("postcode", "Postcode", { inputMode: "numeric", maxLength: 4 })}
          <Select label="Division" value={v.division} onChange={(ev) => f.set({ division: ev.target.value })} options={DIVISIONS.map((d) => ({ value: d, label: d }))} disabled={readOnly} />
        </div>
      </section>
      <section className={SCARD}>
        <CardHeading title="Social profiles" hint="Footer icons link here. Leave a field empty to hide that icon." />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          {field("facebook", "Facebook", { type: "url", placeholder: "https://facebook.com/…" })}
          {field("instagram", "Instagram", { type: "url", placeholder: "https://instagram.com/…" })}
          {field("tiktok", "TikTok", { type: "url", placeholder: "https://tiktok.com/@…" })}
          {field("youtube", "YouTube", { type: "url", placeholder: "https://youtube.com/@…" })}
        </div>
      </section>
      <section className={SCARD}>
        <CardHeading title="Registration (optional)" hint="Kept for invoices. Not shown on the website." />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          {field("trade_licence", "Trade licence no.", { placeholder: "Not added" })}
          {field("etin", "e-TIN", { placeholder: "Not added" })}
        </div>
      </section>
      <p className="flex items-start gap-2 rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
        <InfoCircle size={16} color="currentColor" className="mt-0.5 shrink-0" /> Past orders don&apos;t change. Edits apply to the website and new orders only.
      </p>
      <UnsavedBar form={f} readOnly={readOnly} />
    </>
  );
}

/* ------------------------------------------------------------ general */

export function GeneralForm({ initial, readOnly }: { initial: GeneralSettings; readOnly: boolean }) {
  const f = useSettingsForm("general", initial);
  const sample = new Date();
  return (
    <>
      <PageTitle title="General" subtitle="Currency, time zone and formats used across the admin." action={<SaveButton form={f} readOnly={readOnly} />} />
      <FormMessages form={f} readOnly={readOnly} />
      <section className={SCARD}>
        <CardHeading title="Region" hint="MIROON sells in Bangladesh only, so currency and time zone are fixed." />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          <Input label="Currency" value="BDT · Bangladeshi taka (৳)" disabled />
          <Input label="Time zone" value="Asia/Dhaka (GMT+6)" disabled />
          <Select
            label="Date format"
            value={f.value.date_format}
            onChange={(e) => f.set({ date_format: e.target.value })}
            disabled={readOnly}
            options={[
              { value: "DD MMM YYYY", label: `DD MMM YYYY · ${sample.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}` },
              { value: "DD/MM/YYYY", label: `DD/MM/YYYY · ${sample.toLocaleDateString("en-GB")}` },
            ]}
          />
          <Select
            label="Number format"
            value={f.value.number_format}
            onChange={(e) => f.set({ number_format: e.target.value })}
            disabled={readOnly}
            options={[
              { value: "en-IN", label: "Lakh · ৳12,34,567" },
              { value: "en-US", label: "Thousands · ৳1,234,567" },
            ]}
          />
          <Input label="Admin language" value="English" disabled hint="Bangla admin is not available yet" />
        </div>
      </section>
      <UnsavedBar form={f} readOnly={readOnly} />
    </>
  );
}

/* ------------------------------------------------------------ delivery */

const COURIERS = ["Steadfast", "Pathao", "RedX", "Paperfly", "Manual delivery"];

export function DeliveryForm({ initial, readOnly }: { initial: DeliverySettings; readOnly: boolean }) {
  const f = useSettingsForm("delivery", initial);
  const v = f.value;
  const setZone = (i: number, patch: Partial<DeliveryZoneSetting>) =>
    f.set({ zones: v.zones.map((z, j) => (j === i ? { ...z, ...patch } : z)) });
  const addZone = () =>
    f.set({ zones: [...v.zones, { key: "", label: "", areas: "", fee: 100, eta_min: 2, eta_max: 4, courier: "Steadfast", active: true, free_eligible: false }] });

  return (
    <>
      <PageTitle
        title="Delivery"
        subtitle="Zones and charges shown at checkout. The order system charges exactly what you set here."
        action={
          <div className="flex gap-2">
            {!readOnly && (
              <Button type="button" variant="secondary" onClick={addZone}>
                <Add size={16} color="currentColor" /> Add zone
              </Button>
            )}
            <SaveButton form={f} readOnly={readOnly} />
          </div>
        }
      />
      <FormMessages form={f} readOnly={readOnly} />
      <section className={SCARD}>
        <CardHeading title="Delivery zones" hint={`${v.zones.filter((z) => z.active).length} on · customers choose one at checkout`} />
        {f.errors.zones && <p className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{f.errors.zones}</p>}
        <div className="flex flex-col gap-[var(--spacing-md)]">
          {v.zones.map((z, i) => (
            <div key={i} className={cn("flex flex-col gap-[var(--spacing-md)] rounded-[var(--radius-2xl)] border p-[var(--spacing-lg)]", z.active ? "border-[var(--color-border-default)]" : "border-dashed border-[var(--color-border-default)] opacity-80")}>
              <div className="flex items-center justify-between gap-3">
                <span className="text-[length:var(--text-sm)] font-medium">{z.label || "New zone"}</span>
                <div className="flex items-center gap-3">
                  <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{z.active ? "On" : "Off"}</span>
                  <Toggle checked={z.active} onChange={(on) => setZone(i, { active: on })} label={`${z.label || "Zone"} on`} disabled={readOnly} />
                  {!readOnly && !["inside", "outside"].includes(z.key) && (
                    <button type="button" aria-label="Remove zone" onClick={() => f.set({ zones: v.zones.filter((_, j) => j !== i) })} className="text-[var(--color-error-500)]">
                      <Trash size={18} color="currentColor" />
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-[var(--spacing-md)] sm:grid-cols-2 lg:grid-cols-4">
                <Input label="Zone name" value={z.label} onChange={(e) => setZone(i, { label: e.target.value })} error={f.errors[`zones.${i}.label`]} disabled={readOnly} maxLength={40} />
                <Input label="Charge (৳)" type="number" min={0} value={Number.isFinite(z.fee) ? z.fee : ""} onChange={(e) => setZone(i, { fee: num(e.target.value) })} error={f.errors[`zones.${i}.fee`]} disabled={readOnly} />
                <div className="flex gap-2">
                  <Input label="Days from" type="number" min={0} value={Number.isFinite(z.eta_min) ? z.eta_min : ""} onChange={(e) => setZone(i, { eta_min: num(e.target.value) })} error={f.errors[`zones.${i}.eta`]} disabled={readOnly} />
                  <Input label="to" type="number" min={0} value={Number.isFinite(z.eta_max) ? z.eta_max : ""} onChange={(e) => setZone(i, { eta_max: num(e.target.value) })} disabled={readOnly} />
                </div>
                <Select label="Courier" value={z.courier} onChange={(e) => setZone(i, { courier: e.target.value })} options={COURIERS.map((c) => ({ value: c, label: c }))} disabled={readOnly} />
              </div>
              <Input label="Areas covered" value={z.areas} placeholder="e.g. Savar, Gazipur, Narayanganj" onChange={(e) => setZone(i, { areas: e.target.value })} disabled={readOnly} maxLength={160} hint="For staff reference" />
              <label className="flex items-center gap-2 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
                <Checkbox checked={z.free_eligible} disabled={readOnly} onChange={(e) => setZone(i, { free_eligible: e.target.checked })} />
                Free delivery applies in this zone
              </label>
            </div>
          ))}
        </div>
      </section>
      <section className={SCARD}>
        <CardHeading title="Free delivery" hint="Shown as a progress bar in the cart and on the checkout summary." />
        <Input
          label="Free delivery from (৳)"
          type="number"
          min={0}
          value={Number.isFinite(v.free_delivery_min) ? v.free_delivery_min : ""}
          onChange={(e) => f.set({ free_delivery_min: num(e.target.value) })}
          error={f.errors.free_delivery_min}
          hint="Set 0 to turn free delivery off. Applies to zones ticked above."
          disabled={readOnly}
          containerClassName="max-w-[320px]"
        />
      </section>
      <section className={SCARD}>
        <CardHeading title="Couriers" hint="Courier accounts connect in Integrations." action={<Link href="/admin/settings/integrations" className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline">Integrations</Link>} />
        <ul className="flex flex-col gap-2 text-[length:var(--text-sm)]">
          {["Steadfast", "Pathao", "RedX"].map((c) => (
            <li key={c} className="flex items-center justify-between rounded-[var(--radius-xl)] bg-[var(--color-bg-secondary)] px-4 py-3">
              <span className="font-medium">{c}</span>
              <span className="rounded-full bg-[var(--color-neutral-100)] px-2 py-0.5 text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">Not connected · book from the courier&apos;s own panel</span>
            </li>
          ))}
        </ul>
      </section>
      <section className={SCARD}>
        <CardHeading title="Preferences" />
        <Input
          label="Extra charge per additional kg (৳)"
          type="number"
          min={0}
          value={Number.isFinite(v.extra_per_kg) ? v.extra_per_kg : ""}
          onChange={(e) => f.set({ extra_per_kg: num(e.target.value) })}
          error={f.errors.extra_per_kg}
          hint="Not charged yet — products don't have weights. Kept for when they do."
          disabled={readOnly}
          containerClassName="max-w-[320px]"
        />
        <ToggleRow title="Let staff change the charge on manual orders" hint="Changes are noted on the order" checked={v.staff_can_change_fee} onChange={(b) => f.set({ staff_can_change_fee: b })} disabled={readOnly} />
      </section>
      <UnsavedBar form={f} readOnly={readOnly} />
    </>
  );
}

/* ------------------------------------------------------------ payments */

export function PaymentsForm({ initial, readOnly, onlineReady = false }: { initial: PaymentSettings; readOnly: boolean; onlineReady?: boolean }) {
  const f = useSettingsForm("payments", initial);
  const methods = Object.keys(PAYMENT_LABEL) as PaymentMethodKey[];
  return (
    <>
      <PageTitle title="Payments" subtitle="Payment methods customers can pick at checkout." action={<SaveButton form={f} readOnly={readOnly} />} />
      <FormMessages form={f} readOnly={readOnly} />
      {f.errors.methods && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{f.errors.methods}</p>}
      <section className={SCARD}>
        <CardHeading title="Checkout methods" hint="Turning a method off hides it at checkout and the order system refuses it." />
        {methods.map((m) => (
          <div key={m} className="flex flex-col gap-3 border-t border-[var(--color-border-default)] pt-[var(--spacing-lg)] first:border-t-0 first:pt-0">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[length:var(--text-sm)] font-medium">{PAYMENT_LABEL[m]}</p>
                <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                  {m === "cod"
                    ? "Customer pays the rider"
                    : m === "online"
                      ? onlineReady
                        ? "Customer pays on SSLCommerz's secure page; the order is marked paid automatically"
                        : "Connect SSLCommerz below before turning this on"
                      : "Recorded as the customer's choice; staff share payment details when confirming by phone"}
                </p>
              </div>
              <Toggle
                checked={f.value[m].enabled}
                onChange={(on) => f.set({ [m]: { ...f.value[m], enabled: on } } as Partial<PaymentSettings>)}
                label={`${PAYMENT_LABEL[m]} on`}
                disabled={readOnly || (m === "online" && !onlineReady && !f.value[m].enabled)}
              />
            </div>
            <Input
              aria-label={`${PAYMENT_LABEL[m]} description`}
              value={f.value[m].note}
              onChange={(e) => f.set({ [m]: { ...f.value[m], note: e.target.value } } as Partial<PaymentSettings>)}
              hint="Line shown under the method at checkout"
              maxLength={80}
              disabled={readOnly || !f.value[m].enabled}
            />
          </div>
        ))}
      </section>
      <p className="flex items-start gap-2 rounded-[var(--radius-2xl)] bg-[var(--color-warning-50)] p-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-warning-800)]">
        <InfoCircle size={16} color="currentColor" className="mt-0.5 shrink-0" />
        bKash, Nagad and card on their own are recorded as the customer&apos;s choice and nothing is charged. Use “Pay online” to take real payments through SSLCommerz; once it&apos;s live you can turn the separate bKash, Nagad and card options off.
      </p>
      <UnsavedBar form={f} readOnly={readOnly} />
    </>
  );
}

/* ------------------------------------------------------------ orders & points */

export function LoyaltyForm({ initial, readOnly }: { initial: LoyaltySettings; readOnly: boolean }) {
  const f = useSettingsForm("loyalty", initial);
  const v = f.value;
  const ex = 2500;
  return (
    <>
      <PageTitle title="Orders & points" subtitle="MIROON points and voucher limits applied at checkout." action={<SaveButton form={f} readOnly={readOnly} />} />
      <FormMessages form={f} readOnly={readOnly} />
      <section className={SCARD}>
        <CardHeading title="MIROON points" hint="The order system applies the same limits, so customers can't go over them." />
        <div className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2">
          <Input label="Points earned per ৳100 spent" type="number" min={0} step="0.5" value={Number.isFinite(v.points_per_100) ? v.points_per_100 : ""} onChange={(e) => f.set({ points_per_100: num(e.target.value) })} error={f.errors.points_per_100} disabled={readOnly} />
          <Input label="Points can pay up to (% of subtotal)" type="number" min={0} max={100} value={Number.isFinite(v.max_points_share) ? v.max_points_share : ""} onChange={(e) => f.set({ max_points_share: num(e.target.value) })} error={f.errors.max_points_share} disabled={readOnly} />
        </div>
        {Number.isFinite(v.points_per_100) && Number.isFinite(v.max_points_share) && (
          <p className="rounded-[var(--radius-xl)] bg-[var(--color-bg-secondary)] px-4 py-3 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            Example: a ৳{ex.toLocaleString("en-IN")} order earns {Math.floor((ex / 100) * v.points_per_100)} points and can use up to {Math.floor((ex * v.max_points_share) / 100)} points (1 point = ৳1).
          </p>
        )}
      </section>
      <section className={SCARD}>
        <CardHeading title="Vouchers" />
        <Input label="Largest voucher discount (৳)" type="number" min={0} value={Number.isFinite(v.max_voucher) ? v.max_voucher : ""} onChange={(e) => f.set({ max_voucher: num(e.target.value) })} error={f.errors.max_voucher} disabled={readOnly} containerClassName="max-w-[320px]" hint="A safety cap — no voucher can take more than this off an order" />
      </section>
      <UnsavedBar form={f} readOnly={readOnly} />
    </>
  );
}

/* ------------------------------------------------------------ notifications */

export function NotificationsForm({ initial, readOnly }: { initial: NotificationSettings; readOnly: boolean }) {
  const f = useSettingsForm("notifications", initial);
  const v = f.value;
  const rows: { k: keyof NotificationSettings; title: string; hint: string }[] = [
    { k: "new_order", title: "New order", hint: "Every order placed on the website" },
    { k: "order_cancelled", title: "Order cancelled", hint: "By the customer or staff" },
    { k: "low_stock", title: "Low stock", hint: "A variant reaches its reorder level" },
    { k: "new_review", title: "New review waiting", hint: "A customer review needs approval" },
    { k: "contact_message", title: "Contact form message", hint: "Someone writes in from the Contact page" },
    { k: "new_customer", title: "New customer", hint: "Someone creates an account" },
    { k: "daily_summary", title: "Daily summary", hint: "Sales and orders at 21:00" },
  ];
  const on = rows.filter((r) => v[r.k]).length;
  return (
    <>
      <PageTitle title="Notifications" subtitle={`${on} alerts on. Choose what the team hears about.`} action={<SaveButton form={f} readOnly={readOnly} />} />
      <FormMessages form={f} readOnly={readOnly} />
      <p className="flex items-start gap-2 rounded-[var(--radius-2xl)] bg-[var(--color-warning-50)] p-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-warning-800)]">
        <InfoCircle size={16} color="currentColor" className="mt-0.5 shrink-0" />
        Email sending isn&apos;t connected yet, so these choices are saved but no emails go out. Until then, the admin badges (Orders, Inventory) and the Overview page show the same alerts.
      </p>
      <section className={SCARD}>
        <CardHeading title="Alerts" />
        {rows.map((r) => (
          <ToggleRow key={r.k} title={r.title} hint={r.hint} checked={!!v[r.k]} onChange={(b) => f.set({ [r.k]: b } as Partial<NotificationSettings>)} disabled={readOnly} />
        ))}
      </section>
      <section className={SCARD}>
        <CardHeading title="Send to" />
        <Input label="Email addresses" value={v.recipients} onChange={(e) => f.set({ recipients: e.target.value })} placeholder="owner@miroon.example.com, ops@miroon.example.com" error={f.errors.recipients} hint="Separate with commas" disabled={readOnly} />
      </section>
      <UnsavedBar form={f} readOnly={readOnly} />
    </>
  );
}

"use client";

import * as React from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { DrawerFooter } from "@/components/admin/route-drawer";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Trash } from "@/lib/iconsax";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createOrder, updateOrder } from "@/lib/orders/actions";
import { CHANNEL_LABEL, type OrderChannel } from "@/lib/orders/types";
import { CARD, bdt } from "@/components/admin/orders/ui";

export interface VariantOption { id: string; label: string; sku: string; price: number; onHand: number }
export interface CustomerOption { id: string; code: string; name: string; phone: string | null; address: string | null; source: string }
export interface ZoneOption { key: string; label: string; fee: number }

interface Line { variantId: string; label: string; sku: string; quantity: number; unitPrice: number }

interface Props {
  mode: "create" | "edit";
  orderId?: string;
  orderLabel?: string;
  variants: VariantOption[];
  customers?: CustomerOption[];
  zones: ZoneOption[];
  paymentMethods: { value: string; label: string }[];
  freeDeliveryMin: number;
  initial?: { lines: Line[]; address: string; zone: string; shippingFee: number; discount: number; customerName: string };
  confirmed?: boolean;
}

const SOURCE_TO_CHANNEL: Record<string, OrderChannel> = { facebook: "facebook", instagram: "instagram", whatsapp: "whatsapp", phone: "phone", walk_in: "walk_in" };

export function OrderForm(p: Props) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [fe, setFe] = React.useState<Record<string, string>>({});

  const [customerId, setCustomerId] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [channel, setChannel] = React.useState<OrderChannel>("phone");
  const [lines, setLines] = React.useState<Line[]>(p.initial?.lines ?? []);
  const [pick, setPick] = React.useState("");
  const [address, setAddress] = React.useState(p.initial?.address ?? "");
  const [zone, setZone] = React.useState(p.initial?.zone ?? p.zones[0]?.key ?? "");
  const [fee, setFee] = React.useState(String(p.initial?.shippingFee ?? p.zones[0]?.fee ?? 0));
  const [feeTouched, setFeeTouched] = React.useState(p.mode === "edit");
  const [discount, setDiscount] = React.useState(String(p.initial?.discount ?? 0));
  const [method, setMethod] = React.useState(p.paymentMethods[0]?.value ?? "cod");
  const [paid, setPaid] = React.useState(false);
  const [note, setNote] = React.useState("");
  const [confirmNow, setConfirmNow] = React.useState(false);
  const [reason, setReason] = React.useState("");

  const customer = p.customers?.find((c) => c.id === customerId) ?? null;
  const matches = React.useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !p.customers) return [];
    const digits = q.replace(/\D/g, "");
    return p.customers
      .filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || (digits.length >= 3 && (c.phone ?? "").replace(/\D/g, "").includes(digits)))
      .slice(0, 8);
  }, [query, p.customers]);

  const subtotal = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0);
  const zoneObj = p.zones.find((z) => z.key === zone);
  const suggestedFee = zoneObj ? (p.freeDeliveryMin > 0 && subtotal >= p.freeDeliveryMin ? 0 : zoneObj.fee) : 0;
  const feeNum = feeTouched ? Number(fee) : suggestedFee;
  const discNum = Number(discount) || 0;
  const total = Math.max(0, subtotal + (Number.isFinite(feeNum) ? feeNum : 0) - discNum);
  const stockOf = (id: string) => p.variants.find((v) => v.id === id)?.onHand;

  const chooseCustomer = (c: CustomerOption) => {
    setCustomerId(c.id);
    setQuery("");
    if (!address && c.address) setAddress(c.address);
    if (SOURCE_TO_CHANNEL[c.source]) setChannel(SOURCE_TO_CHANNEL[c.source]);
  };

  const addLine = (id: string) => {
    const v = p.variants.find((x) => x.id === id);
    if (!v) return;
    setLines((ls) => (ls.some((l) => l.variantId === id) ? ls.map((l) => (l.variantId === id ? { ...l, quantity: l.quantity + 1 } : l)) : [...ls, { variantId: v.id, label: v.label, sku: v.sku, quantity: 1, unitPrice: v.price }]));
    setPick("");
  };
  const patch = (id: string, change: Partial<Line>) => setLines((ls) => ls.map((l) => (l.variantId === id ? { ...l, ...change } : l)));

  const submit = () =>
    start(async () => {
      setError(null);
      setFe({});
      const items = lines.map((l) => ({ variant_id: l.variantId, quantity: l.quantity, unit_price: l.unitPrice }));
      const shipping_fee = Number.isFinite(feeNum) ? feeNum : -1;
      const res =
        p.mode === "create"
          ? await createOrder({
              customer_id: customerId,
              channel,
              items,
              address,
              delivery_zone: zoneObj?.label ?? zone,
              shipping_fee,
              discount: discNum,
              payment_method: method,
              payment_status: paid ? "paid" : "unpaid",
              note,
              confirm_now: confirmNow,
            })
          : await updateOrder(p.orderId!, { items, address, delivery_zone: zoneObj?.label ?? zone, shipping_fee, discount: discNum, reason });
      if (!res.success) {
        setError(res.error);
        setFe(res.fieldErrors ?? {});
        return;
      }
      router.push(`/admin/orders/${p.mode === "create" ? res.id : p.orderId}`);
      router.refresh();
    });

  const pickable = p.variants.filter((v) => !lines.some((l) => l.variantId === v.id));

  const submitButton = (
    <Button type="button" disabled={pending || lines.length === 0} onClick={submit}>
      {pending ? "Saving…" : p.mode === "create" ? "Create order" : "Save changes"}
    </Button>
  );
  const cancelLink = (
    <Link href={p.mode === "create" ? "/admin/orders" : `/admin/orders/${p.orderId}`} className={buttonVariants({ variant: "secondary" })}>
      Cancel
    </Link>
  );

  return (
    <div className="@container">
    <div className="grid gap-[var(--spacing-xl)] @3xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex flex-col gap-[var(--spacing-xl)]">
        {p.mode === "create" ? (
          <section className={CARD} aria-label="Customer">
            <h2 className="text-[length:var(--text-lg)] font-medium">Customer</h2>
            {customer ? (
              <div className="flex items-center justify-between gap-3 rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] p-[var(--spacing-md)]">
                <div className="flex flex-col text-[length:var(--text-sm)]">
                  <span className="font-medium">{customer.name}</span>
                  <span className="text-[var(--color-text-tertiary)]">{[customer.code, customer.phone].filter(Boolean).join(" · ")}</span>
                </div>
                <Button type="button" size="xsmall" variant="secondary" onClick={() => setCustomerId("")}>Change</Button>
              </div>
            ) : (
              <div className="relative flex flex-col gap-2">
                <Input label="Find by name, phone or customer ID" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. 01712 or Rahima" error={fe.customer_id} autoComplete="off" />
                {matches.length > 0 && (
                  <ul className="flex flex-col overflow-hidden rounded-[var(--radius-2xl)] border border-[var(--color-border-default)]">
                    {matches.map((c) => (
                      <li key={c.id}>
                        <button type="button" onClick={() => chooseCustomer(c)} className="flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-[length:var(--text-sm)] hover:bg-[var(--color-bg-secondary)]">
                          <span className="font-medium">{c.name}</span>
                          <span className="text-[var(--color-text-tertiary)]">{[c.phone, c.code].filter(Boolean).join(" · ")}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {query.trim().length > 1 && matches.length === 0 && <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No customer matches “{query}”.</p>}
                <Link href="/admin/customers/new" className="w-fit text-[length:var(--text-sm)] text-[var(--color-brand-text)] hover:underline">Add a new customer</Link>
              </div>
            )}
            <Select label="Where did the order come from?" value={channel} onChange={(e) => setChannel(e.target.value as OrderChannel)} options={(Object.keys(CHANNEL_LABEL) as OrderChannel[]).filter((c) => c !== "website").map((c) => ({ value: c, label: CHANNEL_LABEL[c] }))} />
          </section>
        ) : (
          <section className={CARD} aria-label="Customer">
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Customer: <span className="font-medium text-[var(--color-text-primary)]">{p.initial?.customerName}</span>. To change the customer, cancel this order and create a new one.</p>
          </section>
        )}

        <section className={CARD} aria-label="Items">
          <h2 className="text-[length:var(--text-lg)] font-medium">Items</h2>
          {lines.length === 0 ? (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">Add at least one product.</p>
          ) : (
            <ul className="flex flex-col divide-y divide-[var(--color-border-default)]">
              {lines.map((l) => {
                const stock = stockOf(l.variantId);
                return (
                  <li key={l.variantId} className="flex flex-wrap items-end gap-[var(--spacing-md)] py-[var(--spacing-md)]">
                    <div className="flex min-w-[180px] flex-1 flex-col gap-0.5">
                      <span className="text-[length:var(--text-sm)] font-medium">{l.label}</span>
                      <span className={`text-[length:var(--text-xs)] ${stock !== undefined && stock < l.quantity ? "text-[var(--color-error-500)]" : "text-[var(--color-text-tertiary)]"}`}>
                        {l.sku}{stock !== undefined ? ` · ${stock} in stock` : " · no longer on sale"}
                      </span>
                    </div>
                    <Input containerClassName="w-20" label="Qty" type="number" min={1} max={99} value={String(l.quantity)} onChange={(e) => patch(l.variantId, { quantity: Math.max(1, Math.min(99, Math.floor(Number(e.target.value) || 1))) })} />
                    <Input containerClassName="w-28" label="Price (৳)" type="number" min={0} value={String(l.unitPrice)} onChange={(e) => patch(l.variantId, { unitPrice: Math.max(0, Number(e.target.value) || 0) })} />
                    <span className="h-12 min-w-20 text-right text-[length:var(--text-sm)] font-medium leading-[48px]">{bdt(l.unitPrice * l.quantity)}</span>
                    <Button type="button" variant="tertiary" iconOnly size="small" aria-label={`Remove ${l.label}`} onClick={() => setLines((ls) => ls.filter((x) => x.variantId !== l.variantId))}>
                      <Trash size={18} color="currentColor" />
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
          <Select
            label="Add product"
            value={pick}
            placeholder={pickable.length ? "Choose a product" : "No more products to add"}
            onChange={(e) => addLine(e.target.value)}
            options={pickable.map((v) => ({ value: v.id, label: `${v.label} — ${bdt(v.price)} · ${v.onHand} in stock` }))}
          />
          {fe.items && <p className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{fe.items}</p>}
        </section>

        <section className={CARD} aria-label="Delivery">
          <h2 className="text-[length:var(--text-lg)] font-medium">Delivery</h2>
          <Textarea label="Delivery address" rows={3} value={address} onChange={(e) => setAddress(e.target.value)} placeholder="House, road, area, thana, district" error={fe.address} maxLength={500} />
          <div className="grid gap-[var(--spacing-md)] sm:grid-cols-2">
            <Select label="Delivery zone" value={zone} onChange={(e) => { setZone(e.target.value); if (p.mode === "create") setFeeTouched(false); }} options={p.zones.map((z) => ({ value: z.key, label: `${z.label} — ${bdt(z.fee)}` }))} />
            <Input
              label="Delivery charge (৳)"
              type="number"
              min={0}
              value={feeTouched ? fee : String(suggestedFee)}
              onChange={(e) => { setFeeTouched(true); setFee(e.target.value); }}
              error={fe.shipping_fee}
              hint={!feeTouched && suggestedFee === 0 && zoneObj && zoneObj.fee > 0 ? `Free over ${bdt(p.freeDeliveryMin)}` : undefined}
            />
          </div>
        </section>

        {p.mode === "create" ? (
          <section className={CARD} aria-label="Payment">
            <h2 className="text-[length:var(--text-lg)] font-medium">Payment</h2>
            <Select label="Payment method" value={method} onChange={(e) => setMethod(e.target.value)} options={p.paymentMethods} error={fe.payment_method} />
            {method !== "cod" && (
              <label className="flex items-start gap-2 text-[length:var(--text-sm)]">
                <Checkbox checked={paid} onChange={(e) => setPaid(e.target.checked)} className="mt-0.5" />
                <span>Payment already received<span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Only tick this once the money is in your account.</span></span>
              </label>
            )}
            <Textarea label="Internal note (optional)" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Gift wrap, call before delivery…" maxLength={1000} />
          </section>
        ) : (
          <section className={CARD} aria-label="Reason">
            <h2 className="text-[length:var(--text-lg)] font-medium">Why are you changing it?</h2>
            <Textarea label="Reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Customer asked to swap size M for L" error={fe.reason} maxLength={500} />
            {p.confirmed && <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">This order is confirmed: saving frees its reserved stock and reserves the new items.</p>}
          </section>
        )}
      </div>

      <aside className="flex flex-col gap-[var(--spacing-xl)] @3xl:sticky @3xl:top-6 @3xl:self-start">
        <section className={CARD} aria-label="Summary">
          <h2 className="text-[length:var(--text-lg)] font-medium">Summary</h2>
          <dl className="flex flex-col gap-2 text-[length:var(--text-sm)]">
            <div className="flex justify-between"><dt className="text-[var(--color-text-secondary)]">Subtotal</dt><dd>{bdt(subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-[var(--color-text-secondary)]">Delivery</dt><dd>{bdt(Number.isFinite(feeNum) ? feeNum : 0)}</dd></div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[var(--color-text-secondary)]">Discount</dt>
              <dd><input aria-label="Discount (৳)" type="number" min={0} value={discount} onChange={(e) => setDiscount(e.target.value)} className="h-12 w-28 rounded-full border border-[var(--color-border-default)] px-3 text-right outline-none focus:border-[var(--color-brand-500)]" /></dd>
            </div>
            {fe.discount && <p className="text-[length:var(--text-xs)] text-[var(--color-error-500)]">{fe.discount}</p>}
            <div className="mt-1 flex justify-between border-t border-[var(--color-border-default)] pt-3 text-[length:var(--text-md)] font-medium"><dt>Total</dt><dd>{bdt(total)}</dd></div>
          </dl>
          {p.mode === "create" && (
            <label className="flex items-start gap-2 text-[length:var(--text-sm)]">
              <Checkbox checked={confirmNow} onChange={(e) => setConfirmNow(e.target.checked)} className="mt-0.5" />
              <span>Confirm now and reserve stock<span className="block text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Leave unticked to keep it pending until you&apos;ve called the customer.</span></span>
            </label>
          )}
          {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
          <DrawerFooter
            inline={
              <>
                {submitButton}
                {cancelLink}
              </>
            }
          >
            <span className="mr-auto text-[length:var(--text-md)] font-medium tabular-nums text-[var(--color-text-primary)]">Total {bdt(total)}</span>
            {cancelLink}
            {submitButton}
          </DrawerFooter>
        </section>
      </aside>
    </div>
    </div>
  );
}

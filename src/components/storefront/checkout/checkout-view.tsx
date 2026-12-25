"use client";

import { Input } from "@/components/ui/input";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState, useTransition } from "react";
import { useBag, clearCart, lineKey } from "@/components/storefront/bag-store";
import { spendAtCheckout } from "@/components/storefront/account/points-store";
import { addPlacedOrder, type PlacedOrder } from "@/components/storefront/account/orders-store";
import { placeOrder as placeOrderAction } from "@/lib/storefront/place-order";
import { startOnlinePayment } from "@/lib/payments/actions";
import { OrderPlacedModal } from "./order-placed-modal";
import { ArrowDown2, Award, CallCalling, Card, Headphone, Money, ShieldTick, Wallet, Wallet2 } from "@/lib/iconsax";
import type { Icon } from "iconsax-react";
import { formatBDT, formatNumber } from "@/lib/storefront/account";
import { ProductThumb, Toggle, useToast } from "@/components/storefront/account/ui";
import { useDeliveryRules } from "@/components/storefront/store-config";
import type { SavedDelivery } from "@/lib/storefront/saved-address";
import { FlowBanner, Stepper, SummaryLine, SummaryShell } from "./shared";
import { giftEditHref, giftPayload, giftSummary, type GiftLine } from "@/lib/gifts/shared";
import { usePoints } from "@/components/storefront/account/points-store";

export type CheckoutItem = { slug: string; name: string; variant: string; price: number; compareAt: number | null; qty: number };

const PRICE = "text-[#d54033]";

const PAYMENTS: { id: string; label: string; body: string; icon: Icon }[] = [
  { id: "cod", label: "ক্যাশ অন ডেলিভারি", body: "পণ্য হাতে পেয়ে টাকা দিন", icon: Money },
  { id: "online", label: "বিকাশ / নগদ / কার্ড", body: "অনলাইনে নিরাপদে পেমেন্ট করুন", icon: ShieldTick },
  { id: "bkash", label: "বিকাশ", body: "বিকাশ অ্যাকাউন্ট থেকে পেমেন্ট", icon: Wallet2 },
  { id: "nagad", label: "নগদ", body: "নগদ অ্যাকাউন্ট থেকে পেমেন্ট", icon: Wallet },
  { id: "card", label: "কার্ড", body: "ভিসা, মাস্টারকার্ড বা অ্যামেক্স", icon: Card },
];

const AREAS: Record<string, string[]> = {
  Dhaka: ["Dhanmondi", "Gulshan", "Banani", "Mirpur", "Mohammadpur", "Uttara", "Motijheel", "Bashundhara"],
  Chattogram: ["Agrabad", "Panchlaish", "Khulshi", "Halishahar"],
  Khulna: ["Sonadanga", "Khalishpur", "Daulatpur"],
  Satkhira: ["Shyamnagar", "Satkhira Sadar", "Kaliganj"],
  Sylhet: ["Zindabazar", "Ambarkhana", "Upashahar"],
  Rajshahi: ["Boalia", "Motihar", "Shah Makhdum"],
};

const VOUCHER_RULES: Record<string, { amount: number; min: number }> = {
  "free-delivery": { amount: -1, min: 0 },
  "300-off": { amount: 300, min: 1500 },
  "500-off": { amount: 500, min: 2500 },
  "1500-off": { amount: 1500, min: 6000 },
};

/** "Sun 6 – Mon 7 Dec" — working-day window from today. */
function etaRange(a: number, b: number) {
  const d = (n: number) => {
    const x = new Date();
    x.setDate(x.getDate() + n);
    return x;
  };
  const fmt = (x: Date, month: boolean) =>
    x.toLocaleDateString("bn-BD-u-nu-latn", { weekday: "short", day: "numeric", ...(month ? { month: "short" } : {}) }).replace(",", "");
  const from = d(a);
  const to = d(b);
  return `${fmt(from, from.getMonth() !== to.getMonth())} – ${fmt(to, true)}`;
}

function Radio({ checked }: { checked: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-5 shrink-0 items-center justify-center rounded-full border-[1.5px] bg-white ${
        checked ? "border-[#89122e]" : "border-[#cacfd8]"
      }`}
    >
      {checked && <span className="size-2.5 rounded-full bg-[#89122e]" />}
    </span>
  );
}

function optionClass(active: boolean) {
  return `flex w-full cursor-pointer items-center gap-3.5 rounded-[20px] px-4 py-4 text-left transition-colors sm:px-[18px] ${
    active ? "border-[1.5px] border-[#89122e] bg-[#fdf1f4]" : "border border-[#e1e4ea] hover:bg-[#f9f9fb]"
  }`;
}

function CardTitle({ n, children }: { n: number; children: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-7 items-center justify-center rounded-full bg-[#fdf1f4] text-sm font-medium text-[#750d2e]">{n}</span>
      <h2 className="text-xl font-medium leading-[30px] tracking-[-0.1px] text-[#181b25]">{children}</h2>
    </div>
  );
}

/* Figma pill fields (4454:12171 etc.) */
const pill =
  "h-14 w-full min-w-0 rounded-full border border-[#e1e4ea] bg-white px-5 text-base leading-6 tracking-[-0.1px] text-[#181b25] outline-none transition-[border-color,box-shadow] placeholder:text-[#717784] focus:border-[#89122e] focus:shadow-focus-brand sm:px-6";

function Label({ children, optional, htmlFor }: { children: string; optional?: boolean; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25]">
      {children}
      {optional && <span className="text-[#717784]"> (ঐচ্ছিক)</span>}
    </label>
  );
}

function PillSelect({ id, value, onChange, options }: { id: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div className="relative w-full">
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className={`${pill} cursor-pointer appearance-none pr-12`}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ArrowDown2 size={16} variant="Linear" className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 text-[#525866]" />
    </div>
  );
}

export function CheckoutView({ firstName, saved, onlineReady = false }: { firstName: string; saved: SavedDelivery; onlineReady?: boolean }) {
  const toast = useToast();
  const { cart, seeded } = useBag();
  const items: (CheckoutItem & { key: string; image: string | null; gift?: GiftLine })[] = cart.map((l) => ({
    key: lineKey(l),
    slug: l.slug,
    name: l.name,
    variant: l.variant,
    price: l.price,
    compareAt: l.compareAt ?? null,
    qty: l.qty,
    image: l.image,
    gift: l.gift,
  }));
  const [pending, startTransition] = useTransition();
  const [redirecting, setRedirecting] = useState(false);
  const [placed, setPlaced] = useState<PlacedOrder | null>(null);
  const { balance, vouchers } = usePoints();

  const savedDistrict = saved?.district && AREAS[saved.district] ? saved.district : "Dhaka";
  const [form, setForm] = useState({
    name: saved?.name ?? "",
    phone: saved?.phone ?? "",
    email: saved?.email ?? "",
    district: saved?.district || "Dhaka",
    area: saved?.area || AREAS[savedDistrict][0],
    postcode: saved?.postcode ?? "",
    address: saved?.line ?? "",
    note: "",
  });
  const rules = useDeliveryRules();
  // Launch: cash on delivery, plus online (bKash, Nagad, cards via SSLCommerz) once the gateway is connected.
  // Manual bKash/Nagad/card options stay in PAYMENTS but are not offered.
  const enabledPayments = PAYMENTS.filter((p) =>
    p.id === "cod"
      ? rules.payments.cod?.enabled !== false
      : p.id === "online" && onlineReady && rules.payments.online?.enabled === true
  );
  const [deliveryKey, setDelivery] = useState<string>(form.district === "Dhaka" ? "inside" : "outside");
  const delivery = rules.validZone(deliveryKey);
  const zoneInfo = rules.zoneFor(delivery);
  const feeFor = rules.fee;
  const pointsEarned = rules.pointsEarned;
  const [paymentPick, setPayment] = useState("cod");
  const payment = enabledPayments.some((p) => p.id === paymentPick) ? paymentPick : enabledPayments[0]?.id ?? "cod";
  const [usePointsOn, setUsePointsOn] = useState(true);
  const [points, setPoints] = useState<number | null>(null);
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [voucherInput, setVoucherInput] = useState("");
  const [voucher, setVoucher] = useState<{ code: string; amount: number; label: string } | null>(null);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; address?: string }>({});

  // Carried over from the cart page: ?zone=outside&voucher=CODE
  useEffect(() => {
    const t = setTimeout(() => {
      const sp = new URLSearchParams(window.location.search);
      const z = sp.get("zone");
      if (z) setDelivery(z);
      const code = sp.get("voucher");
      if (code) {
        setVoucherInput(code.toUpperCase());
        setVoucherOpen(true);
      }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const savings = items.reduce((s, i) => s + (i.compareAt && i.compareAt > i.price ? (i.compareAt - i.price) * i.qty : 0), 0);
  const deliveryFee = feeFor(delivery, subtotal);
  const maxPoints = Math.max(0, Math.min(balance, Math.floor((subtotal * rules.maxPointsShare) / 100)));
  const pointsUsed = usePointsOn ? Math.min(points ?? maxPoints, maxPoints) : 0;
  const voucherOff = voucher ? (voucher.amount === -1 ? deliveryFee : voucher.amount) : 0;
  const total = Math.max(0, subtotal + deliveryFee - pointsUsed - voucherOff);
  const earn = pointsEarned(total);
  const paymentLabel = (PAYMENTS.find((p) => p.id === payment) ?? PAYMENTS[0]).label;
  const pct = maxPoints ? (pointsUsed / maxPoints) * 100 : 0;

  const districts = useMemo(() => (AREAS[form.district] ? Object.keys(AREAS) : [form.district, ...Object.keys(AREAS)]), [form.district]);
  const areas = useMemo(() => {
    const list = AREAS[form.district] ?? [];
    return list.includes(form.area) || !form.area ? list : [form.area, ...list];
  }, [form.district, form.area]);
  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (k in errors) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  function applyVoucher() {
    const code = voucherInput.trim().toUpperCase();
    const owned = vouchers.find((v) => v.code === code);
    if (!owned) {
      toast("এই কোডটি আপনার অ্যাকাউন্টে নেই");
      return;
    }
    const rule = VOUCHER_RULES[owned.voucherId] ?? { amount: 0, min: 0 };
    if (subtotal < rule.min) {
      toast(`এই ভাউচারের জন্য কমপক্ষে ${formatBDT(rule.min)} এর অর্ডার লাগবে`);
      return;
    }
    setVoucher({ code, amount: rule.amount, label: owned.title });
    setVoucherOpen(false);
    toast(`${owned.title} applied`);
  }

  function placeOrder() {
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = "আপনার পুরো নাম লিখুন";
    if (form.phone.replace(/\D/g, "").length < 10) next.phone = "সঠিক ফোন নম্বর লিখুন";
    if (!form.address.trim()) next.address = "বাসা, রোড আর এলাকা লিখুন";
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(next.name ? "co-name" : next.phone ? "co-phone" : "co-address")?.focus();
      toast("ডেলিভারির তথ্য একবার দেখে নিন");
      return;
    }
    const address = [form.address.trim(), form.area, form.district, form.postcode].filter(Boolean).join(", ");
    const snapshot = items;
    startTransition(async () => {
      const res = await placeOrderAction({
        items: snapshot.map((i) => ({ slug: i.slug, qty: i.qty, variant: i.variant || null, gift: i.gift ? giftPayload(i.gift) : undefined })),
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        address,
        zone: delivery,
        payment,
        points: pointsUsed,
        voucherCode: voucher?.code ?? null,
        voucherAmount: voucherOff,
        note: form.note,
      });
      if (!res.ok) {
        toast(res.error);
        return;
      }
      const order: PlacedOrder = {
        id: res.number,
        placedOn: new Date().toLocaleDateString("bn-BD-u-nu-latn", { day: "numeric", month: "short", year: "numeric" }),
        status: "to-confirm",
        itemCount: snapshot.reduce((n, i) => n + i.qty, 0),
        total: res.total,
        thumbs: snapshot.map((i) => i.name),
        images: snapshot.map((i) => i.image),
        detail: `${etaRange(zoneInfo.eta_min, zoneInfo.eta_max)} · ${form.area}`,
        secondaryAction: "Track order",
        payment: paymentLabel,
        name: form.name.trim(),
        phone: form.phone.trim(),
        address,
        eta: etaRange(zoneInfo.eta_min, zoneInfo.eta_max),
        zone: `${zoneInfo.label}  ·  ${rules.eta(delivery)} working days`,
        pointsToEarn: pointsEarned(res.total),
      };
      addPlacedOrder(order);
      spendAtCheckout(Math.min(pointsUsed, res.discount), res.number, voucher?.code);
      clearCart();
      if (payment === "online") {
        // The order exists now; send the customer to SSLCommerz's secure page to pay for it.
        const pay = await startOnlinePayment(res.id);
        if (pay.ok && pay.data) {
          setRedirecting(true);
          window.location.assign(pay.data.url);
          return;
        }
        toast(pay.ok ? "পেমেন্ট পেজ খোলা যায়নি।" : pay.error);
        setPlaced({ ...order, payment: "অনলাইন · এখনো পেমেন্ট হয়নি" });
        return;
      }
      setPlaced(order);
    });
  }

  if (placed) {
    return <OrderPlacedModal order={placed} />;
  }

  const banner = (
    <FlowBanner
      title={`আর একটু${firstName ? `, ${firstName}` : ""}`}
      subtitle="তথ্যগুলো দেখে অর্ডার করুন। পাঠানোর আগে আমরা ফোন করে কনফার্ম করব।"
      chips={[
        { icon: Money, label: "ক্যাশ অন ডেলিভারি" },
        { icon: Headphone, label: "পাঠানোর আগে কনফার্মেশন কল" },
        ...(pointsUsed > 0 ? [{ icon: Award, label: `পয়েন্টে ${formatBDT(pointsUsed)} সাশ্রয়` }] : []),
      ]}
    />
  );

  if (!seeded) {
    return (
      <div className="flex w-full flex-col gap-9">
        <div className="h-[176px] w-full animate-pulse rounded-3xl bg-[#f5f7fa]" />
        <div className="h-[640px] w-full animate-pulse rounded-[20px] bg-[#f5f7fa]" aria-label="Loading your bag" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <>
        {banner}
        <div className="flex w-full flex-col items-center gap-3 rounded-[20px] border border-dashed border-[#e1e4ea] px-6 py-20 text-center">
          <p className="text-xl font-medium leading-[30px] text-[#181b25]">কার্ট খালি</p>
          <p className="max-w-[360px] text-sm leading-5 text-[#717784]">পছন্দের পণ্য যোগ করে এখানে ফিরে আসুন।</p>
          <Link href="/search" className="mt-2 inline-flex h-14 whitespace-nowrap items-center rounded-full bg-[#89122e] px-6 text-sm font-medium text-white hover:bg-[#750d2e]">
            পণ্য দেখুন
          </Link>
        </div>
      </>
    );
  }


  return (
    <>
      {banner}
      <Stepper current={2} />

      <div className="flex w-full flex-col items-start gap-5 lg:flex-row">
        <div className="flex w-full min-w-0 flex-1 flex-col gap-6">
          {/* Figma 4392:14050 */}
          <section className="flex w-full flex-col gap-5 rounded-[20px] border border-[#e1e4ea] p-4 sm:p-6 md:p-7">
            <CardTitle n={1}>ডেলিভারির তথ্য</CardTitle>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input id="co-name" label="পুরো নাম" value={form.name} onChange={(e) => set("name")(e.target.value)} autoComplete="name" placeholder="আপনার পুরো নাম" error={errors.name} />
              <Input id="co-phone" label="ফোন নম্বর" phone value={form.phone} onChange={(e) => set("phone")(e.target.value)} placeholder="1XXX-XXXXXX" error={errors.phone} />
              <Input id="co-email" label="ইমেইল" optional type="email" value={form.email} onChange={(e) => set("email")(e.target.value)} autoComplete="email" placeholder="name@example.com" />
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="co-district">জেলা</Label>
                <PillSelect
                  id="co-district"
                  value={form.district}
                  onChange={(v) => {
                    setForm((f) => ({ ...f, district: v, area: (AREAS[v] ?? [""])[0] }));
                    setDelivery(v === "Dhaka" ? "inside" : "outside");
                  }}
                  options={districts}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="co-area">এলাকা / থানা</Label>
                <PillSelect id="co-area" value={form.area} onChange={set("area")} options={areas} />
              </div>
              <Input id="co-post" label="পোস্টকোড" optional value={form.postcode} onChange={(e) => set("postcode")(e.target.value)} inputMode="numeric" autoComplete="postal-code" placeholder="1209" />
            </div>
            <Input
              id="co-address"
              label="পুরো ঠিকানা"
              value={form.address}
              onChange={(e) => set("address")(e.target.value)}
              autoComplete="street-address"
              placeholder="বাসা, রোড আর এলাকা"
              error={errors.address}
            />
            <Input id="co-note" label="ডেলিভারি নোট" optional value={form.note} onChange={(e) => set("note")(e.target.value)} placeholder="যেমন: আসার আগে ফোন দিন" />

            <p className="text-sm font-medium leading-5 text-[#181b25]">ডেলিভারি পদ্ধতি</p>
            <div role="radiogroup" aria-label="Delivery method" className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {rules.zones.map((d) => {
                const k = d.key;
                const active = delivery === k;
                const fee = feeFor(k, subtotal);
                return (
                  <button key={k} type="button" role="radio" aria-checked={active} onClick={() => setDelivery(k)} className={optionClass(active)}>
                    <Radio checked={active} />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 font-medium">
                      <span className="text-base leading-6 text-[#181b25]">{d.label}</span>
                      <span className="text-xs leading-4 text-[#717784]">Arrives in {d.eta_min}–{d.eta_max} days</span>
                    </span>
                    <span className={`text-base font-medium ${PRICE}`}>{fee ? formatBDT(fee) : "ফ্রি"}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Figma 4392:14120 */}
          <section className="flex w-full flex-col gap-5 rounded-[20px] border border-[#e1e4ea] p-4 sm:p-6 md:p-7">
            <CardTitle n={2}>পেমেন্ট</CardTitle>
            <div role="radiogroup" aria-label="Payment method" className="flex flex-col gap-3">
              {enabledPayments.map((p) => {
                const active = payment === p.id;
                const IconC = p.icon;
                return (
                  <button key={p.id} type="button" role="radio" aria-checked={active} onClick={() => setPayment(p.id)} className={optionClass(active)}>
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-[10px] border border-[#f2f5f8] bg-white text-[#89122e]">
                      <IconC size={18} variant="Linear" />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 font-medium">
                      <span className="text-base leading-6 text-[#181b25]">{p.label}</span>
                      <span className="text-xs leading-4 text-[#717784]">{p.body}</span>
                    </span>
                    <Radio checked={active} />
                  </button>
                );
              })}
            </div>
            {payment === "online" && (
              <p className="flex items-start gap-2 rounded-xl bg-[#f5f7fa] px-4 py-3 text-sm leading-5 text-[#525866]">
                <ShieldTick size={16} variant="Linear" className="mt-0.5 shrink-0" />
                অর্ডার করার পর SSLCommerz-এর সুরক্ষিত পেজে পেমেন্ট করবেন। আপনার কার্ডের তথ্য আমরা দেখি না, রাখিও না।
              </p>
            )}
            {payment !== "cod" && payment !== "online" && (
              <p className="flex items-start gap-2 rounded-xl bg-[#f5f7fa] px-4 py-3 text-sm leading-5 text-[#525866]">
                <CallCalling size={16} variant="Linear" className="mt-0.5 shrink-0" />
                এখন অনলাইনে কোনো টাকা কাটা হবে না। অর্ডার কনফার্ম করতে ফোন দিলে {paymentLabel}-এ কীভাবে পেমেন্ট করবেন জানিয়ে দেব।
              </p>
            )}
          </section>
        </div>

        {/* Figma 4392:14154 */}
        <SummaryShell
          deliveringTo={`${form.area ? `${form.area}, ` : ""}${form.district} · ${zoneInfo.label}`}
          changeHref="#co-district"
          footnotes={
            <>
              {balance > 0 && (
                <p className="flex items-center gap-1.5 text-xs font-medium leading-4 text-[#750d2e]">
                  <Award size={14} variant="Linear" className="shrink-0" />
                  {formatNumber(balance - pointsUsed)} পয়েন্ট বাকি · এই অর্ডারে আরও {earn} পয়েন্ট পাবেন
                </p>
              )}
              <p className="flex items-start gap-2 text-xs font-medium leading-4 text-[#717784]">
                <ShieldTick size={14} variant="Linear" className="shrink-0" />
                <span>
                  By placing this order you agree to our{" "}
                  <Link href="/terms" className="underline">
                    terms
                  </Link>{" "}
                  and{" "}
                  <Link href="/returns-exchanges" className="underline">
                    returns policy
                  </Link>
                  . We’ll call to confirm before dispatch.
                </span>
              </p>
            </>
          }
        >
          <div className="flex items-center justify-between font-medium tracking-[-0.1px]">
            <h2 className="text-xl leading-[30px] text-[#181b25]">আপনার অর্ডার</h2>
            <Link href="/cart" className="text-sm leading-5 text-[#750d2e] hover:underline">
              কার্ট এডিট করুন
            </Link>
          </div>

          <ul className="flex flex-col gap-3.5">
            {items.map((i) => (
              <li key={i.key} className="flex items-center gap-3">
                <div className="relative shrink-0">
                  {i.image ? (
                    <span className="relative block size-14 overflow-hidden rounded-[10px] bg-[#f9f9f9]">
                      <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />
                    </span>
                  ) : (
                    <ProductThumb name={i.name} size={56} />
                  )}
                  <span className="absolute -top-1.5 left-11 flex size-5 items-center justify-center rounded-full bg-[#181b25] text-xs font-medium text-white">
                    {i.qty}
                  </span>
                </div>
                <Link href={i.gift ? giftEditHref(i) : `/product/${i.slug}`} className="flex min-w-0 flex-1 flex-col font-medium tracking-[-0.1px] hover:underline">
                  <span className="truncate text-sm leading-5 text-[#181b25]">{i.name.split(" · ")[0]}</span>
                  <span className="truncate text-xs leading-4 text-[#717784]">{[i.variant, i.gift && giftSummary(i.gift)].filter(Boolean).join(" · ")}</span>
                </Link>
                <span className={`whitespace-nowrap text-sm font-medium ${PRICE}`}>{formatBDT(i.price * i.qty)}</span>
              </li>
            ))}
          </ul>

          {(maxPoints > 0 || vouchers.length > 0) && (
            <div className="flex flex-col gap-3 rounded-2xl border border-[#f2a39e] bg-white p-4">
              {maxPoints > 0 && (
                <>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
                        <Award size={16} variant="Linear" />
                      </span>
                      <span className="flex min-w-0 flex-col font-medium tracking-[-0.1px]">
                        <span className="text-sm leading-5 text-[#181b25]">MIROON পয়েন্ট ব্যবহার করুন</span>
                        <span className="text-xs leading-4 text-[#717784]">{formatNumber(balance)} available · 1 pt = ৳1</span>
                      </span>
                    </div>
                    <Toggle label="MIROON পয়েন্ট ব্যবহার করুন" checked={usePointsOn} onChange={setUsePointsOn} />
                  </div>
                  {usePointsOn && (
                    <>
                      <div className="relative h-5 w-full">
                        <div className="absolute top-2 h-1 w-full rounded-[2px] bg-[#f9d4cc]" />
                        <div className="absolute top-2 h-1 rounded-[2px] bg-[#89122e]" style={{ width: `${pct}%` }} />
                        <div
                          aria-hidden
                          className="pointer-events-none absolute top-0 size-5 rounded-full border-2 border-[#89122e] bg-white shadow-[0px_2px_4px_0px_rgba(0,0,0,0.15)]"
                          style={{ left: `calc(${pct}% - ${(pct / 100) * 20}px)` }}
                        />
                        <input
                          type="range"
                          aria-label="ব্যবহার করার পয়েন্ট"
                          min={0}
                          max={maxPoints}
                          step={10}
                          value={pointsUsed}
                          onChange={(e) => setPoints(Number(e.target.value))}
                          className="absolute inset-0 w-full cursor-pointer opacity-0"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 tracking-[-0.1px]">
                        <p className="text-sm leading-5 text-[#525866]">
                          Using <span className="font-medium text-[#750d2e]">{formatNumber(pointsUsed)}</span> points
                        </p>
                        <p className="text-xs font-medium leading-4 text-[#717784]">অর্ডারের সর্বোচ্চ ২০%</p>
                      </div>
                    </>
                  )}
                </>
              )}
              <div className={`flex flex-col gap-2 ${maxPoints > 0 ? "border-t border-[#f2f5f8] pt-2.5" : ""}`}>
                <div className="flex items-center gap-2 text-xs font-medium leading-4 tracking-[-0.1px]">
                  <Money size={14} variant="Linear" className="shrink-0 text-[#717784]" />
                  <span className="flex-1 text-[#717784]">{voucher ? `ভাউচার ${voucher.code} যোগ হয়েছে` : "ভাউচার কোড আছে?"}</span>
                  <button type="button" onClick={() => (voucher ? setVoucher(null) : setVoucherOpen((o) => !o))} className="text-[#750d2e] hover:underline">
                    {voucher ? "সরান" : "যোগ করুন"}
                  </button>
                </div>
                {voucherOpen && !voucher && (
                  <div className="flex gap-2">
                    <Input
                      size="sm"
                      value={voucherInput}
                      onChange={(e) => setVoucherInput(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && applyVoucher()}
                      placeholder="e.g. MQ500-X7K2"
                      aria-label="ভাউচার কোড"
                      containerClassName="min-w-0 flex-1"
                      className="uppercase"
                    />
                    <button type="button" onClick={applyVoucher} className="rounded-full bg-[#181b25] px-4 text-sm font-medium text-white">
                      যোগ করুন
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="h-px w-full bg-[#f2f5f8]" />
          <dl className="flex flex-col gap-3">
            <SummaryLine label="সাবটোটাল" value={formatBDT(subtotal)} />
            {savings > 0 && <SummaryLine label="আপনার সাশ্রয়" value={`−${formatBDT(savings)}`} tone="success" />}
            <div className="h-px w-full bg-[#f2f5f8]" />
            <SummaryLine label={`ডেলিভারি · ${zoneInfo.label}`} value={deliveryFee ? formatBDT(deliveryFee) : "ফ্রি"} />
            {pointsUsed > 0 && <SummaryLine label={`MIROON পয়েন্ট (${formatNumber(pointsUsed)})`} value={`−${formatBDT(pointsUsed)}`} tone="success" />}
            {voucher && <SummaryLine label={`ভাউচার · ${voucher.label}`} value={`−${formatBDT(voucherOff)}`} tone="success" />}
            <SummaryLine label={`পেমেন্ট · ${paymentLabel}`} value="ফ্রি" />
          </dl>
          <div className="h-px w-full bg-[#f2f5f8]" />
          <div className="flex items-center justify-between font-medium tracking-[-0.1px]">
            <span className="text-lg leading-7 text-[#181b25]">মোট</span>
            <span className={`text-2xl leading-8 ${PRICE}`}>{formatBDT(total)}</span>
          </div>
          <button
            type="button"
            onClick={placeOrder}
            disabled={pending || redirecting}
            className="h-14 whitespace-nowrap w-full rounded-full bg-[#89122e] px-5 text-base font-medium leading-6 text-white transition-colors hover:bg-[#750d2e] disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]"
          >
            {redirecting ? "পেমেন্ট পেজ খুলছে…" : pending ? "অর্ডার হচ্ছে…" : payment === "online" ? `অর্ডার ও পেমেন্ট করুন · ${formatBDT(total)}` : `অর্ডার কনফার্ম করুন · ${formatBDT(total)}`}
          </button>
        </SummaryShell>
      </div>
    </>
  );
}

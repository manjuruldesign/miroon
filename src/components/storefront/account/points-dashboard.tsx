"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight2, Award, BagHappy, Money, Moon, Profile2User, Star1, TickCircle, Truck } from "@/lib/iconsax";
import {
  POINTS,
  VOUCHERS,
  formatBDT,
  formatNumber,
  voucherCode,
  voucherExpiry,
  type Voucher,
} from "@/lib/storefront/account";
import { Button, Modal, useToast } from "./ui";
import { redeemVoucher, usePoints, type RedeemedVoucher } from "./points-store";

function VoucherIcon({ icon, size }: { icon: Voucher["icon"]; size: number }) {
  if (icon === "truck") return <Truck size={size} variant="Linear" />;
  if (icon === "bag") return <BagHappy size={size} variant="Linear" />;
  return <Money size={size} variant="Linear" />;
}

function Arch({ children, large }: { children: React.ReactNode; large?: boolean }) {
  return (
    <div
      className={`flex shrink-0 flex-col items-center justify-center bg-[#fdf1f4] text-[#89122e] ${
        large ? "h-20 w-16 rounded-b-[8px] rounded-t-[32px] pt-2" : "h-[50px] w-10 rounded-b-[6px] rounded-t-[20px] pt-1.5"
      }`}
    >
      {children}
    </div>
  );
}

/** Repeating eight-point-star lattice used on the membership card. */
function StarPattern() {
  return (
    <svg aria-hidden className="absolute inset-0 size-full opacity-[0.07]" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <pattern id="miroon-stars" width="44" height="44" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#fff" strokeWidth="1.2">
            <rect x="10" y="10" width="24" height="24" />
            <rect x="10" y="10" width="24" height="24" transform="rotate(45 22 22)" />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#miroon-stars)" />
    </svg>
  );
}

function MembershipCard({ name, balance }: { name: string; balance: number }) {
  return (
    <div
      className="relative h-[262px] w-full shrink-0 overflow-hidden rounded-[20px] border-[0.84px] border-[rgba(255,255,255,0.28)] shadow-[0px_26.7px_53.5px_0px_rgba(13,0,8,0.55)] md:w-[420px]"
      style={{ backgroundImage: "linear-gradient(140.24deg, #61092f 0%, #41032a 71.43%)" }}
    >
      <StarPattern />
      <div className="relative flex h-full flex-col justify-between p-[27px]">
        <div className="flex items-center justify-between">
          <div aria-label="MIROON" className="flex flex-col items-center leading-none text-white">
            <span className="text-[9px] font-semibold tracking-[0.3em]">MIROON</span>
          </div>
          <span className="rounded-full bg-[#f9d4cc] px-2.5 py-[3px] text-[10px] font-medium leading-[13px] text-[#61092f]">
            {POINTS.tier}
          </span>
        </div>
        <div className="flex flex-col gap-[3px] tracking-[-0.084px]">
          <p className="text-[11.76px] leading-[17px] text-[#f2a39e]">Points balance</p>
          <p className="flex items-baseline gap-[7px]">
            <span className="text-[50.4px] font-medium leading-[60px] text-white">{formatNumber(balance)}</span>
            <span className="text-[15px] leading-6 text-[#f2a39e]">pts</span>
          </p>
        </div>
        <div className="flex items-end justify-between font-medium tracking-[-0.084px]">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] leading-[13px] text-[#f2a39e]">Member name</span>
            <span className="text-[13.44px] leading-5 text-white">{name}</span>
          </div>
          <div className="flex flex-col items-end gap-0.5">
            <span className="text-[10px] leading-[13px] text-[#f2a39e]">Member since</span>
            <span className="text-[13.44px] leading-5 text-white">{POINTS.memberSince}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const EARN = [
  { title: "Shop", body: "1 point per ৳100", icon: BagHappy },
  { title: "Write a review", body: "+20 points per review", icon: Star1 },
  { title: "Your birthday", body: "+100 points every year", icon: Award },
  { title: "Refer a friend", body: "+200 when they order", icon: Profile2User },
];

export function PointsDashboard({ name }: { name: string }) {
  const toast = useToast();
  const { balance, history } = usePoints();
  const historyRef = useRef<HTMLElement>(null);
  const [confirming, setConfirming] = useState<Voucher | null>(null);
  const [ready, setReady] = useState<RedeemedVoucher | null>(null);
  const [copied, setCopied] = useState(false);

  const progress = Math.min(POINTS.earnedThisYear / POINTS.nextTierTarget, 1);

  function confirmRedeem() {
    if (!confirming) return;
    const redeemed: RedeemedVoucher = {
      voucherId: confirming.id,
      code: voucherCode(confirming),
      title: confirming.title,
      validTill: voucherExpiry(),
      cost: confirming.cost,
    };
    redeemVoucher(redeemed);
    setConfirming(null);
    setCopied(false);
    setReady(redeemed);
  }

  async function copyCode() {
    if (!ready) return;
    try {
      await navigator.clipboard.writeText(ready.code);
    } catch {
      /* clipboard blocked — still show the code */
    }
    setCopied(true);
    toast("Voucher code copied");
  }

  function downloadStatement() {
    const rows = [["Date", "Activity", "Points", "Balance"], ...history.map((h) => [h.date, h.label, String(h.delta), String(h.balance)])];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "miroon-points-statement.csv" });
    a.click();
    URL.revokeObjectURL(url);
  }

  const readyVoucher = ready ? VOUCHERS.find((v) => v.id === ready.voucherId) : null;

  return (
    <>
      {/* Overview */}
      <div className="flex w-full flex-col gap-6 xl:flex-row">
        <MembershipCard name={name} balance={balance} />
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
          <div className="grid grid-cols-1 gap-3 font-medium tracking-[-0.1px] sm:grid-cols-3">
            {[
              { label: "Available", value: formatNumber(balance), note: `Worth ${formatBDT(balance)}`, warn: false },
              { label: "Earned this year", value: formatNumber(POINTS.earnedThisYear), note: `Across ${POINTS.ordersThisYear} orders`, warn: false },
              { label: "Expiring soon", value: formatNumber(POINTS.expiringSoon), note: `On ${POINTS.expiresOn}`, warn: true },
            ].map((s) => (
              <div key={s.label} className="flex flex-col gap-1 rounded-2xl border border-[#e1e4ea] p-4">
                <p className="text-xs leading-4 text-[#717784]">{s.label}</p>
                <p className={`text-2xl leading-8 ${s.warn ? "text-[#663900]" : "text-[#181b25]"}`}>{s.value}</p>
                <p className="text-xs leading-4 text-[#717784]">{s.note}</p>
              </div>
            ))}
          </div>
          <div className="flex w-full flex-col gap-2.5 rounded-2xl bg-[#fdf1f4] p-4 font-medium tracking-[-0.1px]">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm leading-5 text-[#181b25]">
                {POINTS.tier} → {POINTS.nextTier}
              </p>
              <p className="text-xs leading-4 text-[#717784]">
                {formatNumber(POINTS.earnedThisYear)} / {formatNumber(POINTS.nextTierTarget)} yearly points
              </p>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-[3px] bg-[#f9d4cc]">
              <div className="h-1.5 rounded-[3px] bg-[#89122e]" style={{ width: `${progress * 100}%` }} />
            </div>
            <p className="text-xs leading-4 text-[#750d2e]">
              Silver members earn 1.5× points and get free delivery inside Dhaka.
            </p>
          </div>
        </div>
      </div>

      {/* Redeem */}
      <section className="flex w-full flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 tracking-[-0.1px]">
          <h2 className="text-xl font-medium leading-[30px] text-[#181b25]">Redeem rewards</h2>
          <p className="text-sm leading-5 text-[#717784]">Or use points directly at checkout, up to 20% of an order</p>
        </div>
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {VOUCHERS.map((v) => {
            const short = v.cost - balance;
            const locked = short > 0;
            return (
              <div
                key={v.id}
                className={`flex flex-col gap-4 rounded-[20px] border border-[#e1e4ea] p-5 ${locked ? "border-dashed opacity-60" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <Arch>
                    <VoucherIcon icon={v.icon} size={18} />
                  </Arch>
                  <span className="rounded-full bg-[#f5f7fa] px-2.5 py-1 text-xs font-medium leading-4 text-[#181b25]">
                    {formatNumber(v.cost)} pts
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-1 tracking-[-0.1px]">
                  <p className="text-xl font-medium leading-[30px] text-[#181b25]">{v.title}</p>
                  <p className="text-sm leading-5 text-[#717784]">{v.subtitle}</p>
                </div>
                {locked ? (
                  <Button disabled className="h-8 w-full px-2.5 py-2 text-xs leading-4 disabled:opacity-100">
                    {formatNumber(short)} more points needed
                  </Button>
                ) : (
                  <Button className="w-full" onClick={() => setConfirming(v)}>
                    Redeem
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Ways to earn */}
      <section className="flex w-full flex-col gap-4">
        <h2 className="text-xl font-medium leading-[30px] tracking-[-0.1px] text-[#181b25]">Ways to earn</h2>
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {EARN.map((e) => {
            const IconC = e.icon;
            return (
              <div key={e.title} className="flex items-center gap-3 rounded-2xl bg-[#f5f7fa] p-4">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[#89122e]">
                  <IconC size={18} variant="Linear" />
                </div>
                <div className="flex flex-col font-medium tracking-[-0.1px]">
                  <p className="text-sm leading-5 text-[#181b25]">{e.title}</p>
                  <p className="text-xs leading-4 text-[#717784]">{e.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* History */}
      <section ref={historyRef} id="history" className="flex w-full flex-col overflow-hidden rounded-[20px] border border-[#e1e4ea] tracking-[-0.1px]">
        <div className="flex items-center justify-between bg-[#f5f7fa] px-6 py-4 font-medium">
          <h2 className="text-lg leading-7 text-[#181b25]">Points history</h2>
          <button onClick={downloadStatement} className="text-sm leading-5 text-[#750d2e] hover:underline">
            Download statement
          </button>
        </div>
        {history.map((h, i) => (
          <div key={`${h.date}-${h.label}-${i}`} className="flex items-center gap-4 border-t border-[#f2f5f8] px-6 py-3.5 text-sm leading-5">
            <p className="w-24 shrink-0 text-[#717784] sm:w-[120px]">{h.date}</p>
            <p className="min-w-0 flex-1 font-medium text-[#181b25]">{h.label}</p>
            <p className={`w-16 shrink-0 text-right font-medium sm:w-20 ${h.delta >= 0 ? "text-[#1d4b03]" : "text-[#710610]"}`}>
              {h.delta >= 0 ? `+${formatNumber(h.delta)}` : `−${formatNumber(-h.delta)}`}
            </p>
            <p className="w-16 shrink-0 text-right text-[#525866] sm:w-20">{formatNumber(h.balance)}</p>
          </div>
        ))}
      </section>

      {/* Redeem confirm */}
      <Modal open={!!confirming} onClose={() => setConfirming(null)} labelledBy="redeem-title">
        {confirming && (
          <div className="flex flex-col items-center gap-5 p-8">
            <Arch large>
              <VoucherIcon icon={confirming.icon} size={28} />
            </Arch>
            <h2 id="redeem-title" className="text-center text-2xl font-medium leading-8 tracking-[-0.1px] text-[#181b25]">
              Redeem {confirming.amount ? `${formatBDT(confirming.amount)} off` : "free delivery"}?
            </h2>
            <p className="text-center text-base leading-6 tracking-[-0.1px] text-[#525866]">
              Use {formatNumber(confirming.cost)} points for a voucher you can apply on your next order
              {confirming.minOrder ? ` of ${formatBDT(confirming.minOrder)} or more` : ""}.
            </p>
            <div className="flex w-full flex-col gap-2.5 rounded-2xl bg-[#f5f7fa] p-5 text-sm leading-5 tracking-[-0.1px]">
              <div className="flex justify-between">
                <span className="text-[#525866]">Current balance</span>
                <span className="font-medium text-[#181b25]">{formatNumber(balance)} pts</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#525866]">Voucher cost</span>
                <span className="font-medium text-[#710610]">−{formatNumber(confirming.cost)} pts</span>
              </div>
              <div className="h-px w-full bg-[#e1e4ea]" />
              <div className="flex justify-between">
                <span className="text-[#525866]">Balance after</span>
                <span className="font-medium text-[#181b25]">{formatNumber(balance - confirming.cost)} pts</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#525866]">Valid for</span>
                <span className="font-medium text-[#181b25]">30 days · until {voucherExpiry()}</span>
              </div>
            </div>
            <div className="flex w-full gap-3">
              <Button size="md" block onClick={() => setConfirming(null)}>
                Cancel
              </Button>
              <Button size="md" variant="primary" block onClick={confirmRedeem}>
                Redeem {formatNumber(confirming.cost)} points
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Voucher ready */}
      <Modal open={!!ready} onClose={() => setReady(null)} labelledBy="ready-title" closeOffset="right-5 top-5">
        {ready && (
          <div className="flex flex-col">
            <div className="flex flex-col items-center gap-5 bg-[#fdf1f4] px-8 pb-8 pt-10">
              <span className="flex items-center gap-1.5 rounded-full border border-[#d4f29c] bg-white py-[5px] pl-2.5 pr-3 text-xs font-medium leading-4 text-[#1d4b03]">
                <TickCircle size={16} variant="Bold" color="#4c9a12" />
                Redeemed with {formatNumber(ready.cost)} points
              </span>
              <div className="relative h-[136px] w-full max-w-[384px] overflow-hidden rounded-[18px] bg-[#89122e] shadow-[0px_12px_28px_-8px_rgba(115,13,38,0.22)]">
                <div className="absolute left-0 top-0 flex flex-col gap-0.5 whitespace-nowrap pl-6 pt-[26px] font-medium">
                  <p className="text-xs leading-4 tracking-[1.44px] text-white">MIROON VOUCHER</p>
                  <p className="text-[40px] leading-[48px] tracking-[-0.1px] text-white">
                    {readyVoucher?.amount ? `${formatBDT(readyVoucher.amount)} off` : "Free delivery"}
                  </p>
                  <p className="text-xs leading-4 tracking-[-0.1px] text-[#f9d4cc]">{readyVoucher?.subtitle}</p>
                </div>
                <div aria-hidden className="absolute right-[120px] top-[18px] h-[100px] border-l-[1.2px] border-dashed border-white/80" />
                <span aria-hidden className="absolute -top-[11px] right-[109px] size-[22px] rounded-full bg-[#fdf1f4]" />
                <span aria-hidden className="absolute -bottom-[11px] right-[109px] size-[22px] rounded-full bg-[#fdf1f4]" />
                <div className="absolute right-0 top-0 flex h-full w-[120px] flex-col items-center justify-center gap-1 text-white">
                  <Moon size={24} variant="Linear" color="#f5b544" />
                  <span className="h-1.5" />
                  <p className="text-xs leading-4">Valid till</p>
                  <p className="text-sm font-medium leading-5">{ready.validTill}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-6 px-8 pb-8 pt-7">
              <div className="flex flex-col items-center gap-2 text-center tracking-[-0.1px]">
                <h2 id="ready-title" className="text-2xl font-medium leading-8 text-[#181b25]">
                  Your voucher is ready
                </h2>
                <p className="text-base leading-6 text-[#525866]">
                  It’s saved to your account and applies automatically at checkout. You can also copy the code.
                </p>
              </div>
              <div className="flex w-full items-center justify-between rounded-xl border border-dashed border-[#cacfd8] bg-[#f5f7fa] py-2 pl-5 pr-2">
                <div className="flex flex-col gap-0.5 font-medium">
                  <span className="text-xs leading-4 text-[#717784]">Voucher code</span>
                  <span className="text-base leading-6 tracking-[0.96px] text-[#181b25]">{ready.code}</span>
                </div>
                <Button onClick={copyCode}>{copied ? "Copied" : "Copy code"}</Button>
              </div>
              <div className="h-px w-full bg-[#f2f5f8]" />
              <div className="flex w-full items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
                  <Award size={20} variant="Linear" />
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 tracking-[-0.1px]">
                  <p className="text-sm font-medium leading-5 text-[#181b25]">{formatNumber(balance)} points left</p>
                  <p className="text-xs leading-4 text-[#717784]">
                    {formatNumber(balance + ready.cost)} − {formatNumber(ready.cost)} used for this voucher
                  </p>
                </div>
                <button
                  onClick={() => {
                    setReady(null);
                    setTimeout(() => historyRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
                  }}
                  className="text-sm font-medium leading-5 tracking-[-0.1px] text-[#750d2e] underline"
                >
                  View history
                </button>
              </div>
              <div className="flex w-full gap-3">
                <Button size="md" block onClick={() => setReady(null)}>
                  Back to points
                </Button>
                <Link
                  href="/"
                  className="flex flex-1 items-center justify-center gap-2 h-14 whitespace-nowrap rounded-full border border-white bg-[#89122e] px-4 text-base font-medium tracking-[-0.1px] text-white shadow-[0px_2px_6px_0px_rgba(183,183,183,0.3)] hover:bg-[#750d2e]"
                >
                  Shop now
                  <ArrowRight2 data-motion="slide" size={20} variant="Linear" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}

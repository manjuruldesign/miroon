"use client";

import Link from "next/link";
import { useState } from "react";
import { Bag } from "@/lib/iconsax";
import { ACCOUNT_ORDERS, ORDER_STATUS_LABEL, formatBDT, type AccountOrder, type OrderStatus } from "@/lib/storefront/account";
import { Button, ProductThumb, useToast } from "./ui";
import { usePlacedOrders } from "./orders-store";

type Tab = "all" | OrderStatus;
const TABS: Tab[] = ["all", "to-confirm", "packed", "on-the-way", "delivered", "returned"];

function statusPill(status: OrderStatus) {
  if (status === "delivered") return "bg-[#ebf8cc] text-[#1d4b03]";
  if (status === "returned") return "bg-[#f5f7fa] text-[#525866]";
  return "bg-[#fdf1f4] text-[#750d2e]";
}

export function OrdersList({ realOrders = [] }: { realOrders?: AccountOrder[] }) {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>("all");
  const [open, setOpen] = useState<string | null>(null);
  const placed = usePlacedOrders();
  // Database orders win; orders placed in this browser fill in until the page refreshes.
  const known = new Set(realOrders.map((o) => o.id));
  const all: AccountOrder[] = [...placed.filter((o) => !known.has(o.id)), ...realOrders, ...ACCOUNT_ORDERS];

  const count = (t: Tab) => (t === "all" ? all.length : all.filter((o) => o.status === t).length);
  const orders = tab === "all" ? all : all.filter((o) => o.status === tab);

  function secondary(o: AccountOrder) {
    if (o.secondaryAction === "Track order") toast(`#${o.id} কুরিয়ারের কাছে · ${o.detail.split(" · ")[0]}`);
    else if (o.secondaryAction === "Reorder") toast(`#${o.id}-এর ${o.itemCount}টি পণ্য কার্টে যোগ হয়েছে`);
    else toast("Thanks! Reviews open once you’re signed in");
  }

  return (
    <>
      <div role="tablist" aria-label="Order status" className="flex w-full gap-2 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const active = tab === t;
          return (
            <button
              key={t}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium leading-5 tracking-[-0.1px] transition-colors ${
                active ? "bg-[#89122e] text-white" : "border border-[#e1e4ea] text-[#181b25] hover:bg-[#f9f9fb]"
              }`}
            >
              {t === "all" ? "সব" : ORDER_STATUS_LABEL[t]}
              <span className={`text-xs leading-4 ${active ? "text-[#f2a39e]" : "text-[#717784]"}`}>{count(t)}</span>
            </button>
          );
        })}
      </div>

      <div className="flex w-full flex-col gap-4">
        {orders.length === 0 && (
          <div className="flex w-full flex-col items-center gap-3 rounded-[20px] border border-dashed border-[#e1e4ea] px-6 py-14 text-center">
            <div className="flex size-12 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
              <Bag size={22} variant="Linear" />
            </div>
            <p className="text-base font-medium text-[#181b25]">No {ORDER_STATUS_LABEL[tab as OrderStatus]?.toLowerCase()} orders</p>
            <p className="text-sm text-[#525866]">অর্ডার এগোনোর সাথে সাথে এখানে দেখা যাবে।</p>
            <Link href="/" className="mt-1 text-sm font-medium text-[#750d2e] hover:underline">
              কেনাকাটা চালিয়ে যান
            </Link>
          </div>
        )}

        {orders.map((o) => (
          <article key={o.id} className="flex w-full flex-col gap-4 rounded-[20px] border border-[#e1e4ea] p-6">
            <div className="flex w-full items-center justify-between gap-3">
              <div className="flex items-center gap-3 whitespace-nowrap tracking-[-0.1px]">
                <h2 className="text-base font-medium leading-6 text-[#181b25]">Order #{o.id}</h2>
                <span className="text-sm leading-5 text-[#717784]">· {o.placedOn}</span>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium leading-4 ${statusPill(o.status)}`}>
                {ORDER_STATUS_LABEL[o.status]}
              </span>
            </div>

            <div className="flex w-full flex-col gap-4 md:flex-row md:items-center">
              <div className="flex gap-2">
                {o.thumbs.map((t) => (
                  <ProductThumb key={t} name={t} />
                ))}
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1 tracking-[-0.1px]">
                <p className="text-base font-medium leading-6 text-[#181b25]">
                  {o.itemCount} items · <span className="text-[#d54033]">{formatBDT(o.total)}</span>
                </p>
                <p className="text-sm leading-5 text-[#525866]">{o.detail}</p>
                {o.progress !== undefined && (
                  <div
                    role="progressbar"
                    aria-label="ডেলিভারির অবস্থা"
                    aria-valuenow={Math.round(o.progress * 100)}
                    className="h-1 w-full max-w-[320px] overflow-hidden rounded-[2px] bg-[#e1e4ea]"
                  >
                    <div className="h-1 rounded-[2px] bg-[#89122e]" style={{ width: `${o.progress * 100}%` }} />
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button aria-expanded={open === o.id} onClick={() => setOpen(open === o.id ? null : o.id)}>
                  {open === o.id ? "বিস্তারিত লুকান" : "বিস্তারিত দেখুন"}
                </Button>
                {o.secondaryAction === "Track order" ? (
                  <Button variant="primary" className="h-10 py-2" onClick={() => secondary(o)}>
                    অর্ডার ট্র্যাক করুন
                  </Button>
                ) : (
                  <Button onClick={() => secondary(o)}>{o.secondaryAction}</Button>
                )}
              </div>
            </div>

            {open === o.id && (
              <div className="flex w-full flex-col gap-2 rounded-2xl bg-[#f5f7fa] p-4 text-sm leading-5">
                {o.thumbs.map((t) => (
                  <div key={t} className="flex justify-between text-[#525866]">
                    <span>{t}</span>
                  </div>
                ))}
                <div className="mt-1 flex justify-between border-t border-[#e1e4ea] pt-2 font-medium text-[#181b25]">
                  <span>মোট · ক্যাশ অন ডেলিভারি</span>
                  <span className="text-[#d54033]">{formatBDT(o.total)}</span>
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </>
  );
}

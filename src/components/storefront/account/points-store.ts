"use client";

import { useSyncExternalStore } from "react";
import { POINTS, POINTS_ENABLED, POINTS_HISTORY, type PointsHistoryRow } from "@/lib/storefront/account";

export type RedeemedVoucher = { voucherId: string; code: string; title: string; validTill: string; cost: number };

type PointsState = {
  balance: number;
  history: PointsHistoryRow[];
  vouchers: RedeemedVoucher[];
};

const KEY = "miroon.points.v1";
const DEFAULT: PointsState = POINTS_ENABLED
  ? { balance: POINTS.balance, history: POINTS_HISTORY, vouchers: [] }
  : { balance: 0, history: [], vouchers: [] };

let state: PointsState = DEFAULT;
let hydrated = false;
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw && POINTS_ENABLED) state = { ...DEFAULT, ...(JSON.parse(raw) as PointsState) };
  } catch {
    /* storage unavailable */
  }
}

function emit() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  hydrate();
  listeners.add(listener);
  // Pull in a hydrated value on first subscribe.
  queueMicrotask(listener);
  return () => listeners.delete(listener);
}

export function usePoints() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => DEFAULT
  );
}

export function redeemVoucher(v: RedeemedVoucher) {
  hydrate();
  const balance = state.balance - v.cost;
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  state = {
    balance,
    vouchers: [v, ...state.vouchers],
    history: [{ date, label: `${v.title} voucher redeemed`, delta: -v.cost, balance }, ...state.history],
  };
  emit();
}

/** Points spent at checkout; also marks a redeemed voucher as used. */
export function spendAtCheckout(points: number, orderId: string, voucherCode?: string) {
  hydrate();
  const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const balance = state.balance - points;
  state = {
    balance,
    vouchers: voucherCode ? state.vouchers.filter((v) => v.code !== voucherCode) : state.vouchers,
    history:
      points > 0 ? [{ date, label: `Used on order #${orderId}`, delta: -points, balance }, ...state.history] : state.history,
  };
  emit();
}

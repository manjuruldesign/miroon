"use client";

import { useSyncExternalStore } from "react";
import type { AccountOrder } from "@/lib/storefront/account";

/**
 * Orders placed from checkout in this browser. There's no orders write path
 * for customers yet, so they live in localStorage and show at the top of
 * My orders until the real table is wired.
 */
export type PlacedOrder = AccountOrder & {
  images: (string | null)[];
  payment: string;
  name: string;
  phone: string;
  address: string;
  eta: string;
  zone: string;
  pointsToEarn: number;
};

const KEY = "miroon.orders.v1";
let orders: PlacedOrder[] = [];
let hydrated = false;
const listeners = new Set<() => void>();
const EMPTY: PlacedOrder[] = [];

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) orders = JSON.parse(raw) as PlacedOrder[];
  } catch {
    /* storage unavailable */
  }
}

function subscribe(l: () => void) {
  hydrate();
  listeners.add(l);
  queueMicrotask(l);
  return () => listeners.delete(l);
}

export function usePlacedOrders() {
  return useSyncExternalStore(subscribe, () => orders, () => EMPTY);
}

export function addPlacedOrder(order: PlacedOrder) {
  hydrate();
  orders = [order, ...orders];
  try {
    window.localStorage.setItem(KEY, JSON.stringify(orders));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

/** MQ- + 5 digits, unique enough for a demo browser store. */
export function nextOrderId() {
  return `MQ-${String(24818 + Math.floor((Date.now() / 1000) % 70000)).slice(0, 5)}`;
}

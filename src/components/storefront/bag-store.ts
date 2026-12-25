"use client";

import { useSyncExternalStore } from "react";
import type { BagSeed, CartLine, WishItem } from "@/lib/storefront/bag";
import type { GiftLine } from "@/lib/gifts/shared";

/**
 * Client cart + wishlist kept in localStorage until checkout is wired to a
 * real orders table. Signed-in visitors start from the demo bag (the same
 * items the checkout page shows); guests start empty.
 */
type BagState = { cart: CartLine[]; wishlist: WishItem[]; seeded: boolean };

const KEY = "miroon.bag.v1";
const OWNER_KEY = "miroon.bag.owner";
const EMPTY: BagState = { cart: [], wishlist: [], seeded: false };

let state: BagState = EMPTY;
let hydrated = false;
let viewerSignedIn = false;

export const isViewerSignedIn = () => viewerSignedIn;

/** Ask the navbar to open its cart preview (after an add to cart). */
export const openCartPreview = () => window.dispatchEvent(new CustomEvent("miroon:open-cart"));
const listeners = new Set<() => void>();

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...(JSON.parse(raw) as BagState) };
  } catch {
    /* storage unavailable */
  }
}

function set(next: BagState) {
  state = next;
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
  queueMicrotask(listener);
  return () => listeners.delete(listener);
}

export function useBag() {
  return useSyncExternalStore(subscribe, () => state, () => EMPTY);
}

/** Marks the bag as ready for a signed-in shopper (starts empty — no demo items). Sign-out clears it. */
export function syncBag(signedIn: boolean, seed: BagSeed) {
  hydrate();
  viewerSignedIn = signedIn;
  let wasSignedIn = false;
  try {
    wasSignedIn = window.localStorage.getItem(OWNER_KEY) === "account";
    window.localStorage.setItem(OWNER_KEY, signedIn ? "account" : "guest");
  } catch {
    /* storage unavailable */
  }
  if (!signedIn) {
    // Guests keep a cart (guest checkout); the wishlist needs an account. Signing out empties the bag.
    if (wasSignedIn) set({ cart: [], wishlist: [], seeded: true });
    else if (!state.seeded || state.wishlist.length) set({ cart: state.cart, wishlist: [], seeded: true });
    return;
  }
  if (!state.seeded) set({ cart: seed.cart, wishlist: seed.wishlist, seeded: true });
  // Earlier builds filled new accounts with a sample bag; drop it once so real shoppers start clean.
  try {
    if (!window.localStorage.getItem("miroon.bag.demo-cleared")) {
      window.localStorage.setItem("miroon.bag.demo-cleared", "1");
      const demo = new Set(["oud-al-layl-attar-6ml", "the-seekers-journal", "medjool-dates-1kg"]);
      const demoWish = new Set(["velvet-prayer-mat-maroon", "minimalist-field-watch", "signature-gift-box"]);
      const cart = state.cart.length && state.cart.every((l) => demo.has(l.slug)) ? [] : state.cart;
      const wishlist = state.wishlist.length && state.wishlist.every((w) => demoWish.has(w.slug)) ? [] : state.wishlist;
      if (cart !== state.cart || wishlist !== state.wishlist) set({ ...state, cart, wishlist });
    }
  } catch {
    /* storage unavailable */
  }
}

export function clearCart() {
  hydrate();
  set({ ...state, cart: [] });
}

/** A cart line is one product in one option (e.g. a panjabi in size L). Gifts are matched by their own id instead. */
const same = (l: CartLine, slug: string, variant?: string) => !l.gift && l.slug === slug && (variant === undefined || l.variant === variant);

/** Stable key for a cart line. */
export const lineKey = (l: CartLine) => l.gift?.id ?? `${l.slug}|${l.variant}`;

export function setCartQty(slug: string, qty: number, variant?: string) {
  hydrate();
  if (qty < 1) return removeFromCart(slug, variant);
  set({ ...state, cart: state.cart.map((l) => (same(l, slug, variant) ? { ...l, qty: Math.min(20, qty) } : l)) });
}

/** Moves a cart line to the wishlist. */
export function saveForLater(slug: string) {
  hydrate();
  const l = state.cart.find((x) => same(x, slug));
  if (!l) return;
  const wishlist = state.wishlist.some((w) => w.slug === slug)
    ? state.wishlist
    : [{ slug, name: l.variant ? `${l.name} · ${l.variant}` : l.name, price: l.price, compareAt: l.compareAt ?? null, image: l.image }, ...state.wishlist];
  set({ ...state, cart: state.cart.filter((x) => !same(x, slug)), wishlist });
}

export function removeFromCart(slug: string, variant?: string) {
  hydrate();
  set({ ...state, cart: state.cart.filter((l) => !same(l, slug, variant)) });
}

export function addToCart(line: Omit<CartLine, "qty">, qty = 1) {
  hydrate();
  const existing = state.cart.find((l) => same(l, line.slug, line.variant));
  const cart = existing
    ? state.cart.map((l) => (same(l, line.slug, line.variant) ? { ...l, qty: Math.min(20, l.qty + qty) } : l))
    : [...state.cart, { ...line, qty }];
  set({ ...state, cart });
}

/** Removes exactly this line (two gifts can share a design but carry different words). */
export function removeLine(line: CartLine) {
  hydrate();
  const key = lineKey(line);
  set({ ...state, cart: state.cart.filter((l) => lineKey(l) !== key) });
}

/** Changes the quantity of exactly this line. */
export function setLineQty(line: CartLine, qty: number) {
  if (qty < 1) return removeLine(line);
  hydrate();
  const key = lineKey(line);
  set({ ...state, cart: state.cart.map((l) => (lineKey(l) === key ? { ...l, qty: Math.min(20, qty) } : l)) });
}

/** Adds a made-to-order gift, or replaces it when the shopper edits one already in the cart. */
export function saveGiftLine(line: CartLine & { gift: GiftLine }) {
  hydrate();
  const exists = state.cart.some((l) => l.gift?.id === line.gift.id);
  set({ ...state, cart: exists ? state.cart.map((l) => (l.gift?.id === line.gift.id ? line : l)) : [...state.cart, line] });
}

export function removeFromWishlist(slug: string) {
  hydrate();
  set({ ...state, wishlist: state.wishlist.filter((w) => w.slug !== slug) });
}

export function toggleWishlist(item: WishItem) {
  hydrate();
  const has = state.wishlist.some((w) => w.slug === item.slug);
  set({ ...state, wishlist: has ? state.wishlist.filter((w) => w.slug !== item.slug) : [item, ...state.wishlist] });
}

export function moveWishlistToCart() {
  hydrate();
  let cart = state.cart;
  for (const w of state.wishlist) {
    if (w.price === null) continue;
    const existing = cart.find((l) => l.slug === w.slug);
    cart = existing
      ? cart.map((l) => (l.slug === w.slug ? { ...l, qty: Math.min(20, l.qty + 1) } : l))
      : [...cart, { slug: w.slug, name: w.name, variant: "", price: w.price, compareAt: w.compareAt, image: w.image, qty: 1 }];
  }
  set({ ...state, cart, wishlist: state.wishlist.filter((w) => w.price === null) });
}

export const cartCount = (cart: CartLine[]) => cart.reduce((n, l) => n + l.qty, 0);
export const cartSubtotal = (cart: CartLine[]) => cart.reduce((n, l) => n + l.price * l.qty, 0);

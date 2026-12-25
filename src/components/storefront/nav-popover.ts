"use client";

import { useEffect, type RefObject } from "react";

/** Only one navbar popover (wishlist, cart, account) is open at a time. */
const EVENT = "miroon:nav-popover";

export function announceNavPopover(id: string) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));
}

/** Closes on: another popover opening, outside click, Escape. */
export function useNavPopover(id: string, open: boolean, close: () => void, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const onOther = (e: Event) => (e as CustomEvent<string>).detail !== id && close();
    window.addEventListener(EVENT, onOther);
    return () => window.removeEventListener(EVENT, onOther);
  }, [id, close]);

  useEffect(() => {
    if (open) announceNavPopover(id);
  }, [id, open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close, ref]);
}

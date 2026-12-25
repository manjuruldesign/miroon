"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { XClose } from "@/components/ui/x-close";
import Link from "next/link";

const DISMISS_KEY = "miroon_announcement_dismissed";

/*
 * Dismissal lives in sessionStorage (closed = hidden for the rest of this visit) and is
 * mirrored in module state, which survives client-side page changes. The navbar remounts on
 * every page, so reading storage in an effect made the bar flash; useSyncExternalStore gives
 * the right answer on the first client render instead.
 */
let dismissedId: string | null | undefined;
const listeners = new Set<() => void>();
function readDismissed(): string | null {
  if (dismissedId === undefined) {
    try {
      dismissedId = window.sessionStorage.getItem(DISMISS_KEY);
    } catch {
      dismissedId = null; // private browsing / storage disabled
    }
  }
  return dismissedId;
}
function dismiss(id: string) {
  dismissedId = id;
  try {
    window.sessionStorage.setItem(DISMISS_KEY, id);
  } catch {
    // ignore
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Short stable id for the current message, so a new announcement shows even if an old one was closed. */
const idOf = (text: string) => String([...text].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7));

/** Scroll positions for hiding/showing. The gap stops flicker when the bar's own height leaves the page. */
const HIDE_AFTER = 48;
const SHOW_BELOW = 4;

/**
 * Top announcement banner — shows when a visitor lands and stays until they close it;
 * once closed it stays hidden for the rest of that browser session.
 * It also slides away while the visitor scrolls down and comes back at the top of the page.
 */
export function AnnouncementBanner({ badge, text, link }: { badge: string; text: string; link: string }) {
  const id = idOf(text);
  // Server render: hidden (we can't know yet). First client render: the real answer, no flash.
  const dismissed = useSyncExternalStore(subscribe, () => readDismissed() === id, () => true);
  const [scrolledAway, setScrolledAway] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolledAway((away) => (away ? y > SHOW_BELOW : y > HIDE_AFTER));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);


  if (dismissed || !text) return null;

  function handleDismiss() {
    dismiss(id);
  }

  return (
    <div
      className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${scrolledAway ? "grid-rows-[0fr]" : "grid-rows-[1fr]"}`}
      aria-hidden={scrolledAway || undefined}
      inert={scrolledAway || undefined}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="relative flex w-full items-center justify-center gap-3 bg-[var(--color-greyscale-900,#0c0a20)] py-[10px] pl-4 pr-11 text-center sm:px-12">
          {badge && (
            <span className="rounded-full bg-gradient-to-r from-[#f9d65c] to-[#e8a93a] px-2 py-[2px] text-[10px] font-medium tracking-[-0.1px] text-[#3a2a06]">
              {badge}
            </span>
          )}
          {link ? (
            <Link href={link} className="text-xs tracking-[-0.1px] text-white underline-offset-2 hover:underline sm:text-sm">
              {text}
            </Link>
          ) : (
            <p className="text-xs tracking-[-0.1px] text-white sm:text-sm">{text}</p>
          )}
          <XClose tone="inverse" label="Dismiss announcement" onClick={handleDismiss} className="absolute right-2" />
        </div>
      </div>
    </div>
  );
}

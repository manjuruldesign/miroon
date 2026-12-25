"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { XClose } from "@/components/ui/x-close";
import { createPortal } from "react-dom";
import { StarIcon, StarRating } from "@/components/ui/star-rating";

export const bdt = (n: number) => `৳${n.toLocaleString("en-US")}`;

/** Five maroon stars (Figma star icon), with partial stars for decimals. */
export function Stars({ value, size = 14, gap = 2 }: { value: number; size?: number; gap?: number }) {
  return <StarRating value={value} size={size} gap={gap} />;
}

/** One star in the review form's rating picker. */
export function StarPath({ on, size = 32 }: { on: boolean; size?: number }) {
  return <StarIcon fill={on ? 1 : 0} size={size} emptyColor="#e1e4ea" />;
}

export function CloseButton({ onClick, className = "" }: { onClick: () => void; className?: string }) {
  return (
    <XClose onClick={onClick} className={className} />
  );
}

/** Centered dialog with the Figma overlay; Escape and backdrop close it. */
export function Dialog({
  open,
  onClose,
  label,
  className = "",
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    ref.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);
  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 md:p-4">
      <div aria-hidden onClick={onClose} className="absolute inset-0 animate-[fadeIn_150ms_ease-out] bg-[rgba(12,10,32,0.5)]" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`relative flex max-h-[calc(100dvh-24px)] w-full animate-[modalIn_180ms_ease-out] flex-col overflow-hidden rounded-3xl bg-white shadow-[0px_24px_48px_-12px_rgba(31,5,20,0.18)] outline-none ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

export const btnSecondary =
  "flex flex-1 items-center justify-center gap-2 rounded-full border border-[#e1e4ea] bg-white h-14 px-5 text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f5f7fa] disabled:opacity-40";
export const btnPrimary =
  "flex flex-1 items-center justify-center gap-2 rounded-full bg-[#89122e] h-14 px-5 text-base font-medium leading-6 tracking-[-0.1px] text-white transition-colors hover:bg-[#750d2e] disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]";

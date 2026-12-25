"use client";

import { Input, type InputProps } from "@/components/ui/input";
import { Toggle as UiToggle } from "@/components/ui/toggle";
import { XClose } from "@/components/ui/x-close";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ArrowDown2, TickCircle} from "@/lib/iconsax";

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger";
  size?: "sm" | "md";
  block?: boolean;
};

export function Button({ variant = "secondary", size = "sm", block, className = "", children, ...rest }: ButtonProps) {
  const text = size === "md" ? "text-base leading-6" : "text-sm leading-5";
  const base = `relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-full h-14 px-5 font-medium tracking-[-0.1px] whitespace-nowrap transition-[background-color,box-shadow,opacity] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-none focus-visible:shadow-[0_0_0_3px_#f9d4cc] ${text} ${block ? "w-full flex-1" : ""}`;
  const styles = {
    secondary:
      "border border-[#e1e4ea] bg-white text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] hover:bg-[#f9f9f9]",
    primary:
      "border border-white bg-[#89122e] text-white shadow-[0px_2px_6px_0px_rgba(183,183,183,0.3),inset_0px_0px_6px_2px_rgba(0,0,0,0.04)] hover:bg-[#750d2e] disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[#f9d4cc] disabled:text-white disabled:!opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]",
    danger: "bg-[#c42c15] text-white shadow-[0px_1px_2px_0px_rgba(13,13,18,0.06)] hover:bg-[#a92410]",
  }[variant];
  return (
    <button type="button" className={`${base} ${styles} ${className}`} {...rest}>
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Toggle — shared Figma toggle (components/ui/toggle)                 */
/* ------------------------------------------------------------------ */

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return <UiToggle checked={checked} onCheckedChange={onChange} aria-label={label} />;
}

/* ------------------------------------------------------------------ */
/* Form fields                                                         */
/* ------------------------------------------------------------------ */

export function FieldLabel({ children, optional }: { children: ReactNode; optional?: boolean }) {
  return (
    <span className="flex items-baseline gap-1 text-[length:var(--text-md)] leading-[var(--leading-md)] tracking-[var(--tracking-regular)]">
      <span className="font-medium text-[var(--color-neutral-900)]">{children}</span>
      {optional && <span className="text-[var(--color-neutral-500)]">(ঐচ্ছিক)</span>}
    </span>
  );
}

/** Select box styled as the Figma text input (Small) so account forms read as one system. */
const selectBox =
  "h-14 w-full rounded-[var(--radius-full)] border border-[var(--color-neutral-200)] bg-white px-4 text-[length:var(--text-md)] leading-[var(--leading-md)] tracking-[var(--tracking-regular)] text-[var(--color-neutral-900)] outline-none transition-[border-color,box-shadow] focus:border-[var(--color-brand-500)] focus:shadow-focus-brand";

/** Account form field — the shared Figma text input (Small). Labels stay in FieldLabel. */
export function TextInput(props: Omit<InputProps, "size" | "label">) {
  return <Input size="sm" {...props} />;
}

export function SelectInput({
  value,
  onChange,
  options,
  ariaLabel,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  ariaLabel: string;
}) {
  return (
    <div className="relative w-full">
      <select
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${selectBox} cursor-pointer appearance-none pr-10`}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ArrowDown2
        size={16}
        variant="Linear"
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#525866]"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Cards & headers                                                     */
/* ------------------------------------------------------------------ */

export function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="flex flex-col gap-1 tracking-[-0.1px]">
      <h1 className="text-2xl font-medium leading-8 text-[#181b25]">{title}</h1>
      <p className="text-sm leading-5 text-[#525866]">{subtitle}</p>
    </div>
  );
}

/** Product photo placeholder — no product photography is stored yet. */
export function ProductThumb({ name, size = 64, radius = 10 }: { name: string; size?: number; radius?: number }) {
  return (
    <div
      aria-label={name}
      title={name}
      className="flex shrink-0 items-center justify-center bg-[#f2f5f8] text-[#b84050]"
      style={{ width: size, height: size, borderRadius: radius, fontSize: Math.round(size * 0.32) }}
    >
      <span className="font-medium">{name.trim()[0]?.toUpperCase()}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Toast                                                               */
/* ------------------------------------------------------------------ */

const ToastContext = createContext<(message: string) => void>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((m: string) => {
    setMessage(m);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(null), 2800);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed inset-x-0 bottom-8 z-[80] flex justify-center transition-all duration-200 ${
          message ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0"
        }`}
      >
        {message && (
          <div className="flex items-center gap-2 rounded-full bg-[#181b25] py-3 pl-4 pr-5 text-sm font-medium text-white shadow-[0px_12px_32px_0px_rgba(12,10,32,0.25)]">
            <TickCircle size={18} variant="Bold" color="#a3d96b" />
            {message}
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

/* ------------------------------------------------------------------ */
/* Modal                                                               */
/* ------------------------------------------------------------------ */

export function Modal({
  open,
  onClose,
  labelledBy,
  children,
  className = "",
  closeOffset = "right-6 top-6",
}: {
  open: boolean;
  onClose: () => void;
  labelledBy: string;
  children: ReactNode;
  className?: string;
  closeOffset?: string;
}) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        aria-hidden
        onClick={onClose}
        className="absolute inset-0 animate-[fadeIn_150ms_ease-out] bg-[rgba(12,10,32,0.55)] backdrop-blur-[2px]"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`relative w-full max-w-[480px] animate-[modalIn_180ms_ease-out] overflow-hidden rounded-3xl bg-white shadow-[0px_24px_56px_0px_rgba(26,5,15,0.25)] outline-none ${className}`}
      >
        <XClose onClick={onClose} className={`absolute z-10 ${closeOffset}`} />
        {children}
      </div>
    </div>,
    document.body
  );
}

/* ------------------------------------------------------------------ */
/* localStorage-backed state                                           */
/* ------------------------------------------------------------------ */

const persistentCache = new Map<string, unknown>();
const persistentListeners = new Map<string, Set<() => void>>();

/** State mirrored to localStorage, shared by every component using the same key. */
export function usePersistentState<T>(key: string, initialValue: T) {
  // Freeze the first value so getSnapshot stays referentially stable.
  const [initial] = useState(initialValue);
  const subscribe = useCallback(
    (listener: () => void) => {
      if (!persistentCache.has(key)) {
        try {
          const raw = window.localStorage.getItem(key);
          if (raw) persistentCache.set(key, JSON.parse(raw));
        } catch {
          /* storage unavailable */
        }
        queueMicrotask(listener);
      }
      const set = persistentListeners.get(key) ?? new Set();
      set.add(listener);
      persistentListeners.set(key, set);
      return () => set.delete(listener);
    },
    [key]
  );
  const value = useSyncExternalStore(
    subscribe,
    () => (persistentCache.has(key) ? (persistentCache.get(key) as T) : initial),
    () => initial
  );
  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = persistentCache.has(key) ? (persistentCache.get(key) as T) : initial;
      const resolved = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      persistentCache.set(key, resolved);
      try {
        window.localStorage.setItem(key, JSON.stringify(resolved));
      } catch {
        /* storage unavailable */
      }
      persistentListeners.get(key)?.forEach((l) => l());
    },
    [key, initial]
  );
  return [value, update] as const;
}

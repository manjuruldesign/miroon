"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { XClose } from "@/components/ui/x-close";

const FooterContext = React.createContext<HTMLElement | null>(null);

/** True inside a RouteDrawer. */
export function useInDrawer() {
  return React.useContext(FooterContext) !== null;
}

/**
 * A form's action buttons. Inside a RouteDrawer they move to the drawer's sticky footer
 * (submit buttons need `form={formId}` since they leave the <form> element). On a normal
 * page `inline` is rendered where the component sits (defaults to `children`).
 */
export function DrawerFooter({ children, inline }: { children: React.ReactNode; inline?: React.ReactNode }) {
  const el = React.useContext(FooterContext);
  if (el) return createPortal(children, el);
  return <>{inline ?? children}</>;
}

/**
 * Side drawer for an "Add new" route (e.g. /admin/orders/new). The page renders the list behind it,
 * so the URL stays shareable: refresh or a shared link reopens the drawer over the list.
 * Close (button, Esc or backdrop) goes to `closeHref`.
 */
export function RouteDrawer({
  title,
  description,
  closeHref,
  children,
  size = "default",
}: {
  title: string;
  description?: string;
  closeHref: string;
  children: React.ReactNode;
  /** "wide" for full pages shown in a drawer (statements, charts, tables). */
  size?: "default" | "wide";
}) {
  const router = useRouter();
  const panelRef = React.useRef<HTMLDivElement>(null);
  const titleId = React.useId();
  const [footer, setFooter] = React.useState<HTMLElement | null>(null);
  const close = React.useCallback(
    () => router.push(closeHref, { scroll: false }),
    [router, closeHref],
  );

  React.useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const opener = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      // Don't close when Esc is meant for a picker/dialog opened inside the drawer.
      if (
        e.key === "Escape" &&
        !e.defaultPrevented &&
        document.querySelectorAll('[role="dialog"], [role="alertdialog"]')
          .length <= 1
      )
        close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [close]);

  return (
    <div className="fixed inset-0 z-50">
      <div
        aria-hidden
        className="absolute inset-0 animate-[fadeIn_150ms_ease-out] bg-[rgba(26,5,15,0.32)]"
        onClick={close}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`absolute inset-y-0 right-0 flex w-full ${size === "wide" ? "max-w-[1040px]" : "max-w-[720px]"} animate-[drawerIn_220ms_ease-out] flex-col bg-[var(--color-bg-primary)] shadow-[0px_24px_56px_0px_rgba(26,5,15,0.25)] outline-none sm:inset-y-[var(--spacing-md)] sm:right-[var(--spacing-md)] sm:rounded-[var(--radius-3xl)]`}
      >
        <header className="flex items-start justify-between gap-[var(--spacing-lg)] border-b border-[var(--color-border-default)] px-[var(--spacing-2xl)] py-[var(--spacing-xl)]">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="text-[length:var(--text-xl)] font-medium leading-[var(--leading-xl)] text-[var(--color-text-primary)]"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
                {description}
              </p>
            ) : null}
          </div>
          <XClose onClick={close} />
        </header>
        <div className="@container min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[var(--color-bg-secondary)] px-[var(--spacing-2xl)] py-[var(--spacing-xl)]">
          {footer ? <FooterContext.Provider value={footer}>{children}</FooterContext.Provider> : null}
        </div>
        <footer
          ref={setFooter}
          className="flex shrink-0 flex-wrap items-center justify-end gap-[var(--spacing-md)] border-t border-[var(--color-border-default)] bg-[var(--color-bg-primary)] px-[var(--spacing-2xl)] py-[var(--spacing-lg)] empty:hidden sm:rounded-b-[var(--radius-3xl)]"
        />
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { SearchNormal, Setting2, Logout, ReceiptText, I3Dcube, HambergerMenu, Notification } from "@/lib/iconsax";
import type { NotificationItem, SearchResultItem } from "@/lib/dashboard/format";

export interface AdminUser {
  email: string;
  fullName: string;
  role: string;
}

function useOutsideClick(ref: React.RefObject<HTMLElement | null>, onOutside: () => void) {
  React.useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside();
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref, onOutside]);
}

function GlobalSearch() {
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [results, setResults] = React.useState<SearchResultItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  useOutsideClick(wrapperRef, () => setOpen(false));

  const trimmedQuery = query.trim();

  React.useEffect(() => {
    if (trimmedQuery.length < 2) return;
    let cancelled = false;
    const timeout = setTimeout(() => {
      setLoading(true);
      fetch(`/admin/api/search?q=${encodeURIComponent(trimmedQuery)}`)
        .then((r) => r.json())
        .then((data) => {
          if (!cancelled) setResults(data.results ?? []);
        })
        .catch(() => {
          if (!cancelled) setResults([]);
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timeout);
    };
  }, [trimmedQuery]);

  const showResults = trimmedQuery.length >= 2;
  const visibleResults = showResults ? results : [];

  return (
    <div ref={wrapperRef} className="relative hidden w-full max-w-[349px] sm:block">
      <SearchNormal
        variant="Linear"
        size={20}
        color="currentColor"
        className="pointer-events-none absolute right-[var(--spacing-xl)] top-1/2 -translate-y-1/2 text-[var(--color-text-primary)]"
      />
      <input
        type="search"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Search orders, customers, products"
        aria-label="Search orders, customers, products"
        className="h-12 w-full rounded-[100px] border border-[#e4e3e5] bg-[var(--color-bg-primary)] pl-[var(--spacing-xl)] pr-[44px] text-[14px] font-normal text-[var(--color-text-primary)] outline-none placeholder:text-[#6d6c79] focus:border-[var(--color-brand-border)] focus:ring-2 focus:ring-[var(--color-focus-ring)] [&::-webkit-search-cancel-button]:hidden"
      />
      {open && showResults ? (
        <div className="absolute left-0 right-0 top-full z-40 mt-[var(--spacing-xs)] max-h-80 overflow-y-auto rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] p-[var(--spacing-xs)] shadow-[var(--shadow-lg)]">
          {loading ? (
            <p className="px-[var(--spacing-lg)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
              Searching…
            </p>
          ) : visibleResults.length === 0 ? (
            <p className="px-[var(--spacing-lg)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
              No matches in Products or Orders.
            </p>
          ) : (
            visibleResults.map((r) => (
              <Link
                key={`${r.kind}-${r.id}`}
                href={r.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-[var(--spacing-md)] rounded-[var(--radius-md)] px-[var(--spacing-lg)] py-[var(--spacing-md)] text-[length:var(--text-sm)] hover:bg-[var(--color-bg-secondary)]"
              >
                {r.kind === "product" ? (
                  <I3Dcube variant="Bulk" size={16} color="currentColor" className="shrink-0 text-[var(--color-icon-secondary)]" />
                ) : (
                  <ReceiptText variant="Bulk" size={16} color="currentColor" className="shrink-0 text-[var(--color-icon-secondary)]" />
                )}
                <span className="flex-1 truncate text-[var(--color-text-primary)]">{r.label}</span>
                <span className="shrink-0 truncate text-[var(--color-text-tertiary)]">{r.sublabel}</span>
              </Link>
            ))
          )}
        </div>
      ) : null}
    </div>
  );
}

function NotificationsPopover() {
  const [open, setOpen] = React.useState(false);
  const [items, setItems] = React.useState<NotificationItem[] | null>(null);
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  useOutsideClick(wrapperRef, () => setOpen(false));

  React.useEffect(() => {
    let cancelled = false;
    fetch("/admin/api/notifications")
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setItems(data.notifications ?? []);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const count = items?.length ?? 0;

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] text-[var(--color-icon-secondary)] transition-colors hover:bg-[var(--color-bg-tertiary)]"
        aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
        aria-expanded={open}
      >
        <Notification variant="Bulk" size={20} color="currentColor" />
        {count > 0 ? (
          <span aria-hidden className="absolute left-[23.71px] top-[14.28px] size-[6px] rounded-[var(--radius-full)] bg-[var(--color-error-500)]" />
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-40 mt-[var(--spacing-xs)] w-80 max-w-[90vw] overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] shadow-[var(--shadow-lg)]">
          <div className="border-b border-[var(--color-border-subtle)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">
            Notifications
          </div>
          <div className="max-h-80 overflow-y-auto">
            {items === null ? (
              <p className="px-[var(--spacing-xl)] py-[var(--spacing-2xl)] text-center text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
                Loading…
              </p>
            ) : items.length === 0 ? (
              <p className="px-[var(--spacing-xl)] py-[var(--spacing-2xl)] text-center text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">
                You&apos;re all caught up.
              </p>
            ) : (
              items.map((n) => (
                <Link
                  key={n.id}
                  href={n.href}
                  onClick={() => setOpen(false)}
                  className="block border-b border-[var(--color-border-subtle)] px-[var(--spacing-xl)] py-[var(--spacing-lg)] last:border-b-0 hover:bg-[var(--color-bg-secondary)]"
                >
                  <p className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{n.title}</p>
                  <p className="mt-0.5 text-[length:var(--text-xs)] leading-[var(--leading-xs)] text-[var(--color-text-secondary)]">
                    {n.description}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ProfileMenu({ user, onLogoutClick }: { user: AdminUser; onLogoutClick: () => void }) {
  const [open, setOpen] = React.useState(false);
  const wrapperRef = React.useRef<HTMLDivElement>(null);
  useOutsideClick(wrapperRef, () => setOpen(false));

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex shrink-0 items-center justify-center gap-[6px] rounded-[var(--radius-full)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] py-[var(--spacing-md)] pl-[10px] pr-[var(--spacing-lg)] transition-colors hover:bg-[var(--color-bg-tertiary)]"
        aria-label={`Account menu for ${user.fullName}`}
        aria-expanded={open}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/admin/avatar.svg" alt="" width={32} height={32} className="size-8 shrink-0 rounded-[var(--radius-full)]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/admin/chevrons-up-down.svg" alt="" width={20} height={20} className="size-5 shrink-0" />
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-40 mt-[var(--spacing-xs)] w-56 overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-default)] bg-[var(--color-bg-primary)] py-[var(--spacing-xs)] shadow-[var(--shadow-lg)]">
          <div className="border-b border-[var(--color-border-subtle)] px-[var(--spacing-xl)] py-[var(--spacing-lg)]">
            <p className="truncate text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{user.fullName}</p>
            <p className="truncate text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{user.email}</p>
          </div>
          <span
            className="flex cursor-not-allowed items-center gap-[var(--spacing-md)] px-[var(--spacing-xl)] py-[var(--spacing-md)] text-[length:var(--text-sm)] text-[var(--color-text-disabled)]"
            title="Coming soon"
          >
            <Setting2 variant="Bulk" size={16} color="currentColor" />
            Settings
          </span>
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              onLogoutClick();
            }}
            className="flex w-full items-center gap-[var(--spacing-md)] px-[var(--spacing-xl)] py-[var(--spacing-md)] text-left text-[length:var(--text-sm)] text-[var(--color-text-secondary)] hover:bg-[var(--color-error-50,#fef3f1)] hover:text-[var(--color-error-600)]"
          >
            <Logout variant="Bulk" size={16} color="currentColor" />
            Log out
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function TopBar({
  user,
  onLogoutClick,
  onMenuClick,
}: {
  user: AdminUser;
  onLogoutClick: () => void;
  onMenuClick: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-[var(--spacing-lg)] bg-[var(--color-bg-primary)] px-[var(--spacing-xl)] py-[var(--spacing-xl)] lg:px-[var(--spacing-3xl)]">
      <button
        type="button"
        onClick={onMenuClick}
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-border-default)] text-[var(--color-icon-secondary)] hover:bg-[var(--color-bg-tertiary)] lg:hidden"
        )}
        aria-label="Open navigation menu"
      >
        <HambergerMenu variant="Linear" size={20} color="currentColor" />
      </button>
      <GlobalSearch />
      <div className="ml-auto flex shrink-0 items-center gap-[var(--spacing-lg)]">
        <NotificationsPopover />
        <ProfileMenu user={user} onLogoutClick={onLogoutClick} />
      </div>
    </header>
  );
}

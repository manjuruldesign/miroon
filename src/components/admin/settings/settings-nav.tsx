"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { SETTINGS_NAV } from "@/components/admin/settings/settings-nav-items";


export function SettingsNav() {
  const path = usePathname();
  return (
    <nav aria-label="Settings" className="flex flex-col gap-4 rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-3 lg:sticky lg:top-24">
      {SETTINGS_NAV.map((g) => (
        <div key={g.group} className="flex flex-col gap-0.5">
          <p className="px-3 pb-1 text-[length:var(--text-xs)] font-medium uppercase tracking-wide text-[var(--color-text-tertiary)]">{g.group}</p>
          {g.items.map((it) => {
            const active = it.href === "/admin/settings" ? path === it.href : path.startsWith(it.href);
            const I = it.icon;
            return (
              <Link
                key={it.href}
                href={it.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2.5 rounded-[var(--radius-xl)] px-3 py-2 text-[length:var(--text-sm)] transition-colors",
                  active
                    ? "bg-[var(--color-brand-50)] font-medium text-[var(--color-brand-text)]"
                    : "text-[var(--color-text-primary)] hover:bg-[var(--color-bg-secondary)]"
                )}
              >
                <I size={18} color="currentColor" />
                {it.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}

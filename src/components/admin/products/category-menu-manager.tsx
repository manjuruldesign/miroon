"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDown2, ArrowUp2 } from "@/lib/iconsax";
import { Toggle } from "@/components/admin/settings/settings-form";
import { saveCategoryMenu } from "@/lib/catalog/category-menu-actions";
import { DrawerFooter, useInDrawer } from "@/components/admin/route-drawer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export interface ManagerRow {
  id: string;
  name: string;
  slug: string;
  menuLabel: string;
  showInMenu: boolean;
  showDropdown: boolean;
  liveProducts: number;
  totalProducts: number;
}

const CARD = "flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]";
const snapshot = (rows: ManagerRow[]) => JSON.stringify(rows.map((r) => [r.id, r.showInMenu, r.showDropdown, r.menuLabel.trim()]));

export function CategoryMenuManager({ initial }: { initial: ManagerRow[] }) {
  const router = useRouter();
  const [rows, setRows] = React.useState(initial);
  const [savedRows, setSavedRows] = React.useState(initial);
  const saved = snapshot(savedRows);
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [notice, setNotice] = React.useState<string | null>(null);

  const dirty = snapshot(rows) !== saved;
  const inDrawer = useInDrawer();
  const discard = () => {
    setRows(savedRows);
    setError(null);
    setFieldErrors({});
  };
  const visible = rows.filter((r) => r.showInMenu);
  const emptyShown = visible.filter((r) => r.liveProducts === 0);

  const patch = (id: string, change: Partial<ManagerRow>) => {
    setNotice(null);
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...change } : r)));
  };
  const move = (index: number, dir: -1 | 1) => {
    setNotice(null);
    setRows((rs) => {
      const next = [...rs];
      const j = index + dir;
      if (j < 0 || j >= next.length) return rs;
      [next[index], next[j]] = [next[j], next[index]];
      return next;
    });
  };
  const hideEmpty = () => setRows((rs) => rs.map((r) => (r.liveProducts === 0 ? { ...r, showInMenu: false } : r)));

  const save = () =>
    start(async () => {
      setError(null);
      setFieldErrors({});
      const res = await saveCategoryMenu(rows.map((r) => ({ id: r.id, showInMenu: r.showInMenu, showDropdown: r.showDropdown, menuLabel: r.menuLabel })));
      if (!res.success) {
        setError(res.error);
        setFieldErrors(res.fieldErrors ?? {});
        return;
      }
      setSavedRows(rows);
      setNotice("Saved. The store menu updates within a few seconds.");
      router.refresh();
    });

  return (
    <>
      {emptyShown.length > 0 && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-3xl)] border border-[var(--color-warning-200)] bg-[var(--color-warning-50)] p-[var(--spacing-lg)]">
          <p className="text-[length:var(--text-sm)] text-[var(--color-warning-800)]">
            <span className="font-medium">{emptyShown.map((r) => r.menuLabel || r.name).join(", ")}</span>{" "}
            {emptyShown.length === 1 ? "is" : "are"} in the menu with no live products — customers will land on an empty page.
          </p>
          <button type="button" onClick={hideEmpty} className="h-12 whitespace-nowrap shrink-0 rounded-full bg-white px-5 text-[length:var(--text-sm)] font-medium">
            Hide empty categories
          </button>
        </section>
      )}

      <section className={CARD}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[length:var(--text-md)] font-medium">Store menu</h2>
            <p className="mt-0.5 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
              Turned-off categories disappear from the header, mobile menu, footer and homepage tiles. Their products stay on sale and can still be found in search.
            </p>
          </div>
          <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{visible.length} of {rows.length} shown</span>
        </div>

        {visible.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] px-4 py-3" aria-label="Menu preview">
            <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Preview</span>
            {visible.map((r) => (
              <span key={r.id} className="rounded-full bg-[var(--color-bg-primary)] px-3 py-1 text-[length:var(--text-sm)]">{r.menuLabel.trim() || r.name}</span>
            ))}
          </div>
        )}
        {visible.length === 0 && (
          <p className="rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] px-4 py-3 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            Every category is off, so the store menu will be empty.
          </p>
        )}

        <ul className="flex flex-col divide-y divide-[var(--color-border-default)]">
          {rows.map((r, i) => (
            <li key={r.id} className={cn("flex flex-wrap items-center gap-[var(--spacing-md)] py-[var(--spacing-md)]", !r.showInMenu && "opacity-70")}>
              <div className="flex flex-col">
                <button type="button" aria-label={`Move ${r.name} up`} disabled={i === 0} onClick={() => move(i, -1)} className="flex size-6 items-center justify-center rounded text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-secondary)] disabled:opacity-30">
                  <ArrowUp2 size={14} color="currentColor" />
                </button>
                <button type="button" aria-label={`Move ${r.name} down`} disabled={i === rows.length - 1} onClick={() => move(i, 1)} className="flex size-6 items-center justify-center rounded text-[var(--color-text-tertiary)] hover:bg-[var(--color-bg-secondary)] disabled:opacity-30">
                  <ArrowDown2 size={14} color="currentColor" />
                </button>
              </div>

              <div className="flex min-w-[160px] flex-1 flex-col gap-0.5">
                <span className="text-[length:var(--text-sm)] font-medium">{r.name}</span>
                <span className="flex flex-wrap items-center gap-2 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                  <Link href={`/admin/products?category=${r.slug}`} className="hover:underline">
                    {r.liveProducts} live{r.totalProducts > r.liveProducts ? ` · ${r.totalProducts - r.liveProducts} draft or archived` : ""}
                  </Link>
                  {r.liveProducts === 0 && (
                    <span className="rounded-full bg-[var(--color-warning-100)] px-2 py-0.5 font-medium text-[var(--color-warning-800)]">No live products</span>
                  )}
                </span>
              </div>

              <label className="flex w-full flex-col gap-1 sm:w-[180px]">
                <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Menu label</span>
                <input
                  value={r.menuLabel}
                  placeholder={r.name}
                  maxLength={24}
                  onChange={(e) => patch(r.id, { menuLabel: e.target.value })}
                  aria-invalid={Boolean(fieldErrors[r.id])}
                  className="h-12 rounded-full border border-[var(--color-border-default)] px-5 text-[length:var(--text-sm)] outline-none focus:border-[var(--color-brand-500)]"
                />
                {fieldErrors[r.id] && <span className="text-[length:var(--text-xs)] text-[var(--color-error-500)]">{fieldErrors[r.id]}</span>}
              </label>

              <div className="flex w-[130px] items-center justify-end gap-2">
                <span className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">Dropdown</span>
                <Toggle checked={r.showDropdown} onChange={(v) => patch(r.id, { showDropdown: v })} label={`Show the ${r.name} dropdown in the store header`} />
              </div>

              <div className="flex w-[110px] items-center justify-end gap-2">
                <span className="text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{r.showInMenu ? "Shown" : "Hidden"}</span>
                <Toggle checked={r.showInMenu} onChange={(v) => patch(r.id, { showInMenu: v })} label={`Show ${r.name} in the store menu`} />
              </div>
            </li>
          ))}
        </ul>

        {error && <p role="alert" className="text-[length:var(--text-sm)] text-[var(--color-error-500)]">{error}</p>}
        {notice && !dirty && <p role="status" className="text-[length:var(--text-sm)] text-[var(--color-success-700,#1f7a4d)]">{notice}</p>}
      </section>

      {inDrawer ? (
        <DrawerFooter>
          <span className="mr-auto text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{dirty ? "You have unsaved changes" : "No changes yet"}</span>
          <Button type="button" variant="secondary" disabled={!dirty || pending} onClick={discard}>
            Discard
          </Button>
          <Button type="button" disabled={!dirty || pending} onClick={save}>
            {pending ? "Saving…" : "Save order"}
          </Button>
        </DrawerFooter>
      ) : null}

      {!inDrawer && dirty && (
        <div className="sticky bottom-4 z-20 mx-auto flex w-full max-w-[640px] items-center justify-between gap-3 rounded-full bg-[#181b25] py-2 pl-5 pr-2 text-white shadow-lg">
          <span className="text-[length:var(--text-sm)]">You have unsaved changes</span>
          <span className="flex gap-2">
            <button type="button" onClick={discard} className="h-12 whitespace-nowrap rounded-full px-5 text-[length:var(--text-sm)] font-medium hover:bg-white/10">
              Discard
            </button>
            <button type="button" disabled={pending} onClick={save} className="h-12 whitespace-nowrap rounded-full bg-white px-5 text-[length:var(--text-sm)] font-medium text-[#181b25] disabled:opacity-60">
              {pending ? "Saving…" : "Save"}
            </button>
          </span>
        </div>
      )}
    </>
  );
}

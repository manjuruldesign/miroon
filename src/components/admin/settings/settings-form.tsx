"use client";

import * as React from "react";
import { Toggle as UiToggle } from "@/components/ui/toggle";
import { useRouter } from "next/navigation";
import { Lock } from "@/lib/iconsax";
import { Button } from "@/components/ui/button";
import { saveSettings } from "@/lib/settings/actions";
import type { SettingsKey, SettingsMap } from "@/lib/settings/types";


export function CardHeading({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 className="text-[length:var(--text-md)] font-medium text-[var(--color-text-primary)]">{title}</h2>
        {hint && <p className="mt-0.5 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageTitle({ title, subtitle, action }: { title: string; subtitle: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
      <div>
        <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)] text-[var(--color-text-primary)]">{title}</h1>
        <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

/** Settings switch — the shared Figma toggle (components/ui/toggle). */
export function Toggle({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return <UiToggle checked={checked} onCheckedChange={onChange} aria-label={label} disabled={disabled} />;
}

export function ToggleRow({
  title,
  hint,
  checked,
  onChange,
  disabled,
}: {
  title: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-[var(--color-border-default)] pt-[var(--spacing-lg)] first:border-t-0 first:pt-0">
      <div>
        <p className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">{title}</p>
        {hint && <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{hint}</p>}
      </div>
      <Toggle checked={checked} onChange={onChange} label={title} disabled={disabled} />
    </div>
  );
}

/**
 * State + save flow for one settings group: dirty tracking, field errors,
 * an unsaved-changes bar, and a read-only mode for non-admin staff.
 */
export function useSettingsForm<K extends SettingsKey>(key: K, initial: SettingsMap[K]) {
  const router = useRouter();
  const [value, setValue] = React.useState(initial);
  const [saved, setSaved] = React.useState(initial);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [pending, start] = React.useTransition();
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);

  React.useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const save = () =>
    start(async () => {
      setError(null);
      setNotice(null);
      const res = await saveSettings(key, value);
      if (!res.success) {
        setError(res.error);
        setErrors(res.fieldErrors ?? {});
        return;
      }
      setErrors({});
      setSaved(value);
      setNotice("Saved. The website picks up the change within a few seconds.");
      router.refresh();
    });

  return {
    value,
    set: (patch: Partial<SettingsMap[K]>) => setValue((v) => ({ ...v, ...patch })),
    setValue,
    errors,
    error,
    notice,
    pending,
    dirty,
    save,
    discard: () => {
      setValue(saved);
      setErrors({});
      setError(null);
    },
  };
}

export function SaveButton({ form, readOnly }: { form: { dirty: boolean; pending: boolean; save: () => void }; readOnly: boolean }) {
  if (readOnly) return null;
  return (
    <Button type="button" disabled={!form.dirty || form.pending} onClick={form.save}>
      {form.pending ? "Saving…" : "Save changes"}
    </Button>
  );
}

export function FormMessages({ form, readOnly }: { form: { error: string | null; notice: string | null }; readOnly: boolean }) {
  return (
    <>
      {readOnly && (
        <p className="flex items-center gap-2 rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] px-[var(--spacing-xl)] py-3 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
          <Lock size={16} color="currentColor" /> View only — ask an admin to change these settings.
        </p>
      )}
      {form.error && (
        <p role="alert" className="rounded-[var(--radius-2xl)] border border-[var(--color-error-300)] bg-[var(--color-error-50)] px-[var(--spacing-xl)] py-3 text-[length:var(--text-sm)] text-[var(--color-error-600)]">
          {form.error}
        </p>
      )}
      {form.notice && (
        <p role="status" className="rounded-[var(--radius-2xl)] border border-[var(--color-success-300)] bg-[var(--color-success-50)] px-[var(--spacing-xl)] py-3 text-[length:var(--text-sm)] text-[var(--color-success-800)]">
          {form.notice}
        </p>
      )}
    </>
  );
}

export function UnsavedBar({ form, readOnly }: { form: { dirty: boolean; pending: boolean; save: () => void; discard: () => void }; readOnly: boolean }) {
  if (readOnly || !form.dirty) return null;
  return (
    <div className="sticky bottom-4 z-20 mx-auto flex w-full max-w-[640px] items-center justify-between gap-3 rounded-full bg-[#181b25] py-2 pl-5 pr-2 text-white shadow-lg">
      <span className="text-[length:var(--text-sm)]">You have unsaved changes</span>
      <span className="flex gap-2">
        <button type="button" onClick={form.discard} className="h-12 whitespace-nowrap rounded-full px-5 text-[length:var(--text-sm)] font-medium hover:bg-white/10">
          Discard
        </button>
        <button type="button" disabled={form.pending} onClick={form.save} className="h-12 whitespace-nowrap rounded-full bg-white px-5 text-[length:var(--text-sm)] font-medium text-[#181b25]">
          {form.pending ? "Saving…" : "Save"}
        </button>
      </span>
    </div>
  );
}

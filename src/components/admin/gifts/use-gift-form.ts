"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { GiftResult } from "@/lib/gifts/actions";

/** Shared save behaviour of the gift drawers: pending state, errors, then on to `next`. */
export function useGiftForm() {
  const router = useRouter();
  const formId = React.useId();
  const [error, setError] = React.useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
  const [pending, start] = React.useTransition();
  const run = (action: () => Promise<GiftResult>, next: (id: string) => string) => {
    setError(null);
    start(async () => {
      const r = await action();
      if (!r.success) {
        setError(r.error);
        setFieldErrors(r.fieldErrors ?? {});
        return;
      }
      router.push(next(r.id), { scroll: false });
      router.refresh();
    });
  };
  return { router, formId, error, fieldErrors, pending, run };
}

export const PANEL = "flex flex-col gap-[var(--spacing-lg)] rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-xl)]";

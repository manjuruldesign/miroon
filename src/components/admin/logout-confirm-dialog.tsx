"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Logout } from "@/lib/iconsax";

export function LogoutConfirmDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleConfirm() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login?loggedOut=1");
    router.refresh();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-neutral-950)]/40 px-[var(--spacing-xl)]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-confirm-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] p-[var(--spacing-2xl)] shadow-[var(--shadow-xl)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex size-11 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-error-100)] text-[var(--color-error-600)]">
          <Logout variant="Bold" size={20} color="currentColor" />
        </div>
        <h2
          id="logout-confirm-title"
          className="mt-[var(--spacing-xl)] text-[length:var(--text-lg)] font-medium leading-[var(--leading-lg)] text-[var(--color-text-primary)]"
        >
          Log out of MIROON admin?
        </h2>
        <p className="mt-[var(--spacing-xs)] text-[length:var(--text-sm)] leading-[var(--leading-sm)] text-[var(--color-text-secondary)]">
          You&apos;ll need to sign in again to access the dashboard.
        </p>
        <div className="mt-[var(--spacing-2xl)] flex justify-end gap-[var(--spacing-md)]">
          <Button variant="secondary" size="small" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button variant="destructive" size="small" onClick={handleConfirm} disabled={loading}>
            {loading ? "Logging out…" : "Log out"}
          </Button>
        </div>
      </div>
    </div>
  );
}

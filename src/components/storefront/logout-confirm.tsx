"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Logout } from "@/lib/iconsax";
import { createClient } from "@/lib/supabase/client";
import { Modal } from "@/components/storefront/account/ui";

/** "Log out?" confirmation used by the navbar menu and the account sidebar. */
export function LogoutConfirm({ open, onClose, redirectTo = "/" }: { open: boolean; onClose: () => void; redirectTo?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await createClient().auth.signOut();
    } catch {
      /* already signed out */
    }
    setBusy(false);
    onClose();
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} labelledBy="logout-title" className="max-w-[400px]">
      <div className="flex flex-col items-center gap-5 px-6 pb-6 pt-8 text-center sm:px-8">
        <span className="flex size-14 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
          <Logout size={26} variant="Linear" />
        </span>
        <div className="flex flex-col gap-2 tracking-[-0.1px]">
          <h2 id="logout-title" className="text-2xl font-medium leading-8 text-[#181b25]">
            MIROON থেকে লগআউট করবেন?
          </h2>
          <p className="text-base leading-6 text-[#525866]">অর্ডার আর সেভ করা তথ্য দেখতে আবার লগইন করতে হবে।</p>
        </div>
        <div className="flex w-full flex-col-reverse gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="h-14 whitespace-nowrap flex-1 rounded-full border border-[#e1e4ea] bg-white px-5 text-base font-medium text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f5f7fa] disabled:opacity-50"
          >
            লগইন থাকুন
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={busy}
            autoFocus
            className="h-14 whitespace-nowrap flex-1 rounded-full bg-[#89122e] px-5 text-base font-medium text-white transition-colors hover:bg-[#750d2e] disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]"
          >
            {busy ? "লগআউট হচ্ছে…" : "লগআউট"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

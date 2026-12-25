"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { safeNext } from "@/lib/auth/next-path";

/** Context line above login/sign-up forms: why the visitor is here, or an OAuth error. */
export function AuthNotice({ mode }: { mode: "login" | "signup" }) {
  const params = useSearchParams();
  const error = params.get("error");
  const next = safeNext(params.get("next"), "");

  if (error) {
    return (
      <p role="alert" className="w-full rounded-xl bg-[#fdecea] px-4 py-3 text-center text-sm leading-5 text-[#c0392b]">
        {error.slice(0, 160)}
      </p>
    );
  }
  if (next.startsWith("/checkout")) {
    return (
      <p className="w-full rounded-xl bg-[#fdf1f4] px-4 py-3 text-center text-sm leading-5 text-[#750d2e]">
        {mode === "signup"
          ? "অর্ডার করতে একটি ফ্রি অ্যাকাউন্ট খুলুন।"
          : "অর্ডার করতে লগইন করুন।"}
      </p>
    );
  }
  if (next.startsWith("/account")) {
    return (
      <p className="w-full rounded-xl bg-[#fdf1f4] px-4 py-3 text-center text-sm leading-5 text-[#750d2e]">
        অর্ডার আর সেভ করা তথ্য দেখতে লগইন করুন।
      </p>
    );
  }
  return null;
}

/** Link to the other auth page that keeps ?next= so the visitor still returns to checkout. */
export function SwitchAuthLink({ to, children, className }: { to: "/login" | "/signup"; children: React.ReactNode; className?: string }) {
  const params = useSearchParams();
  const next = safeNext(params.get("next"), "");
  return (
    <Link href={next ? `${to}?next=${encodeURIComponent(next)}` : to} className={className}>
      {children}
    </Link>
  );
}

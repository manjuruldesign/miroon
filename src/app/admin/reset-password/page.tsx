"use client";

import { Input } from "@/components/ui/input";
import { MiroonLogo } from "@/components/icons";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function LockIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="3.333" y="8.333" width="13.333" height="8.333" rx="1.667" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6.25 8.333V6.25a3.75 3.75 0 1 1 7.5 0v2.083" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="10" cy="12.5" r="1.25" fill="currentColor" />
    </svg>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  if (!open) {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M2.5 10s2.917-5.833 7.5-5.833S17.5 10 17.5 10s-2.917 5.833-7.5 5.833S2.5 10 2.5 10Z"
          stroke="currentColor"
          strokeWidth="1.5"
        />
        <circle cx="10" cy="10" r="2.083" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M2.5 10s2.917-5.833 7.5-5.833c1.52 0 2.85.439 3.976 1.063M17.5 10s-1.044 2.093-2.955 3.642M8.182 8.182a2.083 2.083 0 1 0 2.946 2.946"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path d="M3.333 3.333 16.667 16.667" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}


function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3e4da] px-6 py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 90% at 50% 0%, #f7e3d6 0%, #f1d6cb 45%, #e9c3c2 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 opacity-60"
        style={{
          background:
            "repeating-linear-gradient(0deg, rgba(255,255,255,0.35) 0px, rgba(255,255,255,0.35) 2px, transparent 2px, transparent 28px)",
        }}
      />
      <div className="relative z-10 flex w-full max-w-[440px] flex-col items-center gap-6 rounded-[24px] border border-[#f2f5f8] bg-white px-8 py-10 shadow-xl">
        {children}
      </div>
    </main>
  );
}

type Status = "checking" | "ready" | "no-session" | "submitting" | "done" | "error";

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = createClient();
  const [status, setStatus] = useState<Status>("checking");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Supabase's recovery link signs the browser in and fires a
    // PASSWORD_RECOVERY event once the session is established. If a
    // session already exists by the time this mounts (fast navigation),
    // that's fine too — either way we just need *a* session to call
    // updateUser() below.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || (event === "SIGNED_IN" && session)) {
        setStatus("ready");
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setStatus((s) => (s === "checking" ? "ready" : s));
      } else {
        // Give the recovery-link redirect a moment to land before giving up.
        setTimeout(() => {
          setStatus((s) => (s === "checking" ? "no-session" : s));
        }, 2000);
      }
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    setStatus("submitting");
    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setError(error.message);
      setStatus("ready");
      return;
    }

    setStatus("done");
    setTimeout(() => {
      router.replace("/admin");
      router.refresh();
    }, 1500);
  }

  if (status === "checking") {
    return (
      <Shell>
        <MiroonLogo height={40} />
        <p className="text-base leading-6 text-[#525866]">Verifying your reset link…</p>
      </Shell>
    );
  }

  if (status === "no-session") {
    return (
      <Shell>
        <MiroonLogo height={40} />
        <div className="flex w-full flex-col items-center gap-2 text-center">
          <h1 className="w-full text-[30px] font-medium leading-[38px] tracking-[-0.1px] text-[#181b25]">
            Link expired or invalid
          </h1>
          <p className="w-full text-base leading-6 text-[#525866]">
            This password reset link has expired or already been used. Request a new one from
            the sign-in page.
          </p>
        </div>
        <a
          href="/admin/login"
          className="flex h-14 whitespace-nowrap w-full items-center justify-center rounded-full bg-[#dc696e] px-5 text-center text-base font-medium text-white"
        >
          Back to sign in
        </a>
      </Shell>
    );
  }

  if (status === "done") {
    return (
      <Shell>
        <MiroonLogo height={40} />
        <div className="flex w-full flex-col items-center gap-2 text-center">
          <h1 className="w-full text-[30px] font-medium leading-[38px] tracking-[-0.1px] text-[#181b25]">
            Password updated
          </h1>
          <p className="w-full text-base leading-6 text-[#525866]">
            Taking you to the dashboard…
          </p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <form onSubmit={handleSubmit} className="contents">
        <MiroonLogo height={40} />

        <div className="flex w-full flex-col items-center gap-2 text-center">
          <h1 className="w-full text-[30px] font-medium leading-[38px] tracking-[-0.1px] text-[#181b25]">
            Set a new password
          </h1>
          <p className="w-full text-base leading-6 text-[#525866]">
            Choose a new password for your MIROON admin account.
          </p>
        </div>

        <div className="flex w-full flex-col items-start gap-4">
          <Input
            id="password"
            label="New password"
            type={showPassword ? "text" : "password"}
            placeholder="At least 8 characters"
            required
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leadingIcon={<LockIcon />}
            trailingIcon={
              <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>
                <EyeIcon open={showPassword} />
              </button>
            }
          />

          <Input
            id="confirmPassword"
            label="Confirm password"
            type={showPassword ? "text" : "password"}
            placeholder="Re-enter your password"
            required
            minLength={8}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            leadingIcon={<LockIcon />}
          />
        </div>

        {error && <p className="w-full text-sm text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={status === "submitting"}
          className="h-14 whitespace-nowrap w-full rounded-full bg-[#dc696e] px-5 text-base font-medium text-white transition-opacity disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]"
        >
          {status === "submitting" ? "Updating…" : "Update password"}
        </button>
      </form>
    </Shell>
  );
}

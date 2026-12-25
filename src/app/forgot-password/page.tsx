"use client";

import { useState } from "react";
import Link from "next/link";
import { Sms, Lock, Eye, EyeSlash, ArrowLeft, ArrowRight, TickCircle } from "@/lib/iconsax";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { CenteredAuthLayout, FeaturedIcon } from "@/components/auth/centered-auth-layout";
import { OtpInput } from "@/components/auth/otp-input";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Step = "request" | "verify" | "reset" | "success";

export default function ForgotPasswordPage() {
  const supabase = createClient();

  const [step, setStep] = useState<Step>("request");

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | undefined>();
  const [sending, setSending] = useState(false);

  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [resetting, setResetting] = useState(false);

  async function handleRequestEmail(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) {
      setEmailError("ইমেইল দিন।");
      return;
    }
    if (!EMAIL_RE.test(email.trim())) {
      setEmailError("সঠিক ইমেইল দিন।");
      return;
    }

    setEmailError(undefined);
    setSending(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false },
    });
    setSending(false);

    if (error) {
      setEmailError("এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।");
      return;
    }

    setStep("verify");
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (otp.length < 5) return;

    setVerifying(true);
    setOtpError(false);
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: otp,
      type: "email",
    });
    setVerifying(false);

    if (error) {
      setOtpError(true);
      return;
    }

    setStep("reset");
  }

  async function handleResend() {
    setResending(true);
    await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false } });
    setResending(false);
  }

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      setPasswordError("পাসওয়ার্ড অন্তত ৮ অক্ষরের হতে হবে।");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("পাসওয়ার্ড মেলেনি। আবার চেষ্টা করুন।");
      return;
    }

    setPasswordError(undefined);
    setResetting(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setResetting(false);

    if (error) {
      setPasswordError(error.message);
      return;
    }

    setStep("success");
  }

  if (step === "verify") {
    return (
      <CenteredAuthLayout>
        <FeaturedIcon>
          <Sms variant="Bold" size={28} color="var(--color-brand-500, #89122e)" />
        </FeaturedIcon>

        <div className="flex w-full flex-col items-center gap-2 text-center tracking-[var(--tracking-regular)]">
          <h1 className="w-full text-[length:var(--text-display-sm)] leading-[var(--leading-display-sm)] font-medium text-[#0c0a20]">
            ইমেইল যাচাই করুন
          </h1>
          <p className="w-full text-[length:var(--text-md)] leading-[var(--leading-md)] text-[#6d6c79]">
            {email}-এ ৫ সংখ্যার একটি কোড পাঠিয়েছি। চালিয়ে যেতে নিচে কোডটি দিন।
          </p>
        </div>

        <form onSubmit={handleVerify} className="flex w-full flex-col items-center gap-6">
          <OtpInput
            value={otp}
            onChange={(v) => {
              setOtp(v);
              if (otpError) setOtpError(false);
            }}
            error={otpError}
            disabled={verifying}
          />
          {otpError && (
            <p className="w-full text-center text-[length:var(--text-sm,14px)] text-[var(--color-error-500)]">
              কোডটি সঠিক নয়। দেখে আবার চেষ্টা করুন।
            </p>
          )}

          <div className="flex w-full flex-col items-center gap-6">
            <button
              type="submit"
              disabled={verifying || otp.length < 5}
              className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--color-brand-500,#89122e)] px-5 py-4 text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]"
            >
              {verifying ? "যাচাই হচ্ছে…" : "কোড যাচাই করুন"}
            </button>
            <button
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium text-[#181b25] disabled:opacity-60"
            >
              {resending ? "পাঠানো হচ্ছে…" : "আবার কোড পাঠান"}
            </button>
          </div>
        </form>
      </CenteredAuthLayout>
    );
  }

  if (step === "reset") {
    return (
      <CenteredAuthLayout>
        <FeaturedIcon>
          <Lock variant="Bold" size={28} color="var(--color-brand-500, #89122e)" />
        </FeaturedIcon>

        <div className="flex w-full flex-col items-center gap-2 text-center tracking-[var(--tracking-regular)]">
          <h1 className="w-full text-[length:var(--text-display-sm)] leading-[var(--leading-display-sm)] font-medium text-[#0c0a20]">
            নতুন পাসওয়ার্ড দিন
          </h1>
          <p className="w-full text-[length:var(--text-md)] leading-[var(--leading-md)] text-[#6d6c79]">
            নতুন পাসওয়ার্ড আগের পাসওয়ার্ডগুলো থেকে আলাদা হতে হবে।
          </p>
        </div>

        <form onSubmit={handleReset} className="flex w-full flex-col items-center gap-6">
          <div className="flex w-full flex-col items-start gap-3">
            <Input
              label="নতুন পাসওয়ার্ড"
              id="newPassword"
              type={showNewPassword ? "text" : "password"}
              placeholder="নতুন পাসওয়ার্ড দিন"
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (passwordError) setPasswordError(undefined);
              }}
              leadingIcon={<Lock variant="Bulk" size={20} color="currentColor" />}
              trailingIcon={
                <button
                  type="button"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"}
                  className="flex"
                >
                  {showNewPassword ? (
                    <Eye variant="Bulk" size={20} color="currentColor" />
                  ) : (
                    <EyeSlash variant="Bulk" size={20} color="currentColor" />
                  )}
                </button>
              }
              error={passwordError && newPassword !== confirmPassword ? passwordError : undefined}
            />
            <Input
              label="নতুন পাসওয়ার্ড আবার দিন"
              id="confirmPassword"
              type={showConfirmPassword ? "text" : "password"}
              placeholder="নতুন পাসওয়ার্ড আবার দিন"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (passwordError) setPasswordError(undefined);
              }}
              leadingIcon={<Lock variant="Bulk" size={20} color="currentColor" />}
              trailingIcon={
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((v) => !v)}
                  aria-label={showConfirmPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"}
                  className="flex"
                >
                  {showConfirmPassword ? (
                    <Eye variant="Bulk" size={20} color="currentColor" />
                  ) : (
                    <EyeSlash variant="Bulk" size={20} color="currentColor" />
                  )}
                </button>
              }
              error={passwordError}
            />
          </div>

          <button
            type="submit"
            disabled={resetting || !newPassword || !confirmPassword}
            className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--color-brand-500,#89122e)] hover:bg-[#750d2e] px-5 py-4 text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]"
          >
            {resetting ? "রিসেট হচ্ছে…" : "পাসওয়ার্ড রিসেট করুন"}
          </button>
        </form>
      </CenteredAuthLayout>
    );
  }

  if (step === "success") {
    return (
      <CenteredAuthLayout maxWidthClassName="max-w-[420px]">
        <FeaturedIcon tone="success">
          <TickCircle variant="Bold" size={28} color="#5a7d12" />
        </FeaturedIcon>

        <div className="flex w-full flex-col items-center gap-2 text-center tracking-[var(--tracking-regular)]">
          <h1 className="w-full text-[length:var(--text-display-sm)] leading-[var(--leading-display-sm)] font-medium whitespace-nowrap text-[#0c0a20]">
            পাসওয়ার্ড রিসেট হয়েছে
          </h1>
          <p className="w-full text-[length:var(--text-md)] leading-[var(--leading-md)] text-[#6d6c79]">
            পাসওয়ার্ড বদলানো হয়েছে। এখন নতুন পাসওয়ার্ড দিয়ে লগইন করতে পারবেন।
          </p>
        </div>

        <Link
          href="/login"
          className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--color-brand-500,#89122e)] px-5 py-4 text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium text-white transition-opacity hover:opacity-90"
        >
          লগইনে যান
          <ArrowRight variant="Linear" size={20} color="currentColor" />
        </Link>
      </CenteredAuthLayout>
    );
  }

  return (
    <CenteredAuthLayout>
      <FeaturedIcon>
        <Lock variant="Bold" size={28} color="var(--color-brand-500, #89122e)" />
      </FeaturedIcon>

      <div className="flex w-full flex-col items-center gap-2 text-center tracking-[var(--tracking-regular)]">
        <h1 className="w-full text-[length:var(--text-display-sm)] leading-[var(--leading-display-sm)] font-medium text-[#0c0a20]">
          পাসওয়ার্ড ভুলে গেছেন?
        </h1>
        <p className="w-full text-[length:var(--text-md)] leading-[var(--leading-md)] text-[#6d6c79]">
          চিন্তা নেই, অ্যাকাউন্টের ইমেইল দিন, রিসেট কোড পাঠিয়ে দেব।
        </p>
      </div>

      <form
        onSubmit={handleRequestEmail}
        noValidate
        className="flex w-full flex-col items-center gap-6"
      >
        <Input
          label="ইমেইল"
          id="email"
          type="email"
          placeholder="name@example.com"
          autoComplete="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (emailError) setEmailError(undefined);
          }}
          leadingIcon={<Sms variant="Bulk" size={20} color="currentColor" />}
          error={emailError}
        />

        <div className="flex w-full flex-col items-center gap-6">
          <button
            type="submit"
            disabled={sending || !email.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--color-brand-500,#89122e)] px-5 py-4 text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]"
          >
            {sending ? "পাঠানো হচ্ছে…" : "রিসেট কোড পাঠান"}
          </button>
          <Link
            href="/login"
            className="flex items-center justify-center gap-2 text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium text-[#181b25]"
          >
            <ArrowLeft variant="Linear" size={20} color="currentColor" />
            লগইনে ফিরে যান
          </Link>
        </div>
      </form>
    </CenteredAuthLayout>
  );
}

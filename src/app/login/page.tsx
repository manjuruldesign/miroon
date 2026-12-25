"use client";

import { MiroonLogo } from "@/components/icons";
import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sms, Lock, Eye, EyeSlash } from "@/lib/iconsax";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { SplitAuthLayout } from "@/components/auth/split-auth-layout";
import { GoogleGlyph } from "@/components/auth/google-glyph";
import { AuthNotice, SwitchAuthLink } from "@/components/auth/auth-notice";
import { nextFromLocation } from "@/lib/auth/next-path";
import { startGoogleSignIn } from "@/lib/auth/google";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const INCORRECT_CREDENTIALS_MESSAGE = "ইমেইল বা পাসওয়ার্ড ভুল। আবার চেষ্টা করুন।";

interface FieldErrors {
  email?: string;
  password?: string;
}

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!email.trim()) errors.email = "Email address is required.";
    else if (!EMAIL_RE.test(email.trim())) errors.email = "Please enter a valid email address.";
    if (!password) errors.password = "Password is required.";
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validate();
    if (Object.keys(errors).length) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    const supabase = createClient({ persistSession: rememberMe });
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);

    if (error) {
      setFieldErrors({ password: INCORRECT_CREDENTIALS_MESSAGE });
      return;
    }

    router.replace(nextFromLocation());
    router.refresh();
  }

  async function handleGoogle() {
    setGoogleError(null);
    setGoogleLoading(true);
    const err = await startGoogleSignIn(nextFromLocation());
    if (err) {
      setGoogleError(err);
      setGoogleLoading(false);
    }
  }

  return (
    <SplitAuthLayout>
      <MiroonLogo height={40} />

      <div className="flex w-full flex-col items-center gap-2 text-center tracking-[var(--tracking-regular)]">
        <h1 className="w-full text-[length:var(--text-display-sm)] leading-[var(--leading-display-sm)] font-medium text-[#0c0a20]">
          আবার স্বাগতম
        </h1>
        <p className="w-full text-[length:var(--text-md)] leading-[var(--leading-md)] text-[#6d6c79]">
          চালিয়ে যেতে লগইন করুন।
        </p>
      </div>

      <Suspense fallback={null}>
        <AuthNotice mode="login" />
      </Suspense>

      <form onSubmit={handleSubmit} noValidate className="flex w-full flex-col items-center gap-6">
        <div className="flex w-full flex-col items-start gap-3">
          <Input
            label="ইমেইল"
            id="email"
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((f) => ({ ...f, email: undefined }));
            }}
            leadingIcon={<Sms variant="Bulk" size={20} color="currentColor" />}
            error={fieldErrors.email}
          />
          <Input
            label="পাসওয়ার্ড"
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="পাসওয়ার্ড দিন"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((f) => ({ ...f, password: undefined }));
            }}
            leadingIcon={<Lock variant="Bulk" size={20} color="currentColor" />}
            trailingIcon={
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখান"}
                className="flex"
              >
                {showPassword ? (
                  <Eye variant="Bulk" size={20} color="currentColor" />
                ) : (
                  <EyeSlash variant="Bulk" size={20} color="currentColor" />
                )}
              </button>
            }
            error={fieldErrors.password}
          />
        </div>

        <div className="flex w-full items-center justify-between">
          <Checkbox
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            label="মনে রাখুন"
          />
          <Link href="/forgot-password" className="shrink-0 whitespace-nowrap text-[16px] font-medium text-black">
            পাসওয়ার্ড ভুলে গেছেন?
          </Link>
        </div>

        <button
          type="submit"
          disabled={loading || !email.trim() || !password}
          className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--color-brand-500,#89122e)] hover:bg-[#750d2e] px-5 py-4 text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]"
        >
          {loading ? "লগইন হচ্ছে…" : "লগইন"}
        </button>

        <p className="flex items-center justify-center gap-3 text-[16px]">
          <span className="text-[#6d6c79]">অ্যাকাউন্ট নেই?</span>
          <Suspense fallback={<span className="font-medium text-[#0c0a20]">অ্যাকাউন্ট খুলুন</span>}>
            <SwitchAuthLink to="/signup" className="font-medium text-[#0c0a20]">
              অ্যাকাউন্ট খুলুন
            </SwitchAuthLink>
          </Suspense>
        </p>

        <div className="flex w-full items-center justify-center gap-3">
          <div className="h-0 w-full border-t border-[var(--color-border-default)]" />
          <p className="shrink-0 text-[14px] text-[#85848f]">অথবা</p>
          <div className="h-0 w-full border-t border-[var(--color-border-default)]" />
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] border border-[var(--color-border-default)] bg-white px-5 py-4 text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-opacity hover:opacity-90"
        >
          <GoogleGlyph />
          {googleLoading ? "Google খুলছে…" : "Google দিয়ে চালিয়ে যান"}
        </button>
        {googleError && (
          <p role="alert" className="-mt-3 w-full text-center text-sm text-[#c0392b]">
            {googleError}
          </p>
        )}
      </form>
    </SplitAuthLayout>
  );
}

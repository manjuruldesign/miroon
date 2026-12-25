"use client";

import { MiroonLogo } from "@/components/icons";
import { Suspense, useState } from "react";
import { useRouter } from "next/navigation";
import { User, Sms, Lock, Eye, EyeSlash, SmsTracking, Edit2 } from "@/lib/iconsax";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { SplitAuthLayout } from "@/components/auth/split-auth-layout";
import { CenteredAuthLayout, FeaturedIcon } from "@/components/auth/centered-auth-layout";
import { OtpInput } from "@/components/auth/otp-input";
import { GoogleGlyph } from "@/components/auth/google-glyph";
import { AuthNotice, SwitchAuthLink } from "@/components/auth/auth-notice";
import { nextFromLocation } from "@/lib/auth/next-path";
import { startGoogleSignIn } from "@/lib/auth/google";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
}

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();

  const [step, setStep] = useState<"form" | "verify">("form");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!fullName.trim()) errors.fullName = "Please enter your full name.";
    if (!email.trim()) errors.email = "Email address is required.";
    else if (!EMAIL_RE.test(email.trim())) errors.email = "Please enter a valid email address.";
    if (!password) errors.password = "Password is required.";
    else if (password.length < 8) errors.password = "Password must be at least 8 characters.";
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
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { full_name: fullName.trim() } },
    });
    setLoading(false);

    if (error) {
      if (/registered|exists/i.test(error.message)) {
        setFieldErrors({ email: "এই ইমেইলে আগেই একটি অ্যাকাউন্ট আছে।" });
      } else {
        setFieldErrors({ email: error.message });
      }
      return;
    }

    // Supabase returns a user with an empty identities array when the
    // email is already registered and confirmed (it doesn't error in that
    // case, to avoid leaking which emails exist) — treat that the same way.
    if (data.user && data.user.identities && data.user.identities.length === 0) {
      setFieldErrors({ email: "এই ইমেইলে আগেই একটি অ্যাকাউন্ট আছে।" });
      return;
    }

    setStep("verify");
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    if (otp.length < 5) return;

    setVerifying(true);
    setOtpError(false);
    const { data, error } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: otp,
      type: "signup",
    });
    setVerifying(false);

    if (error || !data.user) {
      setOtpError(true);
      return;
    }

    // Create the customer record now that we have a confirmed session.
    await supabase.from("customers").upsert({
      id: data.user.id,
      full_name: fullName.trim(),
      email: email.trim(),
    });

    router.replace(nextFromLocation());
    router.refresh();
  }

  async function handleResend() {
    setResending(true);
    await supabase.auth.resend({ type: "signup", email: email.trim() });
    setResending(false);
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

  if (step === "verify") {
    return (
      <CenteredAuthLayout>
        <FeaturedIcon>
          <SmsTracking variant="Bold" size={28} color="var(--color-brand-500, #89122e)" />
        </FeaturedIcon>

        <div className="flex w-full flex-col items-center gap-2 text-center tracking-[var(--tracking-regular)]">
          <h1 className="w-full text-[length:var(--text-display-sm)] leading-[var(--leading-display-sm)] font-medium text-[#0c0a20]">
            ইমেইল যাচাই করুন
          </h1>
          <p className="w-full text-[length:var(--text-md)] leading-[var(--leading-md)] text-[#6d6c79]">
            আপনার ইমেইলে ৫ সংখ্যার একটি কোড পাঠিয়েছি। অ্যাকাউন্ট যাচাই করতে নিচে কোডটি দিন।
          </p>
        </div>

        <div className="flex items-center justify-center gap-2">
          <Sms variant="Bulk" size={20} color="currentColor" />
          <p className="text-[length:var(--text-md)] leading-[var(--leading-md)] text-[#0c0a20]">
            {email}
          </p>
          <button
            type="button"
            onClick={() => setStep("form")}
            aria-label="ইমেইল বদলান"
            className="flex"
          >
            <Edit2 variant="Bulk" size={20} color="currentColor" />
          </button>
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
              {verifying ? "যাচাই হচ্ছে…" : "ইমেইল যাচাই করুন"}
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

  return (
    <SplitAuthLayout>
      <MiroonLogo height={40} />

      <div className="flex w-full flex-col items-center gap-2 text-center tracking-[var(--tracking-regular)]">
        <h1 className="w-full text-[length:var(--text-display-sm)] leading-[var(--leading-display-sm)] font-medium text-[#0c0a20]">
          MIROON-এ অ্যাকাউন্ট খুলুন
        </h1>
        <p className="w-full text-[length:var(--text-md)] leading-[var(--leading-md)] text-[#6d6c79]">
          অর্ডার করতে, ডেলিভারি ট্র্যাক করতে আর পছন্দের পণ্য সেভ রাখতে অ্যাকাউন্ট খুলুন।
        </p>
      </div>

      <Suspense fallback={null}>
        <AuthNotice mode="signup" />
      </Suspense>

      <form onSubmit={handleSubmit} noValidate className="flex w-full flex-col items-center gap-6">
        <div className="flex w-full flex-col items-start gap-3">
          <Input
            label="পুরো নাম"
            id="fullName"
            type="text"
            placeholder="আপনার পুরো নাম"
            autoComplete="name"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (fieldErrors.fullName) setFieldErrors((f) => ({ ...f, fullName: undefined }));
            }}
            leadingIcon={<User variant="Bulk" size={20} color="currentColor" />}
            error={fieldErrors.fullName}
          />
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
            placeholder="একটি পাসওয়ার্ড দিন"
            autoComplete="new-password"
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

        <button
          type="submit"
          disabled={loading || !fullName.trim() || !email.trim() || !password}
          className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--color-brand-500,#89122e)] hover:bg-[#750d2e] px-5 py-4 text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:bg-[#f9d4cc] disabled:text-white disabled:opacity-100 disabled:shadow-none disabled:hover:bg-[#f9d4cc]"
        >
          {loading ? "অ্যাকাউন্ট খোলা হচ্ছে…" : "অ্যাকাউন্ট খুলুন"}
        </button>

        <p className="flex items-center justify-center gap-3 text-[16px]">
          <span className="text-[#6d6c79]">আগেই অ্যাকাউন্ট আছে?</span>
          <Suspense fallback={<span className="font-medium text-[#0c0a20]">Log in</span>}>
            <SwitchAuthLink to="/login" className="font-medium text-[#0c0a20]">
              লগইন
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

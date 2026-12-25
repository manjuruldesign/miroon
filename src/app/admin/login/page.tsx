"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert } from "@/components/ui/alert";
import { MiroonLogo } from "@/components/icons";
import { Sms, Lock, Eye, EyeSlash } from "@/lib/iconsax";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Generic copy for Supabase's "Invalid login credentials" (and similarly
 * opaque auth) errors — matches the Figma "Incorrect credentials" state
 * exactly rather than surfacing Supabase's raw error string.
 */
const INCORRECT_CREDENTIALS_MESSAGE = "Incorrect email or password. Please try again.";

interface FieldErrors {
  email?: string;
  password?: string;
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={null}>
      <AdminLoginForm />
    </Suspense>
  );
}

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [loading, setLoading] = useState(false);
  // "Signed out" toast — shown once after `/admin/login?loggedOut=1` (the
  // redirect a future sign-out action lands on). Read lazily from the URL
  // on first render rather than in an effect, since this is deriving
  // initial state, not reacting to an external change.
  const [showSignedOutToast, setShowSignedOutToast] = useState(
    () => searchParams.get("loggedOut") === "1"
  );

  // Drop the query param from the URL once shown, so a refresh doesn't
  // re-trigger it. This is a genuine side effect (not state derivation),
  // so it stays in an effect.
  useEffect(() => {
    if (searchParams.get("loggedOut") === "1") {
      router.replace("/admin/login");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function validate(): FieldErrors {
    const errors: FieldErrors = {};
    if (!email.trim()) {
      errors.email = "Email address is required.";
    } else if (!EMAIL_RE.test(email.trim())) {
      errors.email = "Please enter a valid email address.";
    }
    if (!password) {
      errors.password = "Password is required.";
    }
    return errors;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const errors = validate();
    if (errors.email || errors.password) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setLoading(true);
    const supabase = createClient({ persistSession: keepSignedIn });
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);

    if (error) {
      setFieldErrors({ password: INCORRECT_CREDENTIALS_MESSAGE });
      return;
    }

    router.replace("/admin");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3e4da] px-4 py-10 sm:px-6 sm:py-16">
      {/* Backdrop: warm sky, soft clouds, and a mosque silhouette — an
          original illustration standing in for the Figma background photo
          (figma.com raster asset downloads are blocked in this sandbox, so
          the real asset can't be fetched; this hand-drawn SVG approximates
          its composition: warm peach→rose sky, layered cloud bands, dome +
          minaret silhouette lower-right). */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
        viewBox="0 0 1024 724"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0.3" y2="1">
            <stop offset="0%" stopColor="#f8e6da" />
            <stop offset="45%" stopColor="#f2d8cd" />
            <stop offset="100%" stopColor="#ecc3c2" />
          </linearGradient>
          <linearGradient id="mosque-fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d9a9a6" />
            <stop offset="100%" stopColor="#c98f8c" />
          </linearGradient>
          <filter id="soft" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
        </defs>

        <rect width="1024" height="724" fill="url(#sky)" />

        {/* distant cloud bands */}
        <g filter="url(#soft)" opacity="0.55">
          <ellipse cx="120" cy="560" rx="260" ry="46" fill="#ffffff" />
          <ellipse cx="520" cy="610" rx="320" ry="52" fill="#ffffff" />
          <ellipse cx="880" cy="570" rx="240" ry="44" fill="#ffffff" />
          <ellipse cx="300" cy="660" rx="300" ry="50" fill="#ffffff" />
          <ellipse cx="760" cy="670" rx="280" ry="48" fill="#ffffff" />
        </g>
        <g filter="url(#soft)" opacity="0.4">
          <ellipse cx="60" cy="420" rx="180" ry="34" fill="#ffffff" />
          <ellipse cx="960" cy="400" rx="200" ry="36" fill="#ffffff" />
        </g>

        {/* mosque silhouette, lower-right */}
        <g fill="url(#mosque-fade)" opacity="0.85">
          <rect x="860" y="470" width="18" height="180" rx="3" />
          <path d="M 869 420 a 14 14 0 0 1 14 14 v 36 h -28 v -36 a 14 14 0 0 1 14 -14 Z" />
          <path d="M 862 410 l 7 -16 l 7 16 z" />
          <rect x="760" y="560" width="150" height="90" rx="4" />
          <path d="M 760 560 q 75 -70 150 0 z" />
          <rect x="820" y="520" width="12" height="46" rx="4" />
          <circle cx="826" cy="514" r="7" />
          <rect x="700" y="610" width="60" height="40" />
          <rect x="910" y="610" width="55" height="40" />
        </g>

        {/* soft foreground cloud layer, covers the mosque's base */}
        <g filter="url(#soft)" opacity="0.7">
          <ellipse cx="200" cy="700" rx="320" ry="40" fill="#fdf2ea" />
          <ellipse cx="620" cy="712" rx="360" ry="44" fill="#fdf2ea" />
          <ellipse cx="980" cy="698" rx="260" ry="40" fill="#fdf2ea" />
        </g>
      </svg>

      {showSignedOutToast && (
        <div className="absolute top-6 right-4 z-20 sm:top-10 sm:right-10">
          <Alert
            status="success"
            size="large"
            title="You've logged out"
            description="See you soon. Sign in again whenever you're ready."
            onDismiss={() => setShowSignedOutToast(false)}
          />
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative z-10 flex w-full flex-col items-center gap-5 rounded-[var(--radius-4xl)] border border-[var(--color-border-subtle)] bg-white p-6 shadow-xl sm:max-w-[440px] sm:gap-6 sm:px-8 sm:py-10"
      >
        <MiroonLogo height={40} />

        <div className="flex w-full flex-col items-center gap-2 text-center">
          <h1 className="w-full text-[length:var(--text-display-sm)] leading-[var(--leading-display-sm)] font-medium tracking-[var(--tracking-regular)] text-[var(--color-text-primary)]">
            Admin sign in
          </h1>
          <p className="w-full text-[length:var(--text-md)] leading-[var(--leading-md)] text-[var(--color-text-secondary)]">
            Sign in to manage MIROON&apos;s catalog, orders, and content.
            {process.env.NEXT_PUBLIC_DEMO_MODE === "1" || !process.env.NEXT_PUBLIC_SUPABASE_URL ? " Demo: any email and password works." : null}
          </p>
        </div>

        <div className="flex w-full flex-col items-start gap-4">
          <Input
            label="Email address"
            id="email"
            type="email"
            placeholder="admin@miroon.example.com"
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
            label="Password"
            id="password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter your password"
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
                aria-label={showPassword ? "Hide password" : "Show password"}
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

          <Checkbox
            checked={keepSignedIn}
            onChange={(e) => setKeepSignedIn(e.target.checked)}
            label="Keep me signed in"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-[var(--radius-full)] bg-[var(--color-brand-bg-subtle)] px-5 py-4 text-[length:var(--text-md)] leading-[var(--leading-md)] font-medium tracking-[var(--tracking-regular)] text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}

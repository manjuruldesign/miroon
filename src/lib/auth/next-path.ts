/** Only allow same-site relative paths as a post-login destination. */
export function safeNext(raw: string | null | undefined, fallback = "/"): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  return raw;
}

/** Reads ?next= from the current URL (client only). */
export function nextFromLocation(fallback = "/"): string {
  if (typeof window === "undefined") return fallback;
  return safeNext(new URLSearchParams(window.location.search).get("next"), fallback);
}

/** Starts Google sign-in; Supabase sends the user back through /auth/callback. */
export function googleRedirectUrl(next: string) {
  return `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
}

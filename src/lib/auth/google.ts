import { createClient } from "@/lib/supabase/client";
import { googleRedirectUrl } from "./next-path";

/**
 * Starts "Continue with Google". Returns an error message when it can't start,
 * e.g. while the Google provider is still switched off in Supabase.
 */
export async function startGoogleSignIn(next: string): Promise<string | null> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
    });
    const settings = (await res.json()) as { external?: { google?: boolean } };
    if (!settings.external?.google) {
      return "Google sign-in isn’t available yet. Please use your email for now.";
    }
  } catch {
    /* fall through and let Supabase decide */
  }
  const { error } = await createClient().auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: googleRedirectUrl(next), queryParams: { prompt: "select_account" } },
  });
  return error ? "We couldn’t start Google sign-in. Please try again." : null;
}

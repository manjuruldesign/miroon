/**
 * Demo mode: the app runs on built-in sample data instead of a Supabase project.
 * On when NEXT_PUBLIC_DEMO_MODE is "1", or when no Supabase URL is configured.
 */
export function isDemoMode(): boolean {
  return process.env.NEXT_PUBLIC_DEMO_MODE === "1" || !process.env.NEXT_PUBLIC_SUPABASE_URL;
}

/** Cookie that marks a signed-in demo visitor (any email and password works). */
export const DEMO_COOKIE = "miroon_demo_session";

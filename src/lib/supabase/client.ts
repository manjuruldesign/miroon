import { createBrowserClient } from "@supabase/ssr";
import { isDemoMode } from "@/lib/demo/mode";
import { browserDemoClient } from "@/lib/demo/client";
import type { Database } from "./database.types";

// One year, for a "Keep me signed in" session.
const PERSISTENT_SESSION_MAX_AGE = 60 * 60 * 24 * 365;

export interface CreateClientOptions {
  /**
   * Controls how long the auth cookie lives.
   * - true (default): a long-lived cookie — session survives closing the browser.
   * - false: omits maxAge, so the cookie becomes a session cookie that's
   *   cleared once the browser closes ("Keep me signed in" left unchecked).
   */
  persistSession?: boolean;
}

export function createClient(options?: CreateClientOptions) {
  if (isDemoMode()) return browserDemoClient() as unknown as ReturnType<typeof createBrowserClient<Database>>;
  const persistSession = options?.persistSession ?? true;

  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookieOptions: persistSession ? { maxAge: PERSISTENT_SESSION_MAX_AGE } : {},
    }
  );
}

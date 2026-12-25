import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { isDemoMode } from "@/lib/demo/mode";
import { createDemoClient } from "@/lib/demo/client";

let client: SupabaseClient | null = null;

/**
 * Cookie-free, anonymous client for public catalog reads. Safe to use inside
 * cached functions because it never depends on who is visiting.
 */
export function createPublicClient(): SupabaseClient {
  if (isDemoMode()) return createDemoClient(() => undefined) as unknown as SupabaseClient;
  if (!client) {
    client = createSupabaseClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

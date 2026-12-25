import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isDemoMode, DEMO_COOKIE } from "@/lib/demo/mode";
import { createDemoClient } from "@/lib/demo/client";
import type { Database } from "./database.types";

export async function createClient() {
  const cookieStore = await cookies();
  if (isDemoMode()) {
    return createDemoClient(() => cookieStore.get(DEMO_COOKIE)?.value, (on) => {
      try {
        if (on) cookieStore.set(DEMO_COOKIE, "1", { path: "/", maxAge: 86400, sameSite: "lax" });
        else cookieStore.delete(DEMO_COOKIE);
      } catch {
        // Server Components can't set cookies; the browser client does it.
      }
    }) as unknown as ReturnType<typeof createServerClient<Database>>;
  }

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component; middleware handles refresh instead.
          }
        },
      },
    }
  );
}

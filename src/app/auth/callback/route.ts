import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth/next-path";

/** OAuth (Google) return URL: exchanges the code for a session, then continues to ?next=. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const next = safeNext(url.searchParams.get("next"));
  const origin = url.origin;

  if (!code) {
    const err = url.searchParams.get("error_description") ?? "Sign-in was cancelled.";
    return NextResponse.redirect(`${origin}/login?next=${encodeURIComponent(next)}&error=${encodeURIComponent(err)}`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    return NextResponse.redirect(
      `${origin}/login?next=${encodeURIComponent(next)}&error=${encodeURIComponent("We couldn’t finish signing you in. Please try again.")}`
    );
  }

  // Make sure a customer record exists for first-time Google users.
  const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    (typeof meta.full_name === "string" && meta.full_name) || (typeof meta.name === "string" && meta.name) || data.user.email?.split("@")[0] || "MIROON member";
  await supabase
    .from("customers")
    .upsert({ id: data.user.id, full_name: fullName, email: data.user.email }, { onConflict: "id", ignoreDuplicates: true });

  return NextResponse.redirect(`${origin}${next}`);
}

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isDemoMode, DEMO_COOKIE } from "@/lib/demo/mode";
import { createDemoClient } from "@/lib/demo/client";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = isDemoMode()
    ? (createDemoClient(() => request.cookies.get(DEMO_COOKIE)?.value) as unknown as ReturnType<typeof createServerClient>)
    : createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh the session if expired - required for Server Components.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Gate everything under /admin behind a logged-in session, except the
  // login page (would otherwise redirect to itself in a loop) and the
  // reset-password page: a recovery-link visitor lands there with no
  // session cookie yet — the client JS still has to read the token out
  // of the URL and establish one — so redirecting it to /login first
  // would strand the user before that can happen.
  const { pathname } = request.nextUrl;
  const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/reset-password"];
  if (!user && pathname.startsWith("/admin") && !PUBLIC_ADMIN_PATHS.includes(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    return NextResponse.redirect(url);
  }

  // Guests can check out (cash on delivery). Account pages and online-payment
  // pages still need a login; visitors come back here afterwards via ?next=.
  if (!user && (pathname.startsWith("/checkout/") || pathname === "/account" || pathname.startsWith("/account/"))) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = `?next=${encodeURIComponent(pathname + request.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }

  // Signed-in shoppers don't need the login/sign-up pages.
  if (user && (pathname === "/login" || pathname === "/signup")) {
    const raw = request.nextUrl.searchParams.get("next");
    const url = request.nextUrl.clone();
    url.pathname = raw && raw.startsWith("/") && !raw.startsWith("//") ? raw.split("?")[0] : "/";
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Already signed in and hitting the login page: send straight to the dashboard.
  if (user && pathname === "/admin/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

import { NextResponse } from "next/server";
import { settleFromGateway } from "@/lib/payments/process";

export const dynamic = "force-dynamic";

/** SSLCommerz Instant Payment Notification: server-to-server, arrives before the customer is back on the site. */
export async function POST(req: Request) {
  let post: Record<string, string> = {};
  try {
    const form = await req.formData();
    post = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
  } catch {
    return NextResponse.json({ ok: false, error: "Bad request" }, { status: 400 });
  }
  const r = await settleFromGateway(post.tran_id ?? "", "ipn", post);
  // 200 either way once we've read it; SSLCommerz retries on non-200, and a re-check from the admin can fix anything missed.
  return NextResponse.json({ ok: r.ok, status: r.status ?? null }, { status: r.ok || r.error !== "Online payment isn't set up." ? 200 : 503 });
}

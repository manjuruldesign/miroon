import { NextResponse } from "next/server";
import { settleFromGateway } from "@/lib/payments/process";

export const dynamic = "force-dynamic";

/**
 * Where SSLCommerz sends the customer's browser back (a cross-site form POST, so no login cookie
 * arrives here). We settle from SSLCommerz's own APIs, then redirect to a normal page.
 */
async function handle(req: Request) {
  const url = new URL(req.url);
  const result = url.searchParams.get("result") ?? "";
  let post: Record<string, string> = {};
  if (req.method === "POST") {
    try {
      const form = await req.formData();
      post = Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)]));
    } catch {
      post = {};
    }
  }
  const tranId = post.tran_id ?? url.searchParams.get("tran_id") ?? "";
  if (tranId) await settleFromGateway(tranId, "return", Object.keys(post).length ? post : undefined);
  const to = new URL("/checkout/payment", url.origin);
  if (tranId) to.searchParams.set("ref", tranId);
  if (result) to.searchParams.set("result", result);
  return NextResponse.redirect(to, 303);
}

export const POST = handle;
export const GET = handle;

import { NextResponse } from "next/server";
import { searchDashboard } from "@/lib/dashboard/queries";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? "";
  const results = await searchDashboard(q);
  return NextResponse.json({ results });
}

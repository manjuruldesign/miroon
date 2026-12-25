import { NextResponse } from "next/server";
import {
  getKpis,
  getOrderOverview,
  getRecentOrders,
  getSalesTrend,
  type DateRangeKey,
} from "@/lib/dashboard/queries";

const VALID_RANGES: DateRangeKey[] = ["today", "7d", "30d"];

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rangeParam = searchParams.get("range") ?? "7d";
  const range: DateRangeKey = VALID_RANGES.includes(rangeParam as DateRangeKey)
    ? (rangeParam as DateRangeKey)
    : "7d";
  const page = Math.max(0, Number(searchParams.get("page") ?? "0") || 0);

  const [kpis, salesTrend, orderOverview, recentOrders] = await Promise.all([
    getKpis(range),
    getSalesTrend(range),
    getOrderOverview(range),
    getRecentOrders(page, range),
  ]);

  return NextResponse.json({ kpis, salesTrend, orderOverview, recentOrders });
}

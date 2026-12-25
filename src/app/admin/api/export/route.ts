import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getDateRange, type DateRangeKey } from "@/lib/dashboard/queries";

const VALID_RANGES: DateRangeKey[] = ["today", "7d", "30d"];

function csvEscape(value: string | number) {
  const str = String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rangeParam = searchParams.get("range") ?? "7d";
  const range: DateRangeKey = VALID_RANGES.includes(rangeParam as DateRangeKey)
    ? (rangeParam as DateRangeKey)
    : "7d";

  const supabase = await createClient();
  const { from, to } = getDateRange(range);

  const { data, error } = await supabase
    .from("orders")
    .select("id, status, payment_status, total, placed_at, customers(full_name)")
    .gte("placed_at", from)
    .lte("placed_at", to)
    .order("placed_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const header = ["Order ID", "Customer", "Status", "Payment status", "Total (BDT)", "Placed at"];
  const rows = (data ?? []).map((o) => {
    const customer = o.customers as unknown as { full_name: string } | null;
    return [o.id, customer?.full_name ?? "Guest", o.status, o.payment_status, o.total, o.placed_at];
  });

  const csv = [header, ...rows].map((r) => r.map(csvEscape).join(",")).join("\n");

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="miroon-orders-${range}.csv"`,
    },
  });
}

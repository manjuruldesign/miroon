import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { loadCustomerBook } from "@/lib/customers/queries";
import { SEGMENT_LABEL, SOURCE_LABEL, phoneKey } from "@/lib/customers/types";

const csvCell = (v: string | number | null | undefined) => {
  const s = v === null || v === undefined ? "" : String(v);
  // Neutralise spreadsheet formulas and quote everything.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** CSV of active customers (respects the list's q / segment / source filters). Staff only. */
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/admin/login", req.url));

  const { rows, error } = await loadCustomerBook();
  if (error) return new NextResponse(`Couldn't export: ${error}`, { status: 500 });

  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase();
  const segment = req.nextUrl.searchParams.get("segment") ?? "all";
  const source = req.nextUrl.searchParams.get("source") ?? "all";
  const key = phoneKey(q);

  const list = rows.filter(
    (r) =>
      r.status === "active" &&
      (segment === "all" || r.segment === segment) &&
      (source === "all" || r.source === source) &&
      (!q || r.name.toLowerCase().includes(q) || (r.email ?? "").toLowerCase().includes(q) || (key && phoneKey(r.phone) === key))
  );

  const header = ["Customer ID", "Name", "Phone", "Email", "District", "Channel", "Segment", "Orders", "Completed orders", "Net spent (BDT)", "Last order", "Customer since"];
  const lines = list.map((r) =>
    [
      r.code,
      r.name,
      r.phone,
      r.email,
      r.district,
      SOURCE_LABEL[r.source],
      SEGMENT_LABEL[r.segment],
      r.orderCount,
      r.completedOrders,
      Math.round(r.netSpent),
      r.lastOrderAt?.slice(0, 10),
      r.createdAt.slice(0, 10),
    ]
      .map(csvCell)
      .join(",")
  );
  const body = "﻿" + [header.map(csvCell).join(","), ...lines].join("\r\n");
  const date = new Date().toISOString().slice(0, 10);
  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="miroon-customers-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

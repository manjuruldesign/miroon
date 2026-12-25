import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listOrders } from "@/lib/orders/queries";
import { CHANNEL_LABEL, FULFILLMENT_STATUS, ORDER_STATUS, PAYMENT_METHOD_LABEL, PAYMENT_STATUS, SHIPMENT_STATUS, orderNumber, type OrderChannel, type OrderStatus, type PaymentStatus } from "@/lib/orders/types";

const cell = (v: string | number | null | undefined) => {
  const s = v === null || v === undefined ? "" : String(v);
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

/** CSV of orders (current filters, or ?ids= for a selection). Staff only. */
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/admin/login", req.url));

  const p = req.nextUrl.searchParams;
  const date = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : "");
  const { rows, error } = await listOrders({
    tab: (p.get("tab") as OrderStatus) ?? "all",
    payment: (p.get("payment") as PaymentStatus) ?? "all",
    channel: (p.get("channel") as OrderChannel) ?? "all",
    search: p.get("q") ?? undefined,
    from: date(p.get("from")) ? `${date(p.get("from"))}T00:00:00+06:00` : undefined,
    to: date(p.get("to")) ? `${date(p.get("to"))}T23:59:59+06:00` : undefined,
  });
  if (error) return new NextResponse(`Couldn't export: ${error}`, { status: 500 });
  const ids = p.get("ids")?.split(",").filter(Boolean);
  const list = ids?.length ? rows.filter((r) => ids.includes(r.id)) : rows;

  const header = ["Order", "Placed", "Channel", "Customer", "Phone", "Area", "Items", "Total (BDT)", "Payment method", "Payment", "Order status", "Fulfilment", "Shipment"];
  const lines = list.map((r) =>
    [
      orderNumber(r.orderNo, r.id),
      new Date(r.placedAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }),
      CHANNEL_LABEL[r.channel],
      r.customerName,
      r.customerPhone,
      r.place,
      r.itemCount,
      Math.round(r.total),
      PAYMENT_METHOD_LABEL[r.paymentMethod ?? ""] ?? r.paymentMethod,
      PAYMENT_STATUS[r.paymentStatus].label,
      ORDER_STATUS[r.status].label,
      FULFILLMENT_STATUS[r.fulfillmentStatus].label,
      SHIPMENT_STATUS[r.shipmentStatus].label,
    ]
      .map(cell)
      .join(",")
  );
  return new NextResponse("﻿" + [header.map(cell).join(","), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="miroon-orders-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

import { NextResponse } from "next/server";
import { getNotifications } from "@/lib/dashboard/queries";

export async function GET() {
  const result = await getNotifications();
  if (result.status === "success") {
    return NextResponse.json({ notifications: result.data });
  }
  return NextResponse.json({ notifications: [] });
}

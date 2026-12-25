import { createClient } from "@/lib/supabase/server";
import { getKpis, getOrderOverview, getRecentOrders, getSalesTrend } from "@/lib/dashboard/queries";
import { OverviewContent } from "@/components/admin/dashboard/overview-content";

export default async function AdminOverviewPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let firstName = "there";
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();
    firstName = (profile?.full_name || user.email?.split("@")[0] || "there").split(" ")[0];
  }

  const range = "7d" as const;
  const [kpis, salesTrend, orderOverview, recentOrders] = await Promise.all([
    getKpis(range),
    getSalesTrend(range),
    getOrderOverview(range),
    getRecentOrders(0, range),
  ]);

  return (
    <OverviewContent
      firstName={firstName}
      initial={{ kpis, salesTrend, orderOverview, recentOrders }}
    />
  );
}

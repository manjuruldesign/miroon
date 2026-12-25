import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/admin-shell";
import { getNavBadgeCounts } from "@/lib/dashboard/queries";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // /admin/login renders its own chrome; everything else needs a session.
  if (!user) {
    redirect("/admin/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  const adminUser = {
    email: user.email ?? "",
    fullName: profile?.full_name || user.email?.split("@")[0] || "Admin",
    role: profile?.role ?? "staff",
  };

  const navBadges = await getNavBadgeCounts();

  return (
    <AdminShell user={adminUser} navBadges={navBadges}>
      {children}
    </AdminShell>
  );
}

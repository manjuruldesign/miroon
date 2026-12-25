import { redirect } from "next/navigation";
import { getAccountViewer } from "@/lib/storefront/account-viewer";
import { PageHeader } from "@/components/storefront/account/ui";
import { PointsDashboard } from "@/components/storefront/account/points-dashboard";
import { POINTS_ENABLED } from "@/lib/storefront/account";

export default async function PointsPage() {
  if (!POINTS_ENABLED) redirect("/account");
  const viewer = await getAccountViewer();
  return (
    <>
      <PageHeader title="MIROON points" subtitle="1 point for every ৳100 you spend. 1 point = ৳1 off your next order." />
      <PointsDashboard name={viewer.fullName} />
    </>
  );
}

import { getAdminMe } from "@/lib/settings/admin";
import { PageTitle } from "@/components/admin/settings/settings-form";
import { SecurityPanel } from "@/components/admin/settings/team-security";

export default async function SecurityPage() {
  const me = await getAdminMe();
  return (
    <>
      <PageTitle title="Security" subtitle="Your password and signed-in devices." />
      <SecurityPanel email={me?.email ?? ""} />
    </>
  );
}

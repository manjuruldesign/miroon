import { getAdminMe } from "@/lib/settings/admin";
import { PageTitle } from "@/components/admin/settings/settings-form";
import { PreferencesPanel } from "@/components/admin/settings/team-security";

export default async function PreferencesPage() {
  const me = await getAdminMe();
  return (
    <>
      <PageTitle title="Your preferences" subtitle="Settings that only affect you." />
      <PreferencesPanel name={me?.name ?? ""} email={me?.email ?? ""} role={me?.role ?? "staff"} />
    </>
  );
}

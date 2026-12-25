import { getAdminMe, listStaff } from "@/lib/settings/admin";
import { PageTitle } from "@/components/admin/settings/settings-form";
import { StaffManager } from "@/components/admin/settings/team-security";

export default async function StaffPage() {
  const [{ staff, error }, me] = await Promise.all([listStaff(), getAdminMe()]);
  return (
    <>
      <PageTitle title="Staff" subtitle="People who can open the MIROON admin, and their role." />
      {error ? (
        <p className="rounded-[var(--radius-2xl)] bg-[var(--color-error-50)] px-4 py-3 text-[length:var(--text-sm)] text-[var(--color-error-600)]">Couldn&apos;t load staff: {error}</p>
      ) : (
        <StaffManager staff={staff} meId={me?.id ?? ""} isAdmin={me?.role === "admin"} />
      )}
    </>
  );
}

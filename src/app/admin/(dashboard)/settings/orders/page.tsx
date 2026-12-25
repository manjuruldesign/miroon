import { getAdminMe, getAllSettings } from "@/lib/settings/admin";
import { LoyaltyForm } from "@/components/admin/settings/settings-forms";

export default async function Page() {
  const [{ settings }, me] = await Promise.all([getAllSettings(), getAdminMe()]);
  return <LoyaltyForm initial={settings.loyalty} readOnly={me?.role !== "admin"} />;
}

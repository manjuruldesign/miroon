import { getAdminMe, getAllSettings } from "@/lib/settings/admin";
import { BusinessForm } from "@/components/admin/settings/settings-forms";

export default async function Page() {
  const [{ settings }, me] = await Promise.all([getAllSettings(), getAdminMe()]);
  return <BusinessForm initial={settings.business} readOnly={me?.role !== "admin"} />;
}

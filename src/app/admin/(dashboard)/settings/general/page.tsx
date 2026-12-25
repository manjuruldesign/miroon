import { getAdminMe, getAllSettings } from "@/lib/settings/admin";
import { GeneralForm } from "@/components/admin/settings/settings-forms";

export default async function Page() {
  const [{ settings }, me] = await Promise.all([getAllSettings(), getAdminMe()]);
  return <GeneralForm initial={settings.general} readOnly={me?.role !== "admin"} />;
}

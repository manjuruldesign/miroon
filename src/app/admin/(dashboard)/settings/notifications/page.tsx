import { getAdminMe, getAllSettings } from "@/lib/settings/admin";
import { NotificationsForm } from "@/components/admin/settings/settings-forms";

export default async function Page() {
  const [{ settings }, me] = await Promise.all([getAllSettings(), getAdminMe()]);
  return <NotificationsForm initial={settings.notifications} readOnly={me?.role !== "admin"} />;
}

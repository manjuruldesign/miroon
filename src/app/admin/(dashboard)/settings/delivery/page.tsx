import { getAdminMe, getAllSettings } from "@/lib/settings/admin";
import { DeliveryForm } from "@/components/admin/settings/settings-forms";

export default async function Page() {
  const [{ settings }, me] = await Promise.all([getAllSettings(), getAdminMe()]);
  return <DeliveryForm initial={settings.delivery} readOnly={me?.role !== "admin"} />;
}

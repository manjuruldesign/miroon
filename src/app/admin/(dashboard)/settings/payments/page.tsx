import { getAdminMe, getAllSettings } from "@/lib/settings/admin";
import { PaymentsForm } from "@/components/admin/settings/settings-forms";
import { SslcommerzPanel, type GatewayStatus } from "@/components/admin/settings/sslcommerz-panel";
import { callbackUrls, gatewaySecret, secretHash, sslConfig } from "@/lib/payments/sslcommerz";
import { createClient } from "@/lib/supabase/server";

export default async function Page() {
  const [{ settings }, me, supabase] = await Promise.all([getAllSettings(), getAdminMe(), createClient()]);
  const c = sslConfig();
  const { data: link } = await supabase.from("payment_gateway_link").select("secret_hash, mode, linked_at").maybeSingle();
  const secret = gatewaySecret();
  const status: GatewayStatus = {
    configured: c.configured,
    mode: c.mode,
    storeId: c.storeId,
    linked: !!link,
    linkedMode: link?.mode ?? null,
    linkedAt: link?.linked_at ?? null,
    current: !!link && !!secret && link.secret_hash === secretHash(secret),
    urls: callbackUrls(c.siteUrl),
  };
  const readOnly = me?.role !== "admin";
  return (
    <>
      <PaymentsForm initial={settings.payments} readOnly={readOnly} onlineReady={status.configured && status.linked && status.current} />
      <SslcommerzPanel status={status} readOnly={readOnly} />
    </>
  );
}

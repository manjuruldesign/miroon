import { getAccountViewer } from "@/lib/storefront/account-viewer";
import { PageHeader } from "@/components/storefront/account/ui";
import { SettingsPanel } from "@/components/storefront/account/settings-panel";

export default async function SettingsPage() {
  const viewer = await getAccountViewer();
  return (
    <>
      <PageHeader title="সেটিংস" subtitle="MIROON কীভাবে যোগাযোগ করবে বেছে নিন, অ্যাকাউন্ট নিরাপদ রাখুন।" />
      <SettingsPanel
        signedIn={viewer.signedIn}
        phone={viewer.phone}
        serverPrefs={viewer.prefs}
        passwordChangedAt={viewer.passwordChangedAt}
      />
    </>
  );
}

import { PageHeader } from "@/components/storefront/account/ui";
import { AddressesPanel } from "@/components/storefront/account/addresses-panel";

export default function AddressesPage() {
  return (
    <>
      <PageHeader title="ঠিকানা" subtitle="ঠিকানা সেভ রাখুন, চেকআউট হবে কয়েক সেকেন্ডে।" />
      <AddressesPanel />
    </>
  );
}

import { getAccountViewer } from "@/lib/storefront/account-viewer";
import { PageHeader } from "@/components/storefront/account/ui";
import { ProfileForm } from "@/components/storefront/account/profile-form";

export default async function MyAccountPage() {
  const viewer = await getAccountViewer();
  return (
    <>
      <PageHeader title="আমার অ্যাকাউন্ট" subtitle="তথ্য হালনাগাদ রাখুন, যাতে ডেলিভারি ঝামেলা ছাড়াই পৌঁছায়।" />
      <ProfileForm
        signedIn={viewer.signedIn}
        name={viewer.fullName}
        email={viewer.email}
        phone={viewer.phone}
        details={viewer.details}
      />
    </>
  );
}

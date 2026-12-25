import { getCategoriesCached } from "@/lib/storefront/cached";
import type { Metadata } from "next";
import { Navbar } from "@/components/storefront/navbar";
import { Footer } from "@/components/storefront/footer";
import { ToastProvider } from "@/components/storefront/account/ui";
import { CheckoutView } from "@/components/storefront/checkout/checkout-view";
import { getAccountViewer } from "@/lib/storefront/account-viewer";
import { getSavedDelivery } from "@/lib/storefront/saved-address";
import { sslConfig } from "@/lib/payments/sslcommerz";

export const metadata: Metadata = { title: "চেকআউট | MIROON" };

/** Items come from the shopper's bag (navbar cart); the order is priced again on the server. */
export default async function CheckoutPage() {
  const [categories, viewer, saved] = await Promise.all([getCategoriesCached(), getAccountViewer(), getSavedDelivery()]);
  const first = viewer.signedIn ? viewer.fullName.trim().split(/\s+/)[0] : "";
  // Fall back to the account's own name, email and phone for a first order.
  const prefill = saved ?? (viewer.signedIn ? { name: viewer.fullName, phone: viewer.phone ?? "", email: viewer.email, line: "", area: "", district: "", postcode: "" } : null);

  return (
    <ToastProvider>
      <Navbar categories={categories} />
      <main className="flex w-full flex-col gap-6 px-4 pb-24 pt-6 sm:px-5 md:gap-9 md:px-10 md:pt-8 lg:px-20">
        <CheckoutView firstName={first} saved={prefill} onlineReady={viewer.signedIn && sslConfig().configured} />
      </main>
      <Footer />
    </ToastProvider>
  );
}

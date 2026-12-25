import { seoFor } from "@/lib/content/store";
import { getCategoriesCached } from "@/lib/storefront/cached";
import type { Metadata } from "next";
import { Navbar } from "@/components/storefront/navbar";
import { Footer } from "@/components/storefront/footer";
import { FaqView } from "@/components/storefront/about/faq-view";

export async function generateMetadata(): Promise<Metadata> {
  const base = {
  title: "সাধারণ জিজ্ঞাসা | MIROON",
  description: "অর্ডার, ডেলিভারি, পেমেন্ট আর রিটার্ন নিয়ে দ্রুত উত্তর।",
};
  return { ...base, ...(await seoFor("/faqs", { title: base.title, description: base.description })) };
}

export default async function Page() {
  const categories = await getCategoriesCached();
  return (
    <>
      <Navbar categories={categories} />
      <main className="flex w-full flex-col">
        <FaqView />
      </main>
      <Footer />
    </>
  );
}

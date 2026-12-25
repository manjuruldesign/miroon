import { seoFor } from "@/lib/content/store";
import { getCategoriesCached } from "@/lib/storefront/cached";
import type { Metadata } from "next";
import { isContactTopic } from "@/lib/storefront/contact";
import { Navbar } from "@/components/storefront/navbar";
import { Footer } from "@/components/storefront/footer";
import { ContactView } from "@/components/storefront/about/contact-view";

export async function generateMetadata(): Promise<Metadata> {
  const base = {
  title: "যোগাযোগ | MIROON",
  description:
    "অর্ডার, পণ্য বা উপহার নিয়ে প্রশ্ন? কল, হোয়াটসঅ্যাপ, ইমেইল বা মেসেজ করুন, সাধারণত কয়েক ঘণ্টার মধ্যে উত্তর পাবেন।",
};
  return { ...base, ...(await seoFor("/contact", { title: base.title, description: base.description })) };
}

type Props = { searchParams: Promise<{ topic?: string }> };

export default async function Page({ searchParams }: Props) {
  const { topic } = await searchParams;
  const categories = await getCategoriesCached();
  return (
    <>
      <Navbar categories={categories} />
      <main className="flex w-full flex-col">
        <ContactView topic={isContactTopic(topic) ? topic : "order"} />
      </main>
      <Footer />
    </>
  );
}

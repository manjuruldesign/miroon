import { seoFor } from "@/lib/content/store";
import { getCategoriesCached } from "@/lib/storefront/cached";
import type { Metadata } from "next";
import { Navbar } from "@/components/storefront/navbar";
import { Footer } from "@/components/storefront/footer";
import { OurStory } from "@/components/storefront/about/our-story";

export async function generateMetadata(): Promise<Metadata> {
  const base = {
  title: "আমাদের গল্প | MIROON",
  description: "MIROON যত্ন করে বাছাই করা পাঞ্জাবি, ঘড়ি, আতর আর গিফট বক্স পৌঁছে দেয় সারা বাংলাদেশে।",
};
  return { ...base, ...(await seoFor("/our-story", { title: base.title, description: base.description })) };
}

export default async function Page() {
  const categories = await getCategoriesCached();
  return (
    <>
      <Navbar categories={categories} />
      <main className="flex w-full flex-col">
        <OurStory />
      </main>
      <Footer />
    </>
  );
}

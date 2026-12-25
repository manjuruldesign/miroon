import type { Metadata } from "next";
import { getCategoriesCached } from "@/lib/storefront/cached";
import { sharingImageFor, sharingMeta } from "@/lib/content/store";
import { getGiftItems } from "@/lib/gifts/store";
import { GIFT_BUILDER_PATH } from "@/lib/gifts/shared";
import { Navbar } from "@/components/storefront/navbar";
import { Footer } from "@/components/storefront/footer";
import { StorePhone } from "@/components/storefront/store-config";
import { GiftBuilder } from "@/components/storefront/gifts/gift-builder";
import { Gift } from "@/lib/iconsax";

const TITLE = "নিজের মতো ইসলামিক গিফট | MIROON";
const DESCRIPTION = "গিফট আর ডিজাইন বেছে নিন, নাম বা মনের কথা লিখুন। আমরা যত্নে বানিয়ে সারা বাংলাদেশে পৌঁছে দেব।";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: TITLE,
    description: DESCRIPTION,
    ...(await sharingMeta(GIFT_BUILDER_PATH, { title: TITLE, description: DESCRIPTION }, await sharingImageFor("/search"))),
  };
}

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function CustomGiftPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [params, categories, items] = await Promise.all([searchParams, getCategoriesCached(), getGiftItems()]);
  return (
    <>
      <Navbar categories={categories} />
      <main className="flex w-full flex-col gap-8 px-5 pb-20 pt-6 md:px-10 md:pt-10 lg:px-20">
        <header className="flex max-w-[640px] flex-col gap-2">
          <h1 className="text-[28px] font-medium leading-[36px] tracking-[-0.3px] text-[#181b25] md:text-[40px] md:leading-[48px]">নিজের মতো গিফট বানান</h1>
          <p className="text-base leading-6 text-[#525866]">গিফট আর ডিজাইন বেছে নিন, তারপর প্রিয় মানুষের নাম বা মনের কথা লিখে দিন।</p>
        </header>
        {items.length === 0 ? (
          <div className="flex w-full flex-col items-center gap-3 rounded-[20px] border border-dashed border-[#e1e4ea] px-6 py-16 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
              <Gift size={24} variant="Linear" />
            </span>
            <p className="text-xl font-medium leading-[30px] text-[#181b25]">নতুন ডিজাইন শিগগিরই আসছে</p>
            <p className="max-w-[420px] text-sm leading-5 text-[#717784]">এখনই গিফট বানাতে চাইলে আমাদের ফোন দিন, আপনার পছন্দমতো করে দেব।</p>
            <StorePhone className="text-base font-medium text-[#89122e]" />
          </div>
        ) : (
          <GiftBuilder
            key={`${first(params.item) ?? ""}|${first(params.design) ?? ""}|${first(params.line) ?? ""}`}
            items={items}
            itemSlug={first(params.item)}
            designSlug={first(params.design)}
            lineId={first(params.line)}
          />
        )}
      </main>
      <Footer />
    </>
  );
}

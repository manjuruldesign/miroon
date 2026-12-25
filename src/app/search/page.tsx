import { seoFor } from "@/lib/content/store";
import { getCategoriesCached, getShopCatalogCached } from "@/lib/storefront/cached";
import type { Metadata } from "next";
import { Navbar } from "@/components/storefront/navbar";
import { Footer } from "@/components/storefront/footer";
import { GiftBoxBanner } from "@/components/storefront/gift-box-banner";
import { ShopPromoBanner } from "@/components/storefront/shop/shop-promo-banner";
import { ShopExplorer } from "@/components/storefront/shop/shop-explorer";
import { SearchNoResults } from "@/components/storefront/shop/search-no-results";

type Params = { q?: string; category?: string; moment?: string; sort?: string; page?: string; offer?: string };

export async function generateMetadata({ searchParams }: { searchParams: Promise<Params> }): Promise<Metadata> {
  const { q } = await searchParams;
  if (q) return { title: `“${q}” | MIROON` };
  return seoFor("/search", { title: "সব পণ্য | MIROON" });
}

/** Figma "Search & Filter / Hi-Fi" (4370:12598). */
export default async function SearchPage({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  const query = (sp.q ?? "").trim().slice(0, 80);
  const [categories, catalog] = await Promise.all([getCategoriesCached(), getShopCatalogCached()]);

  const q = query.toLowerCase();
  const matches = q
    ? catalog.filter((p) => [p.name, p.description, p.categoryLabel ?? ""].some((s) => s.toLowerCase().includes(q))).length
    : catalog.length;

  if (query && matches === 0) {
    return (
      <>
        <Navbar categories={categories} />
        <main className="flex w-full flex-col">
          <SearchNoResults key={query} query={query} />
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar categories={categories} />
      <main className="flex w-full flex-col">
        <div className="flex w-full flex-col gap-10 px-5 pb-20 pt-6 md:px-10 md:pt-10 lg:px-20">
          <ShopPromoBanner />
          <ShopExplorer
            key={query}
            catalog={catalog}
            title={query ? `“${query}”-এর ফলাফল` : "সব পণ্য"}
            initial={{ q: query, category: sp.category, moment: sp.moment, sort: sp.sort, offer: sp.offer, page: Number(sp.page) || 1 }}
          />
        </div>
        <GiftBoxBanner />
      </main>
      <Footer />
    </>
  );
}

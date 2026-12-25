import { Fragment } from "react";
import type { ListingCategory } from "@/lib/storefront/listing";
import { getCategoriesCached, getProductsBySlugCached, getShopCatalogCached } from "@/lib/storefront/cached";
import { Navbar } from "@/components/storefront/navbar";
import { Hero } from "@/components/storefront/hero";
import { CategoriesSection } from "@/components/storefront/categories-section";
import { FlashDealsSection } from "@/components/storefront/flash-deals-section";
import { MomentsSection } from "@/components/storefront/moments-section";
import { RamadanBanner } from "@/components/storefront/ramadan-banner";
import { CuratedSection } from "@/components/storefront/curated-section";
import { BundlesSection } from "@/components/storefront/bundles-section";
import { CustomerExperiences } from "@/components/storefront/customer-experiences";
import { CUSTOMER_STORIES, STORIES_ARE_SAMPLES } from "@/lib/storefront/customer-stories";
import { MembershipSection } from "@/components/storefront/membership-section";
import { GiftBoxBanner } from "@/components/storefront/gift-box-banner";
import { Footer } from "@/components/storefront/footer";
import type { Metadata } from "next";
import { getSiteContentCached, seoFor } from "@/lib/content/store";
import { isLive, type HomeSectionKey } from "@/lib/content/types";
import { requestTime } from "@/lib/content/time";
import { getStoreConfigCached } from "@/lib/settings/store";

/** "গিফট বক্স ও কম্বো" section is hidden (Dec 2026). Set true to bring it back. */
const SHOW_BUNDLES = false as boolean;

export async function generateMetadata(): Promise<Metadata> {
  return seoFor("/", {});
}

export default async function Home() {
  const content = await getSiteContentCached();
  const home = content.homepage;
  const [flashDeals, curated, bundles, categoriesWithCounts, storeConfig] = await Promise.all([
    getProductsBySlugCached(home.picks_slugs),
    getProductsBySlugCached(home.curated_slugs),
    getShopCatalogCached(),
    getCategoriesCached(),
    getStoreConfigCached(),
  ]);

  const categoriesBySlug = new Map((categoriesWithCounts ?? []).map((c) => [c.slug, c]));
  // Categories switched off in Admin → Products → Categories never show as homepage tiles.
  const inMenu = new Set(storeConfig.menu.map((m) => m.slug));
  const homepageCategories = home.category_slugs
    .filter((slug) => inMenu.has(slug))
    .map((slug) => {
      const c = categoriesBySlug.get(slug);
      const label = storeConfig.menu.find((m) => m.slug === slug)?.label;
      return c && label ? { ...c, name: label } : c;
    })
    .filter((c): c is ListingCategory => Boolean(c));
  const now = requestTime();

  // Order and visibility come from Admin → Content → Homepage; banners also respect their schedule.
  const render: Record<HomeSectionKey, () => React.ReactNode> = {
    hero: () => <Hero content={home.hero} />,
    categories: () => <CategoriesSection categories={homepageCategories} />,
    picks: () => (flashDeals.length ? <FlashDealsSection products={flashDeals} /> : null),
    moments: () => <MomentsSection />,
    seasonal: () => (isLive(content.banners.seasonal, now) ? <RamadanBanner banner={content.banners.seasonal} /> : null),
    curated: () => (curated.length ? <CuratedSection products={curated} /> : null),
    membership: () => <MembershipSection />,
    bundles: () => (SHOW_BUNDLES ? <BundlesSection products={bundles} /> : null),
    stories: () => <CustomerExperiences stories={CUSTOMER_STORIES} samples={STORIES_ARE_SAMPLES} />,
    giftbox: () => (isLive(content.banners.giftbox, now) ? <GiftBoxBanner banner={content.banners.giftbox} /> : null),
  };

  return (
    <>
      <Navbar categories={categoriesWithCounts} />
      <main className="flex w-full flex-col">
        {home.sections.filter((s) => s.visible).map((s) => (
          <Fragment key={s.key}>{render[s.key]()}</Fragment>
        ))}
      </main>
      <Footer />
    </>
  );
}

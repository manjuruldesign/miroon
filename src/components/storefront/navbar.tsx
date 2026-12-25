import { getSiteContentCached } from "@/lib/content/store";
import { isLive } from "@/lib/content/types";
import { requestTime } from "@/lib/content/time";
import { MiroonLogo } from "@/components/icons";
import { NavBag } from "./nav-bag-popovers";
import type { BagSeed } from "@/lib/storefront/bag";
import Link from "next/link";
import { AccountMenu, type Viewer } from "@/components/storefront/account-menu";
import { createClient } from "@/lib/supabase/server";
import { MobileNav } from "@/components/storefront/mobile-nav";
import { SearchBar, SearchTrigger } from "@/components/storefront/search-bar";
import { AnnouncementBanner } from "@/components/storefront/announcement-banner";
import { MegaMenuNav } from "@/components/storefront/mega-menu";
import { MEGA_FEATURED_SLUGS, type MegaFeatured } from "@/lib/storefront/mega-featured";
import { getProductsBySlugCached } from "@/lib/storefront/cached";
import { COMPARE_AT } from "@/lib/storefront/compare-at";
import { productImages } from "@/lib/storefront/product-content";
import type { ListingCategory } from "@/lib/storefront/listing";
import { HideWhileSearching, NavbarRow } from "@/components/storefront/navbar-search-context";

async function getViewer(): Promise<Viewer> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.auth.getUser();
    const u = data.user;
    if (!u) return { name: "", email: "", signedIn: false };
    const meta = (u.user_metadata ?? {}) as Record<string, unknown>;
    const name =
      (typeof meta.full_name === "string" && meta.full_name) ||
      (typeof meta.name === "string" && meta.name) ||
      u.email?.split("@")[0] ||
      "MIROON member";
    return { name, email: u.email ?? "", signedIn: true };
  } catch {
    return { name: "", email: "", signedIn: false };
  }
}

async function getMegaFeatured(): Promise<Record<string, MegaFeatured>> {
  try {
    const products = await getProductsBySlugCached(Object.values(MEGA_FEATURED_SLUGS));
    const bySlug = new Map(products.map((p) => [p.slug, p]));
    const out: Record<string, MegaFeatured> = {};
    for (const [menu, slug] of Object.entries(MEGA_FEATURED_SLUGS)) {
      const p = bySlug.get(slug);
      if (!p) continue;
      out[menu] = {
        name: p.name,
        slug: p.slug,
        price: p.price,
        compareAtPrice: COMPARE_AT[p.slug] ?? null,
        image: productImages(p.slug, [])[0] ?? null,
      };
    }
    return out;
  } catch {
    return {};
  }
}

const EMPTY_SEED: BagSeed = { cart: [], wishlist: [] };

export async function Navbar({ categories = [] }: { categories?: ListingCategory[] }) {
  const [viewer, featured, content] = await Promise.all([getViewer(), getMegaFeatured(), getSiteContentCached()]);
  const a = content.announcement;
  const seed = EMPTY_SEED;
  return (
    <header className="sticky top-0 z-50 w-full">
      {/* Top announcement banner */}
      {isLive(a, requestTime()) && <AnnouncementBanner badge={a.badge} text={a.text} link={a.link} />}

      {/* Main navbar */}
      <NavbarRow>
        <Link
          href="/"
          className="flex h-7 shrink-0 items-center lg:min-w-[160px] lg:flex-1 lg:basis-0 lg:group-data-[search-open]/nav:flex-none lg:group-data-[search-open]/nav:basis-auto lg:group-data-[search-open]/nav:pr-6"
          aria-label="MIROON হোম"
        >
          <MiroonLogo height={28} />
        </Link>

        <HideWhileSearching>
          <MegaMenuNav featured={featured} />
        </HideWhileSearching>

        <SearchBar categories={categories} />

        <div className="flex shrink-0 items-center justify-end gap-1.5 sm:gap-2 lg:flex-1 lg:basis-0 lg:group-data-[search-open]/nav:flex-none lg:group-data-[search-open]/nav:basis-auto">
          <SearchTrigger />
          <NavBag signedIn={viewer.signedIn} seed={seed} />

          <AccountMenu viewer={viewer} />
          <MobileNav categories={categories} />
        </div>
      </NavbarRow>
    </header>
  );
}

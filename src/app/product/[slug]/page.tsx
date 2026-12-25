import { getCategoriesCached, getProductCached, getRelatedCached, getReviewsCached } from "@/lib/storefront/cached";
import { sharingImageFor } from "@/lib/content/store";
import { notFound, redirect } from "next/navigation";
import { PRINT_KINDS, kindForCategory } from "@/lib/storefront/custom-frames-shared";
import { giftHref, isGiftCategory } from "@/lib/gifts/shared";
import Link from "next/link";
import type { Metadata } from "next";
import {
  DEFAULT_HOW_TO_USE,
  HOW_TO_USE_BY_CATEGORY,
  PRODUCT_CONTENT,
  productImages,
} from "@/lib/storefront/product-content";
import { Navbar } from "@/components/storefront/navbar";
import { Footer } from "@/components/storefront/footer";
import { ProductPurchasePanel } from "@/components/storefront/product-purchase-panel";
import { ProductGallery } from "@/components/storefront/product/product-gallery";
import { ProductQuickActions } from "@/components/storefront/product/product-quick-actions";
import { GiftBoxBanner } from "@/components/storefront/gift-box-banner";
import { getSiteContentCached } from "@/lib/content/store";
import { isLive } from "@/lib/content/types";
import { requestTime } from "@/lib/content/time";
import { ReviewSlider, SAMPLE_REVIEWS } from "@/components/storefront/product/review-slider";
import { ProductDetailsTabs } from "@/components/storefront/product/product-details-tabs";
import { PairsWellWith } from "@/components/storefront/product/pairs-well-with";
import { detailKeysFor } from "@/lib/storefront/reviews";
import { CATEGORY_LABEL } from "@/lib/storefront/shop-catalog";

type Props = { params: Promise<{ slug: string }> };


/** Breadcrumb is hidden to save space above the fold; set true to bring it back. */
const SHOW_BREADCRUMB = false as boolean;

/** Sample reviews show the layout on preview deployments only; the live site shows real reviews or nothing. */
const SHOW_SAMPLE_REVIEWS = process.env.VERCEL_ENV !== "production";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductCached(slug);
  if (!product) return {};
  const title = product.seoTitle ?? `${product.name} | MIROON`;
  const description =
    product.seoDescription ?? product.subtitle ?? PRODUCT_CONTENT[slug]?.subtitle ?? product.description ?? undefined;
  const ogImage = product.ogImageUrl ?? productImages(slug, product.images)[0] ?? (await sharingImageFor())?.image_url ?? null;
  return {
    // Admin titles are used as-is (they usually already end in "| MIROON").
    title: product.seoTitle ? { absolute: product.seoTitle } : title,
    description,
    keywords: product.seoKeywords?.length ? product.seoKeywords : undefined,
    alternates: { canonical: `/product/${slug}` },
    openGraph: {
      type: "website",
      siteName: "MIROON",
      locale: "en_BD",
      title,
      description,
      url: `/product/${slug}`,
      images: ogImage ? [{ url: ogImage, alt: product.name }] : undefined,
    },
    twitter: {
      card: ogImage ? "summary_large_image" : "summary",
      title,
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;

  const product = await getProductCached(slug);
  if (!product) notFound();
  // Frame designs need a names list, so they are ordered from their own page.
  const printKind = kindForCategory(product.categorySlug);
  if (printKind) redirect(`${PRINT_KINDS[printKind].path}/${slug}`);
  if (isGiftCategory(product.categorySlug)) redirect(giftHref({ item: product.categorySlug!, design: slug }));

  const [categories, related, { reviews, summary }, siteContent] = await Promise.all([
    getCategoriesCached(),
    getRelatedCached(product.categoryId, product.id),
    getReviewsCached(product.id),
    getSiteContentCached(),
  ]);

  const content = PRODUCT_CONTENT[slug] ?? {};
  const images = productImages(slug, product.images);
  const lowest = product.variants.filter((v) => v.inStock).map((v) => v.price);
  const price = lowest.length ? Math.min(...lowest) : null;
  const savePct =
    product.compareAtPrice && price !== null && product.compareAtPrice > price
      ? Math.round((1 - price / product.compareAtPrice) * 100)
      : 0;

  // Admin-entered content wins; the hand-written PRODUCT_CONTENT map and
  // generic copy only fill gaps for products not yet edited in admin.
  const subtitle = product.subtitle ?? content.subtitle ?? product.description;
  const returnsNote = product.returnsNote ?? content.returnsNote ?? "অব্যবহৃত পণ্য ফেরতযোগ্য";
  const headline = product.headline ?? content.headline ?? product.name;
  const paragraphs = product.details
    ? product.details.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    : content.paragraphs ?? [product.description ?? "যত্ন করে বাছাই করা, পাঠানোর আগে হাতে যাচাই করা।"];
  const howToUse = product.howToUse?.length
    ? product.howToUse
    : content.howToUse ?? HOW_TO_USE_BY_CATEGORY[product.categorySlug ?? ""] ?? DEFAULT_HOW_TO_USE;

  const specs = product.specs?.length ? product.specs : content.specs ?? [
    ...(product.categoryName ? [{ label: "ক্যাটাগরি", value: product.categoryName }] : []),
    ...(product.variants.length
      ? [{ label: "অপশন", value: product.variants.map((v) => v.label).join(", ") }]
      : []),
    { label: "ডেলিভারি", value: "সারা বাংলাদেশে ২–৪ দিন" },
    { label: "পেমেন্ট", value: "ক্যাশ অন ডেলিভারি বা বিকাশ" },
  ];

  return (
    <>
      <Navbar categories={categories} />
      <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-12 px-5 pb-28 pt-4 md:px-10 md:pt-5 lg:px-20 lg:pb-24">
        <div className="flex flex-col gap-4 md:gap-5">
          {SHOW_BREADCRUMB && (
          <nav aria-label="ব্রেডক্রাম্ব" className="flex flex-wrap items-center gap-2 text-sm leading-5 tracking-[-0.1px] text-[#717784]">
            <Link href="/" className="hover:text-[#181b25]">
              হোম
            </Link>
            <span aria-hidden>/</span>
            {product.categoryName && product.categorySlug && (
              <>
                <Link href={`/category/${product.categorySlug}`} className="hover:text-[#181b25]">
                  {product.categoryName}
                </Link>
                <span aria-hidden>/</span>
              </>
            )}
            <span aria-current="page" className="font-medium text-[#181b25]">
              {product.name}
            </span>
          </nav>
          )}

          <div className="flex w-full flex-col gap-6 lg:flex-row lg:items-start">
            <ProductGallery
              name={product.name}
              images={images}
              alts={product.imageAlts}
              savePct={savePct}
              actions={
                <ProductQuickActions
                  variant="overlay"
                  product={{ slug: product.slug, name: product.name, price, compareAt: product.compareAtPrice, image: images[0] ?? null, rating: summary.average, reviews: summary.count }}
                />
              }
            />
            <div className="flex w-full min-w-0 flex-col gap-3 lg:flex-1">
              <ProductPurchasePanel
                product={product}
                subtitle={subtitle}
                returnsNote={returnsNote}
                image={images[0] ?? null}
                rating={{ average: summary.average, count: summary.count }}
              />
              {reviews.length > 0 ? (
                <ReviewSlider
                  reviews={reviews.filter((r) => r.body.trim()).slice(0, 8)}
                  average={summary.average}
                  count={summary.count}
                />
              ) : SHOW_SAMPLE_REVIEWS ? (
                <ReviewSlider reviews={SAMPLE_REVIEWS} average={4.9} count={126} sold={340} />
              ) : null}
            </div>
          </div>
        </div>

        <div id="product-info" className="relative scroll-mt-28">
          <span id="reviews" aria-hidden className="absolute -top-28" />
          <ProductDetailsTabs
            headline={headline}
            paragraphs={paragraphs}
            specs={specs}
            howToUse={howToUse}
            reviews={reviews}
            summary={summary}
            reviewProduct={{
              slug: product.slug,
              name: product.name,
              image: images[0] ?? null,
              categoryLabel: CATEGORY_LABEL[product.categorySlug ?? ""] ?? product.categoryName ?? "pieces",
              detailKeys: detailKeysFor(product.categorySlug),
              variants: product.variants.map((v) => v.label).filter((l) => l && l !== "Default"),
            }}
          />
        </div>

        <PairsWellWith products={related} categorySlug={product.categorySlug} categoryName={product.categoryName} />
      </main>
      {/* Same gift box section as the homepage (Admin → Content → Banners), skipped on gift box pages. */}
      {product.categorySlug !== "gift-box" && isLive(siteContent.banners.giftbox, requestTime()) && (
        <GiftBoxBanner banner={siteContent.banners.giftbox} showCombos={false} />
      )}
      <Footer />
    </>
  );
}

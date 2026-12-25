import { getCategoriesCached, getProductCached } from "@/lib/storefront/cached";
import { sharingImageFor, sharingMeta } from "@/lib/content/store";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ALL_ARTICLES, getArticle, getRelatedArticles, hasDetail } from "@/lib/storefront/about";
import { Navbar } from "@/components/storefront/navbar";
import { Footer } from "@/components/storefront/footer";
import { ArticleView, type ArticleProduct } from "@/components/storefront/about/article-view";

/** Journal is hidden until there is real content for the 3-category focus. */
const JOURNAL_LIVE = false as boolean;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return ALL_ARTICLES.filter(hasDetail).map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article || !hasDetail(article)) return { title: "Journal | MIROON" };
  return {
    title: `${article.title} | MIROON journal`,
    description: article.dek ?? article.excerpt,
    ...(await sharingMeta(`/journal/${slug}`, { title: article.title, description: article.dek ?? article.excerpt }, await sharingImageFor("/journal"))),
  };
}

export default async function Page({ params }: Props) {
  if (!JOURNAL_LIVE) redirect("/");
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article || !hasDetail(article)) notFound();

  const productSlugs = (article.body ?? []).flatMap((b) => (b.type === "products" ? b.slugs : []));
  const [categories, found] = await Promise.all([
    getCategoriesCached(),
    Promise.all(productSlugs.map((s) => getProductCached(s))),
  ]);

  const products: Record<string, ArticleProduct> = {};
  for (const p of found) {
    if (!p) continue;
    products[p.slug] = {
      slug: p.slug,
      name: p.name,
      price: p.variants[0]?.price ?? null,
      compareAtPrice: p.compareAtPrice,
    };
  }

  return (
    <>
      <Navbar categories={categories} />
      <main className="flex w-full flex-col">
        <ArticleView article={article} products={products} related={getRelatedArticles(article)} />
      </main>
      <Footer />
    </>
  );
}

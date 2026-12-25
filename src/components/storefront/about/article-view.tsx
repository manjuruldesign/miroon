import Link from "next/link";
import { formatArticleDate, type Article } from "@/lib/storefront/about";
import { ImageSlot } from "./image-slot";
import { ArticleAside } from "./article-aside";

export type ArticleProduct = {
  slug: string;
  name: string;
  price: number | null;
  compareAtPrice: number | null;
};

const bdt = (n: number) => `৳${n.toLocaleString("en-US")}`;

function TopicTag({ children }: { children: string }) {
  return (
    <span className="rounded-full bg-[#fdf1f4] px-[10px] py-1 text-xs font-medium leading-4 tracking-[-0.1px] text-[#750d2e]">
      {children}
    </span>
  );
}

function ProductsBox({ title, products }: { title: string; products: ArticleProduct[] }) {
  if (products.length === 0) return null;
  return (
    <aside className="flex w-full flex-col gap-4 rounded-[20px] bg-[#f5f7fa] p-4 md:p-6" aria-label={title}>
      <h3 className="text-lg font-medium leading-7 tracking-[-0.1px] text-[#181b25]">{title}</h3>
      {products.map((p) => {
        const onSale = p.compareAtPrice !== null && p.price !== null && p.compareAtPrice > p.price;
        return (
          <div key={p.slug} className="flex w-full items-center gap-3 rounded-[14px] bg-white p-3 md:gap-4">
            <ImageSlot src={null} alt={p.name} className="size-14 shrink-0 rounded-[10px] md:size-16" />
            <div className="flex min-w-0 flex-1 flex-col gap-1 tracking-[-0.1px]">
              <Link href={`/product/${p.slug}`} className="truncate text-base font-medium leading-6 text-[#181b25] hover:underline">
                {p.name}
              </Link>
              <div className="flex items-center gap-2 text-sm leading-5">
                <span className="font-medium text-[#d54033]">{p.price !== null ? bdt(p.price) : "-"}</span>
                {onSale && <span className="text-[#99a0ae] line-through">{bdt(p.compareAtPrice!)}</span>}
              </div>
            </div>
            <Link
              href={`/product/${p.slug}`}
              className="shrink-0 inline-flex h-14 whitespace-nowrap items-center rounded-full border border-[#e1e4ea] bg-white px-5 text-sm font-medium leading-5 tracking-[-0.1px] text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] hover:bg-[#f5f7fa] md:px-4"
            >
              Add to bag
            </Link>
          </div>
        );
      })}
    </aside>
  );
}

export function ArticleView({
  article,
  products,
  related,
}: {
  article: Article;
  products: Record<string, ArticleProduct>;
  related: Article[];
}) {
  const body = article.body ?? [];
  const toc = body.flatMap((b) => (b.type === "h" ? [{ id: b.id, label: b.toc }] : []));

  return (
    <div className="flex w-full flex-col gap-10 px-5 pb-16 pt-6 md:px-10 md:pb-20 md:pt-8 lg:px-20 lg:pb-[104px]">
      {/* Header */}
      <header className="mx-auto flex w-full max-w-[860px] flex-col items-center gap-5 text-center">
        <nav aria-label="Breadcrumb" className="flex flex-wrap justify-center gap-2 text-sm leading-5 tracking-[-0.1px] text-[#717784]">
          <Link href="/" className="hover:text-[#181b25]">
            Home
          </Link>
          <span aria-hidden>/</span>
          <Link href="/journal" className="hover:text-[#181b25]">
            Journal
          </Link>
          <span aria-hidden>/</span>
          <span className="text-[#181b25]" aria-current="page">
            {article.topic}
          </span>
        </nav>
        <div className="flex items-center gap-[10px]">
          <TopicTag>{article.topic}</TopicTag>
          <span className="text-sm leading-5 tracking-[-0.1px] text-[#717784]">{article.minutes} min read</span>
        </div>
        <h1 className="font-display text-[32px] font-medium leading-10 tracking-[-0.1px] text-[#181b25] md:text-[40px] md:leading-[50px] lg:text-[48px] lg:leading-[60px]">
          {article.title}
        </h1>
        <p className="max-w-[760px] text-lg leading-7 tracking-[-0.1px] text-[#525866] md:text-xl md:leading-[30px]">
          {article.dek ?? article.excerpt}
        </p>
        <div className="flex items-center gap-[10px]">
          <span className="flex size-9 items-center justify-center rounded-full bg-[var(--color-brand-background,#89122e)] text-sm font-medium text-white">
            M
          </span>
          <span className="text-base font-medium leading-6 tracking-[-0.1px] text-[#525866]">
            MIROON editorial team · <time dateTime={article.date}>{formatArticleDate(article.date)}</time>
          </span>
        </div>
      </header>

      <ImageSlot
        src={article.image}
        alt={article.title}
        tone={article.tone}
        className="aspect-[16/10] w-full rounded-[20px] md:aspect-[16/8] md:rounded-[24px] lg:aspect-auto lg:h-[560px]"
        sizes="(min-width: 1280px) 1280px, 100vw"
        priority
      />

      {/* Body */}
      <div className="flex w-full flex-col gap-10 lg:flex-row lg:justify-center lg:gap-[120px] lg:px-[70px]">
        <ArticleAside toc={toc} title={article.title} />

        <article className="flex w-full min-w-0 flex-col gap-5 lg:max-w-[760px]">
          {body.map((b, i) => {
            switch (b.type) {
              case "p":
                return (
                  <p key={i} className="text-base leading-7 tracking-[-0.1px] text-[#525866] md:text-lg">
                    {b.text}
                  </p>
                );
              case "h":
                return (
                  <h2
                    key={b.id}
                    id={b.id}
                    className="scroll-mt-28 pt-3 text-[22px] font-medium leading-8 tracking-[-0.1px] text-[#181b25] md:text-2xl"
                  >
                    {b.text}
                  </h2>
                );
              case "quote":
                return (
                  <blockquote
                    key={i}
                    className="border-l-[3px] border-[var(--color-brand-background,#89122e)] py-2 pl-5 text-xl font-medium leading-[30px] tracking-[-0.1px] text-[#750d2e] md:pl-7 md:text-2xl md:leading-8"
                  >
                    {b.text}
                  </blockquote>
                );
              case "products":
                return (
                  <ProductsBox
                    key={i}
                    title={b.title}
                    products={b.slugs.map((s) => products[s]).filter((p): p is ArticleProduct => Boolean(p))}
                  />
                );
            }
          })}

          <hr className="border-0 border-t border-[#f2f5f8]" />

          {article.tags && article.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-medium leading-5 tracking-[-0.1px] text-[#717784]">Tags:</span>
              {article.tags.map((t) => (
                <span
                  key={t}
                  className="rounded-full border border-[#e1e4ea] px-[14px] py-[7px] text-sm font-medium leading-5 tracking-[-0.1px] text-[#181b25]"
                >
                  {t}
                </span>
              ))}
            </div>
          )}

          <div className="flex w-full items-center gap-4 rounded-[20px] border border-[#e1e4ea] p-5 md:p-6">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-[var(--color-brand-background,#89122e)] text-sm font-medium text-white">
              M
            </span>
            <div className="flex min-w-0 flex-col gap-1 tracking-[-0.1px]">
              <span className="text-base font-medium leading-6 text-[#181b25]">Written by MIROON editorial team</span>
              <span className="text-sm leading-5 text-[#525866]">
                Reading lists, guides and gentle reminders from the MIROON team.
              </span>
            </div>
          </div>
        </article>
      </div>

      {/* Keep reading */}
      {related.length > 0 && (
        <section className="flex w-full flex-col gap-6 pt-0 lg:pt-0">
          <div className="flex items-end justify-between gap-4 tracking-[-0.1px]">
            <h2 className="font-display text-[26px] font-medium leading-[34px] text-[#181b25] md:text-[30px] md:leading-[38px]">
              Keep reading
            </h2>
            <Link href="/journal" className="shrink-0 text-base font-medium leading-6 text-[#181b25] underline underline-offset-2">
              View all articles
            </Link>
          </div>
          <div className="grid w-full grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((a) => {
              const card = (
                <>
                  <ImageSlot
                    src={a.image}
                    alt={a.title}
                    tone={a.tone}
                    className="aspect-[16/10] w-full rounded-[20px] lg:aspect-auto lg:h-[260px]"
                    sizes="(min-width: 1024px) 405px, 50vw"
                  />
                  <div className="flex items-center gap-[10px]">
                    <TopicTag>{a.topic}</TopicTag>
                    <span className="text-sm leading-5 tracking-[-0.1px] text-[#717784]">{a.minutes} min read</span>
                  </div>
                  <h3 className="text-lg font-medium leading-7 tracking-[-0.1px] text-[#181b25] md:text-xl md:leading-[30px]">
                    {a.title}
                  </h3>
                  <time dateTime={a.date} className="text-sm leading-5 tracking-[-0.1px] text-[#717784]">
                    {formatArticleDate(a.date)}
                  </time>
                </>
              );
              return a.body?.length ? (
                <Link key={a.slug} href={`/journal/${a.slug}`} className="group flex flex-col items-start gap-[14px]">
                  {card}
                </Link>
              ) : (
                <div key={a.slug} className="flex flex-col items-start gap-[14px]">
                  {card}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCategoriesCached } from "@/lib/storefront/cached";
import { PRINT_KINDS, getPrintDesignsCached, type PrintKind } from "@/lib/storefront/custom-frames";
import { Navbar } from "@/components/storefront/navbar";
import { Footer } from "@/components/storefront/footer";
import { ProductGallery } from "@/components/storefront/product/product-gallery";
import { PrintOrderForm } from "@/components/storefront/custom-frames/print-order-form";
import { ArrowLeft2 } from "@/lib/iconsax";

async function findDesign(kind: PrintKind, slug: string) {
  const designs = await getPrintDesignsCached(kind);
  return designs.find((d) => d.slug === slug) ?? null;
}

export async function printDesignMetadata(kind: PrintKind, slug: string, fallback: string): Promise<Metadata> {
  const { label, path } = PRINT_KINDS[kind];
  const design = await findDesign(kind, slug);
  if (!design) return {};
  const title = `${design.name} | ${label} | MIROON`;
  const description = design.subtitle ?? design.description ?? fallback;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${path}/${slug}` },
    openGraph: {
      type: "website",
      siteName: "MIROON",
      title,
      description,
      url: `${path}/${slug}`,
      images: design.images[0] ? [{ url: design.images[0], alt: design.name }] : undefined,
    },
  };
}

const bdt = (n: number) => `৳${n.toLocaleString("en-US")}`;

/** One design with its order form. */
export async function PrintDesignPage({ kind, slug }: { kind: PrintKind; slug: string }) {
  const { label, path, unit } = PRINT_KINDS[kind];
  const [categories, design] = await Promise.all([getCategoriesCached(), findDesign(kind, slug)]);
  if (!design) notFound();

  const onSale = design.compareAt != null && design.price != null && design.compareAt > design.price;
  const savePct = onSale ? Math.round((1 - design.price! / design.compareAt!) * 100) : 0;

  return (
    <>
      <Navbar categories={categories} />
      <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-8 px-5 pb-24 pt-4 md:px-10 md:pt-5 lg:px-20">
        <Link
          href={path}
          className="flex w-fit items-center gap-1 text-sm leading-5 text-[#717784] hover:text-[#181b25]"
        >
          <ArrowLeft2 size={16} variant="Linear" />
          সব ডিজাইন
        </Link>

        <div className="flex w-full flex-col gap-8 lg:flex-row lg:items-start">
          <ProductGallery name={design.name} images={design.images} savePct={savePct} />

          <div className="flex w-full min-w-0 flex-col gap-6 lg:flex-1">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium leading-5 text-[#89122e]">{label}</p>
              <h1 className="text-[28px] font-medium leading-[36px] tracking-[-0.3px] text-[#181b25]">{design.name}</h1>
              {design.subtitle && <p className="text-base leading-6 text-[#525866]">{design.subtitle}</p>}
              {design.price != null && (
                <p className="flex items-center gap-2">
                  <span className="text-2xl font-medium leading-8 text-[#d54033]">{bdt(design.price)}</span>
                  {onSale && <s className="text-base leading-6 text-[#99a0ae]">{bdt(design.compareAt!)}</s>}
                  <span className="text-sm leading-5 text-[#717784]">প্রতি {unit}</span>
                </p>
              )}
            </div>

            {(design.description || design.specs.length > 0) && (
              <div className="flex flex-col gap-3 rounded-[20px] bg-[#f9f9f9] p-5">
                {design.description && <p className="whitespace-pre-line text-sm leading-6 text-[#525866]">{design.description}</p>}
                {design.specs.length > 0 && (
                  <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
                    {design.specs.map((s) => (
                      <div key={s.label} className="flex justify-between gap-3 text-sm leading-5">
                        <dt className="text-[#717784]">{s.label}</dt>
                        <dd className="text-right font-medium text-[#181b25]">{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            )}

            {design.price != null ? (
              <PrintOrderForm kind={kind} design={{ slug: design.slug, name: design.name, price: design.price }} />
            ) : (
              <p className="rounded-[20px] border border-dashed border-[#e1e4ea] p-5 text-sm leading-5 text-[#717784]">
                এই ডিজাইনের দাম এখনো ঠিক হয়নি। অর্ডার করতে আমাদের ফোন দিন।
              </p>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getCategoriesCached } from "@/lib/storefront/cached";
import { sharingImageFor, sharingMeta } from "@/lib/content/store";
import { PRINT_KINDS, getPrintDesignsCached, type PrintKind } from "@/lib/storefront/custom-frames";
import { Navbar } from "@/components/storefront/navbar";
import { Footer } from "@/components/storefront/footer";
import { StorePhone } from "@/components/storefront/store-config";
import { PrintSteps } from "@/components/storefront/custom-frames/print-steps";
import { Image as ImageIcon } from "@/lib/iconsax";

export type PrintGalleryCopy = {
  /** Page title and sharing description. */
  description: string;
  heading: string;
  intro: string;
  /** Line under "ডিজাইন বেছে নিন". */
  gridHint: string;
  /** Optional small print under the intro. */
  note?: string;
};

export async function printGalleryMetadata(kind: PrintKind, copy: PrintGalleryCopy): Promise<Metadata> {
  const { label, path } = PRINT_KINDS[kind];
  const title = `${label} | MIROON`;
  return {
    title,
    description: copy.description,
    ...(await sharingMeta(path, { title, description: copy.description }, await sharingImageFor("/search"))),
  };
}

const bdt = (n: number) => `৳${n.toLocaleString("en-US")}`;

/** Gallery of designs for one kind of made-to-order print. */
export async function PrintGalleryPage({ kind, copy }: { kind: PrintKind; copy: PrintGalleryCopy }) {
  const { label, path, unit } = PRINT_KINDS[kind];
  const [categories, designs] = await Promise.all([getCategoriesCached(), getPrintDesignsCached(kind)]);

  return (
    <>
      <Navbar categories={categories} />
      <main className="flex w-full flex-col">
        <div className="flex w-full flex-col gap-10 px-5 pb-20 pt-6 md:px-10 md:pt-10 lg:px-20">
          <section className="flex w-full flex-col gap-6 rounded-[32px] bg-[#f9f9f9] px-6 py-10 md:px-12 md:py-14">
            <div className="flex max-w-[640px] flex-col gap-3">
              <p className="text-sm font-medium leading-5 text-[#89122e]">{label}</p>
              <h1 className="text-[28px] font-medium leading-[36px] tracking-[-0.3px] text-[#181b25] md:text-[40px] md:leading-[48px]">
                {copy.heading}
              </h1>
              <p className="text-base leading-6 text-[#525866]">{copy.intro}</p>
              {copy.note && <p className="text-xs leading-4 text-[#717784]">{copy.note}</p>}
            </div>
            <PrintSteps kind={kind} />
          </section>

          <section aria-labelledby="designs-title" className="flex w-full flex-col gap-6">
            <div className="flex flex-col gap-1">
              <h2 id="designs-title" className="text-2xl font-medium leading-8 tracking-[-0.2px] text-[#181b25]">
                ডিজাইন বেছে নিন
              </h2>
              <p className="text-sm leading-5 text-[#717784]">{copy.gridHint}</p>
            </div>

            {designs.length === 0 ? (
              <div className="flex w-full flex-col items-center gap-3 rounded-[20px] border border-dashed border-[#e1e4ea] px-6 py-16 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-[#fdf1f4] text-[#89122e]">
                  <ImageIcon size={24} variant="Linear" />
                </span>
                <p className="text-xl font-medium leading-[30px] text-[#181b25]">নতুন ডিজাইন শিগগিরই আসছে</p>
                <p className="max-w-[420px] text-sm leading-5 text-[#717784]">এখনই অর্ডার করতে চাইলে আমাদের ফোন দিন, আপনার পছন্দমতো ডিজাইন করে দেব।</p>
                <StorePhone className="text-base font-medium text-[#89122e]" />
              </div>
            ) : (
              <ul className="grid w-full grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
                {designs.map((d) => {
                  const href = `${path}/${d.slug}`;
                  const onSale = d.compareAt != null && d.price != null && d.compareAt > d.price;
                  return (
                    <li key={d.id}>
                      <Link href={href} className="group flex min-w-0 flex-col gap-3">
                        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[20px] bg-[#f9f9f9]">
                          {d.images[0] ? (
                            <Image
                              src={d.images[0]}
                              alt={d.name}
                              fill
                              sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
                              className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                          ) : (
                            <span className="absolute inset-0 flex items-center justify-center text-[#cacfd8]">
                              <ImageIcon size={48} variant="Linear" />
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-1 px-1">
                          <span className="truncate text-base font-medium leading-6 text-[#181b25] group-hover:text-[#750d2e]">{d.name}</span>
                          {d.subtitle && <span className="line-clamp-1 text-sm leading-5 text-[#717784]">{d.subtitle}</span>}
                          <span className="flex items-center gap-2">
                            {d.price != null && <span className="text-lg font-medium leading-7 text-[#d54033]">{bdt(d.price)}</span>}
                            {onSale && <s className="text-sm leading-5 text-[#99a0ae]">{bdt(d.compareAt!)}</s>}
                            <span className="text-xs leading-4 text-[#717784]">প্রতি {unit}</span>
                          </span>
                        </div>
                        <span className="inline-flex h-11 w-full items-center justify-center rounded-full border border-[#e1e4ea] text-sm font-medium text-[#181b25] transition-colors group-hover:border-[#89122e] group-hover:bg-[#89122e] group-hover:text-white">
                          এই ডিজাইনে অর্ডার
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

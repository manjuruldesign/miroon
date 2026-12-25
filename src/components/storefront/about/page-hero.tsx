import Link from "next/link";
import type { ReactNode } from "react";
import { ImageSlot } from "./image-slot";

type Crumb = { label: string; href?: string };

type Props = {
  crumbs: Crumb[];
  title: string;
  description: string;
  image: string | null;
  imageAlt: string;
  children?: ReactNode;
};

/** Dark gradient hero shared by Our story, Journal and FAQs (Figma "Hero"). */
export function PageHero({ crumbs, title, description, image, imageAlt, children }: Props) {
  return (
    <section className="relative flex w-full items-center overflow-hidden rounded-[20px] bg-[linear-gradient(90deg,#210517_0%,#33081c_100%)] px-6 py-10 md:rounded-[24px] md:px-10 md:py-12 lg:px-14">
      <div className="absolute inset-y-0 right-0 hidden w-[60%] md:block lg:w-[760px]">
        <ImageSlot src={image} alt={imageAlt} tone="#3b0f22" className="size-full" sizes="760px" priority />
        <div className="absolute inset-0 bg-gradient-to-r from-[#210517] to-[rgba(33,5,23,0)] to-35%" />
      </div>

      <div className="relative flex max-w-[640px] flex-col items-start gap-4">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm text-white/60">
          {crumbs.map((c, i) => (
            <span key={c.label} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden>/</span>}
              {c.href ? (
                <Link href={c.href} className="hover:text-white">
                  {c.label}
                </Link>
              ) : (
                <span className="text-white" aria-current="page">
                  {c.label}
                </span>
              )}
            </span>
          ))}
        </nav>
        <h1 className="font-display text-[34px] font-medium leading-[42px] tracking-[-0.1px] text-white md:text-[42px] md:leading-[52px] lg:text-[48px] lg:leading-[60px]">
          {title}
        </h1>
        <p className="text-base leading-6 tracking-[-0.1px] text-white md:text-lg md:leading-7">{description}</p>
        {children}
      </div>
    </section>
  );
}

/** Small pink eyebrow pill ("Why MIROON", "Our values", ...). */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex rounded-full bg-[#fdf1f4] px-3 py-[5px] text-xs font-medium leading-4 tracking-[-0.1px] text-[#750d2e]">
      {children}
    </span>
  );
}

export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full border border-white bg-[var(--color-brand-background,#89122e)] h-14 px-5 text-base font-medium leading-6 tracking-[-0.1px] text-white shadow-[0px_2px_6px_0px_rgba(183,183,183,0.3),inset_0px_0px_6px_2px_rgba(0,0,0,0.04)] transition-colors hover:bg-[#750d2e]";
export const btnSecondary =
  "inline-flex items-center justify-center gap-2 rounded-full border border-[#e1e4ea] bg-white h-14 px-5 text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f5f7fa]";

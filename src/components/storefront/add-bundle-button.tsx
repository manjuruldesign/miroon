"use client";

import { useRouter } from "next/navigation";
import { Add } from "@/lib/iconsax";
import { addToCart, isViewerSignedIn, openCartPreview } from "@/components/storefront/bag-store";

type Props = {
  slug: string;
  name: string;
  price: number | null;
  compareAt: number;
  image: string;
  variant?: "primary" | "secondary";
  label: string;
};

/** Adds a bundle to the bag , then opens the cart preview. */
export function AddBundleButton({ slug, name, price, compareAt, image, variant = "secondary", label }: Props) {
  const router = useRouter();
  const disabled = price === null;
  function onClick() {
    if (price === null) return;
    addToCart({ slug, name, variant: "Bundle", price, compareAt, image });
    openCartPreview();
  }
  const cls =
    variant === "primary"
      ? "bg-[#89122e] px-5 py-4 text-white hover:bg-[#750d2e] disabled:cursor-not-allowed disabled:bg-[#f9d4cc]"
      : "border border-[#e1e4ea] bg-white px-4 py-3 text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] hover:bg-[#f5f7fa] disabled:cursor-not-allowed disabled:text-[#cacfd8]";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={`${label}, ${name}`}
      className={`flex shrink-0 items-center justify-center gap-2 rounded-full text-base font-medium leading-6 tracking-[-0.1px] transition-colors ${cls}`}
    >
      <Add size={20} variant="Linear" color="currentColor" />
      {label}
    </button>
  );
}

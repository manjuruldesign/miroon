"use client";

import { StarRating } from "@/components/ui/star-rating";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { addToCart } from "@/components/storefront/bag-store";
import { ProductQuickActions } from "@/components/storefront/product/product-quick-actions";
import { Add, Minus, Money, Refresh2, Truck } from "@/lib/iconsax";
import { AddedToCartModal, type AddedItem } from "@/components/storefront/product/bag-modals";
import type { ProductDetail } from "@/lib/storefront/listing";
import { useDeliveryRules, useStoreConfig } from "@/components/storefront/store-config";

const bdt = (n: number) => `৳${n.toLocaleString("en-US")}`;

/** Rating under the title is off: the Figma (4600:128718) shows it in the review card instead. Set true to bring it back. */
const SHOW_RATING_LINE = false as boolean;


/** Figma "Info" (4380:11520): heading, price, size options, quantity, actions and delivery & trust rows. */
/* Figma quantity stepper buttons: 50px circles that fill brand maroon on hover. */
const stepBtn =
  "flex size-[46px] items-center justify-center rounded-full text-[#525866] transition-colors hover:bg-[#89122e] hover:text-white focus-visible:bg-[#89122e] focus-visible:text-white focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-transparent disabled:text-[#cacfd8]";

export function ProductPurchasePanel({
  product,
  subtitle,
  returnsNote,
  image,
  rating,
}: {
  product: ProductDetail;
  subtitle: string | null;
  returnsNote: string;
  image: string | null;
  rating: { average: number; count: number };
}) {
  const [added, setAdded] = useState<AddedItem | null>(null);
  const router = useRouter();
  const { business } = useStoreConfig();
  const firstInStock = product.variants.find((v) => v.inStock) ?? product.variants[0] ?? null;
  const [activeVariant, setActiveVariant] = useState(firstInStock?.id ?? null);
  const [quantity, setQuantity] = useState(1);

  const variant = product.variants.find((v) => v.id === activeVariant) ?? firstInStock;
  const price = variant?.price ?? null;
  const onSale = product.compareAtPrice !== null && price !== null && product.compareAtPrice > price;
  const inStock = Boolean(variant?.inStock);

  function add(): boolean {
    if (!variant || price === null) return false;
    const [base] = product.name.split(" · ");
    const label = variant.label && variant.label !== "Default" ? variant.label : "";
    addToCart({ slug: product.slug, name: base, variant: label, price, compareAt: product.compareAtPrice, image }, quantity);
    setAdded({ name: base, meta: label, qty: quantity, price, compareAt: product.compareAtPrice, image });
    return true;
  }

  function onAdd() {
    add();
  }

  function onBuyNow() {
    if (!variant || price === null) return;
    const [base] = product.name.split(" · ");
    const label = variant.label && variant.label !== "Default" ? variant.label : "";
    addToCart({ slug: product.slug, name: base, variant: label, price, compareAt: product.compareAtPrice, image }, quantity);
    router.push("/checkout");
  }

  const waNumber = (business.whatsapp || "+880 1700-000000").replace(/\D/g, "").replace(/^0/, "880");
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `আসসালামু আলাইকুম, আমি ${product.name.split(" · ")[0]} সম্পর্কে জানতে চাই`
  )}`;

  const showSizes = product.variants.length > 1 || (product.variants[0] && product.variants[0].label !== "Default");

  const rules = useDeliveryRules();
  const deliveryText = rules.flat
    ? `সারা বাংলাদেশে ${bdt(rules.flatFee)}`
    : rules.zones.map((z) => `${z.label} ${bdt(z.fee)}`).join(" · ");
  const trust = [
    { Icon: Truck, title: `${rules.eta(rules.zones[0]?.key ?? "inside")} দিনে ডেলিভারি`, text: deliveryText },
    { Icon: Money, title: "ক্যাশ অন ডেলিভারি", text: "পণ্য হাতে পেয়ে টাকা দিন" },
    { Icon: Refresh2, title: "৭ দিনে সহজ রিটার্ন", text: returnsNote },
  ];
  // What the options are: strap for watches, size for panjabi and attar.
  const optionLabel = product.categorySlug === "watches" ? "স্ট্র্যাপ" : product.categorySlug === "panjabi" || product.categorySlug === "attar" ? "সাইজ" : "ধরন";

  const stepper = (
    <div className="flex h-12 w-[148px] shrink-0 items-center justify-between rounded-full border border-[#e1e4ea] bg-white p-1">
      <button type="button" aria-label="পরিমাণ কমান" disabled={quantity <= 1} onClick={() => setQuantity((q) => Math.max(1, q - 1))} className={stepBtn}>
        <Minus size={20} variant="Linear" color="currentColor" />
      </button>
      <span aria-live="polite" className="text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25]">
        {String(quantity).padStart(2, "0")}
      </span>
      <button type="button" aria-label="পরিমাণ বাড়ান" disabled={quantity >= 20} onClick={() => setQuantity((q) => Math.min(20, q + 1))} className={stepBtn}>
        <Add size={20} variant="Linear" color="currentColor" />
      </button>
    </div>
  );

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 overflow-hidden rounded-[32px] border border-[#f2f5f8] bg-[linear-gradient(180deg,rgba(255,245,240,0)_0%,#fff5f0_57.75%),linear-gradient(90deg,#fff_0%,#fff_100%)] p-2">
      <div className="flex flex-col gap-4 px-3 pt-3 md:px-6 md:pt-6">
        <div className="flex items-start gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-col gap-1 tracking-[-0.1px]">
              <h1 className="text-2xl font-medium leading-8 text-[#181b25] md:text-[28px] md:leading-9">{product.name}</h1>
              {subtitle && <p className="text-sm leading-5 text-[#525866] md:text-base md:leading-6">{subtitle}</p>}
            </div>
            {SHOW_RATING_LINE && rating.count > 0 && (
              <a href="#reviews" className="flex items-center gap-2 text-sm tracking-[-0.1px]">
                <StarRating value={rating.average} size={18} gap={2} />
                <span className="leading-5 text-[#717784]">
                  <span className="font-medium text-[#181b25]">{rating.average.toFixed(1)}</span> · {rating.count}টি রিভিউ
                </span>
              </a>
            )}
            <div className="flex flex-wrap items-center gap-x-3 tracking-[-0.1px]">
              <span className="text-[28px] font-medium leading-9 text-[#d54033]">{price !== null ? bdt(price) : "-"}</span>
              {onSale && <s className="text-lg leading-7 text-[#99a0ae]">{bdt(product.compareAtPrice!)}</s>}
            </div>
          </div>
          {/* On mobile these float on the photo instead (see ProductGallery actions). */}
          <div className="hidden lg:flex">
            <ProductQuickActions
              product={{ slug: product.slug, name: product.name, price, compareAt: product.compareAtPrice, image, rating: rating.average, reviews: rating.count }}
            />
          </div>
        </div>

        <div className="h-px w-full bg-[#f2f5f8]" />

        {/* Options + quantity on one row */}
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
          {showSizes && (
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="text-sm leading-5 tracking-[-0.1px] text-[#717784]">{optionLabel}:</span>
              <div role="radiogroup" aria-label={optionLabel} className="flex flex-wrap gap-2">
                {product.variants.map((v) => {
                  const on = v.id === variant?.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      disabled={!v.inStock}
                      onClick={() => setActiveVariant(v.id)}
                      className={`flex h-12 min-w-[76px] items-center gap-2 whitespace-nowrap rounded-full bg-white pl-3 pr-4 text-sm font-medium tracking-[-0.1px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                        on ? "border-[1.5px] border-[#89122e] text-[#750d2e]" : "border border-[#e1e4ea] text-[#181b25] hover:border-[#cacfd8]"
                      }`}
                    >
                      <span
                        aria-hidden
                        className={`flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] ${on ? "border-[#89122e]" : "border-[#cacfd8]"}`}
                      >
                        {on && <span className="size-2 rounded-full bg-[#89122e]" />}
                      </span>
                      {v.label}
                      {!v.inStock && <span className="text-xs text-[#717784]">স্টক শেষ</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="flex flex-col gap-2">
            <span className="text-sm leading-5 tracking-[-0.1px] text-[#717784]">পরিমাণ:</span>
            {stepper}
          </div>
        </div>
      </div>

      {/* Actions + trust */}
      <div className="flex flex-col gap-2 rounded-[28px] bg-white p-2">
        <div className="flex flex-col gap-4 p-3">
          {/* Order sits on the right on desktop (first on mobile) */}
          <div className="flex flex-col gap-3 sm:flex-row-reverse">
            {inStock ? (
              <button
                type="button"
                onClick={onBuyNow}
                className="flex h-14 w-full shrink-0 items-center justify-center whitespace-nowrap rounded-full bg-[#89122e] px-4 text-[15px] sm:w-auto sm:flex-[1.4] sm:px-5 sm:text-base font-medium leading-6 tracking-[-0.1px] text-white transition-colors hover:bg-[#750d2e]"
              >
                ক্যাশ অন ডেলিভারিতে অর্ডার করুন
              </button>
            ) : (
              <span className="flex h-14 w-full shrink-0 items-center sm:w-auto sm:flex-[1.4] justify-center rounded-full bg-[#89122e] px-5 text-base font-medium leading-6 text-white opacity-40">
                স্টক শেষ
              </span>
            )}
            <button
              type="button"
              disabled={!inStock}
              onClick={onAdd}
              className="flex h-14 w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#dc696e] bg-white px-4 text-[15px] sm:w-auto sm:flex-1 sm:px-5 sm:text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25] transition-colors hover:bg-[#fff5f0] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Add size={20} variant="Linear" />
              কার্টে যোগ করুন
            </button>
          </div>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="mx-auto flex items-center justify-center gap-2 whitespace-nowrap px-2 py-1.5 text-sm font-medium sm:text-base leading-6 tracking-[-0.1px] text-[#128c4a] underline-offset-4 transition-colors hover:text-[#0e7a40] hover:underline"
          >
            <WhatsAppLogo className="size-5 shrink-0" />
            কোনো দ্বিধা? WhatsApp-এ কথা বলুন
          </a>
        </div>

        <ul className="grid overflow-hidden rounded-[24px] bg-[#f9f9f9] sm:grid-cols-3">
          {trust.map(({ Icon, title, text }, i) => (
            <li key={title} className={`flex items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-[#eceff3] sm:border-l sm:border-t-0" : ""}`}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-[#89122e]">
                <Icon size={16} variant="Linear" />
              </span>
              <span className="flex min-w-0 flex-col font-medium tracking-[-0.1px]">
                <span className="text-sm leading-5 text-[#181b25]">{title}</span>
                <span className="truncate text-xs leading-4 text-[#717784]">{text}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Mobile: keep the order button in reach while scrolling */}
      {inStock && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-[#f2f5f8] bg-white px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:hidden">
          <span className="shrink-0 text-base font-medium text-[#d54033]">{price !== null ? bdt(price * quantity) : "-"}</span>
          <button
            type="button"
            onClick={onBuyNow}
            className="flex h-12 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-full bg-[#89122e] px-3 text-sm font-medium text-white min-[400px]:text-[15px]"
          >
            ক্যাশ অন ডেলিভারিতে অর্ডার করুন
          </button>
        </div>
      )}
      {added && <AddedToCartModal item={added} onClose={() => setAdded(null)} />}
    </div>
  );
}

/** WhatsApp brand mark (official glyph, brand green). */
function WhatsAppLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="#25D366">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
    </svg>
  );
}

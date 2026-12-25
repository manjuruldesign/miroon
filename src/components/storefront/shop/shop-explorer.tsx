"use client";

import Image from "next/image";
import { Checkbox } from "@/components/ui/checkbox";
import { XClose } from "@/components/ui/x-close";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowDown2, ArrowLeft2, ArrowRight2, Bag, Filter, Heart} from "@/lib/iconsax";
import { CATEGORY_LABEL, MOMENTS, MOMENT_LABEL, type Moment, type ShopProduct } from "@/lib/storefront/shop-catalog";
import { isViewerSignedIn, toggleWishlist, useBag } from "@/components/storefront/bag-store";

const PAGE_SIZE = 12;
const bdt = (n: number) => `৳${n.toLocaleString("en-US")}`;

type SortKey = "featured" | "newest" | "price-asc" | "price-desc" | "name";
/** Filter and sort controls are in English (Dec 2026); the rest of the storefront stays Bangla. */
const FILTER_CATEGORY_LABEL: Record<string, string> = { panjabi: "Panjabi", watches: "Watches", attar: "Attar", "gift-box": "Gift box" };
const FILTER_MOMENT_LABEL: Record<string, string> = { jumuah: "Jumuah", eid: "Eid", wedding: "Wedding & nikah", gifting: "Gifting", everyday: "Everyday" };

const SORTS: { key: SortKey; label: string }[] = [
  { key: "featured", label: "Featured" },
  { key: "newest", label: "Newest" },
  { key: "price-asc", label: "Price: low to high" },
  { key: "price-desc", label: "Price: high to low" },
  { key: "name", label: "Name: A to Z" },
];

type Offer = "sale" | "bundles" | "gift";
const OFFERS: { key: Offer; label: string; test: (p: ShopProduct) => boolean }[] = [
  { key: "sale", label: "On sale", test: (p) => p.compareAt !== null && p.price !== null && p.compareAt > p.price },
  { key: "bundles", label: "Combos", test: (p) => p.isBundle },
  { key: "gift", label: "Ready to gift", test: (p) => p.readyToGift },
];

const CATEGORY_ORDER = ["panjabi", "watches", "attar", "gift-box"];

/* ---------------------------------------------------------------- pieces */

function CheckRow({ label, count, checked, onChange }: { label: string; count: number; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex w-full cursor-pointer items-center gap-2.5 tracking-[-0.1px]">
      <Checkbox size="sm" checked={checked} onChange={onChange} />
      <span className={`min-w-0 flex-1 text-sm leading-5 ${checked ? "text-[#181b25]" : "text-[#525866]"}`}>{label}</span>
      <span className="text-xs font-medium leading-4 text-[#717784]">{count}</span>
    </label>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="flex w-full flex-col gap-3.5 border-t border-[#e1e4ea] p-5 first:border-t-0">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between text-left">
        <span className="text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25]">{title}</span>
        <ArrowDown2 size={16} variant="Linear" color="#525866" className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && children}
    </div>
  );
}

function PriceRange({
  bounds,
  value,
  onChange,
}: {
  bounds: [number, number];
  value: [number, number];
  onChange: (v: [number, number]) => void;
}) {
  const [lo, hi] = bounds;
  const span = Math.max(hi - lo, 1);
  const pct = (n: number) => ((n - lo) / span) * 100;
  const thumb =
    "pointer-events-none absolute inset-0 h-5 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#89122e] [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-[0_2px_4px_rgba(0,0,0,0.12)] [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#89122e] [&::-moz-range-thumb]:bg-white";
  const field = (label: string, v: number, set: (n: number) => void) => (
    <label className="flex h-14 min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-full border border-[#e1e4ea] px-5 font-medium tracking-[-0.1px] focus-within:border-[#89122e]">
      <span className="text-xs leading-4 text-[#717784]">{label}</span>
      <span className="flex items-center text-sm leading-5 text-[#181b25]">
        ৳
        <input
          inputMode="numeric"
          value={v.toLocaleString("en-US")}
          onChange={(e) => {
            const n = Number(e.target.value.replace(/\D/g, ""));
            if (!Number.isNaN(n)) set(n);
          }}
          className="w-full min-w-0 bg-transparent outline-none"
          aria-label={`${label} price`}
        />
      </span>
    </label>
  );
  return (
    <>
      <div className="relative h-5 w-full">
        <div className="absolute inset-x-0 top-2 h-1 rounded-[2px] bg-[#e1e4ea]" />
        <div className="absolute top-2 h-1 bg-[#89122e]" style={{ left: `${pct(value[0])}%`, right: `${100 - pct(value[1])}%` }} />
        <input
          type="range"
          min={lo}
          max={hi}
          step={50}
          value={value[0]}
          aria-label="Minimum price"
          onChange={(e) => onChange([Math.min(Number(e.target.value), value[1]), value[1]])}
          className={thumb}
        />
        <input
          type="range"
          min={lo}
          max={hi}
          step={50}
          value={value[1]}
          aria-label="Maximum price"
          onChange={(e) => onChange([value[0], Math.max(Number(e.target.value), value[0])])}
          className={thumb}
        />
      </div>
      <div className="flex w-full gap-3">
        {field("Min", value[0], (n) => onChange([Math.min(n, value[1]), value[1]]))}
        {field("Max", value[1], (n) => onChange([value[0], Math.max(n, value[0])]))}
      </div>
    </>
  );
}

function ProductTile({ p }: { p: ShopProduct }) {
  const router = useRouter();
  const { wishlist } = useBag();
  const liked = wishlist.some((w) => w.slug === p.slug);
  const onSale = p.compareAt !== null && p.price !== null && p.compareAt > p.price;
  const off = onSale ? Math.round((1 - p.price! / p.compareAt!) * 100) : 0;
  const href = `/product/${p.slug}`;

  function like() {
    if (!isViewerSignedIn()) return router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
    toggleWishlist({ slug: p.slug, name: p.name, price: p.price, compareAt: p.compareAt, image: p.image });
  }

  return (
    <li className="flex min-w-0 flex-col gap-3">
      <div className="relative aspect-[304/384] w-full overflow-hidden rounded-[20px] bg-[#f9f9f9]">
        <Link href={href} aria-label={p.name} className="group absolute inset-0">
          {p.image ? (
            <Image src={p.image} alt={p.name} fill sizes="(min-width:1024px) 304px, 50vw" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" />
          ) : (
            <span className="flex size-full items-center justify-center text-[#cacfd8]">
              <Bag size={56} variant="Linear" />
            </span>
          )}
        </Link>
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3">
          {onSale ? <span className="flex h-7 items-center rounded-full bg-[#89122e] px-3 text-sm font-medium text-white">{off}% off</span> : <span />}
          <button
            type="button"
            onClick={like}
            aria-pressed={liked}
            aria-label={liked ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`}
            className="pointer-events-auto flex size-10 items-center justify-center rounded-full border border-[#e4e3e5] bg-white text-[#0c0a20] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.1)] transition-colors hover:text-[#89122e]"
          >
            <Heart size={20} variant={liked ? "Bold" : "Linear"} color={liked ? "#89122e" : "currentColor"} />
          </button>
        </div>
        {!p.inStock && (
          <span className="absolute bottom-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-[#525866]">স্টকে নেই</span>
        )}
      </div>
      <div className="flex flex-col gap-1 font-medium tracking-[-0.1px]">
        <Link href={href} className="truncate text-sm leading-5 text-[#181b25] hover:text-[#750d2e]">
          {p.name}
        </Link>
        <p className="flex items-center gap-2 whitespace-nowrap">
          <span className="text-sm leading-5 text-[#d54033]">{p.price !== null ? bdt(p.price) : "-"}</span>
          {onSale && <s className="text-xs leading-4 text-[#99a0ae]">{bdt(p.compareAt!)}</s>}
        </p>
      </div>
    </li>
  );
}

function BundlesPromo({ onShop }: { onShop: () => void }) {
  return (
    <li className="relative flex min-h-[360px] flex-col justify-between overflow-hidden rounded-[20px] bg-[#50052c] p-6 sm:col-span-2 lg:col-span-1">
      <Image src="/home/gift-box-banner.jpg" alt="" fill sizes="336px" className="object-cover opacity-90" />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[rgba(64,3,41,0.15)] to-[rgba(64,3,41,0.92)]" />
      <span className="relative w-fit rounded-full border border-white/30 bg-white/15 px-2.5 py-1 text-xs font-medium leading-4 text-white">
        গিফট বক্স ও কম্বো
      </span>
      <div className="relative flex flex-col gap-3 tracking-[-0.1px]">
        <p className="text-2xl font-medium leading-8 text-white">একসাথে নিলে কম দামে।</p>
        <p className="text-sm leading-5 text-[#f9d4cc]">জুম্মা, ঈদ আর বিয়ের উপহারের জন্য সাজানো সেট।</p>
        <button
          type="button"
          onClick={onShop}
          className="flex w-fit items-center gap-2 h-14 whitespace-nowrap rounded-full border border-[#e1e4ea] bg-white px-5 text-base font-medium leading-6 text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] transition-colors hover:bg-[#f5f7fa]"
        >
          কম্বো দেখুন
          <ArrowRight2 data-motion="slide" size={20} variant="Linear" color="currentColor" />
        </button>
      </div>
    </li>
  );
}

function pageList(page: number, total: number): (number | "…")[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, 2, 3, page - 1, page, page + 1, total].filter((n) => n >= 1 && n <= total));
  const sorted = [...set].sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

/* ---------------------------------------------------------------- main */

export function ShopExplorer({
  catalog,
  title,
  subtitle,
  initial,
}: {
  catalog: ShopProduct[];
  title: string;
  subtitle?: string;
  initial: { q?: string; category?: string; moment?: string; sort?: string; page?: number; offer?: string };
}) {
  const q = (initial.q ?? "").trim().toLowerCase();
  const scope = useMemo(
    () =>
      q
        ? catalog.filter((p) =>
            [p.name, p.description, p.categoryLabel ?? ""].some((s) => s.toLowerCase().includes(q))
          )
        : catalog,
    [catalog, q]
  );

  const bounds = useMemo<[number, number]>(() => {
    const prices = catalog.map((p) => p.price).filter((n): n is number => n !== null);
    if (!prices.length) return [0, 0];
    return [Math.floor(Math.min(...prices) / 50) * 50, Math.ceil(Math.max(...prices) / 50) * 50];
  }, [catalog]);

  const [cats, setCats] = useState<Set<string>>(new Set(initial.category ? [initial.category] : []));
  const [price, setPrice] = useState<[number, number]>(bounds);
  const [moments, setMoments] = useState<Set<Moment>>(
    new Set(MOMENTS.filter((m) => m === initial.moment?.toLowerCase()))
  );
  const [offers, setOffers] = useState<Set<Offer>>(new Set(OFFERS.filter((o) => o.key === initial.offer).map((o) => o.key)));
  const [stock, setStock] = useState<Set<"in" | "out">>(new Set());
  const [sort, setSort] = useState<SortKey>(SORTS.some((s) => s.key === initial.sort) ? (initial.sort as SortKey) : "featured");
  const [page, setPage] = useState(Math.max(1, initial.page ?? 1));
  const [sortOpen, setSortOpen] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const sortRef = useRef<HTMLDivElement>(null);

  const toggle = <T,>(set: Set<T>, v: T, apply: (s: Set<T>) => void) => {
    const next = new Set(set);
    if (next.has(v)) next.delete(v);
    else next.add(v);
    apply(next);
    setPage(1);
  };

  const priceActive = price[0] !== bounds[0] || price[1] !== bounds[1];
  const activeCount = cats.size + moments.size + offers.size + stock.size + (priceActive ? 1 : 0);

  function clearAll() {
    setCats(new Set());
    setPrice(bounds);
    setMoments(new Set());
    setOffers(new Set());
    setStock(new Set());
    setPage(1);
  }

  const results = useMemo(() => {
    let list = scope.filter((p) => {
      if (cats.size && !(p.categorySlug && cats.has(p.categorySlug))) return false;
      if (priceActive && p.price !== null && (p.price < price[0] || p.price > price[1])) return false;
      if (moments.size && !p.moments.some((m) => moments.has(m))) return false;
      for (const o of OFFERS) if (offers.has(o.key) && !o.test(p)) return false;
      if (stock.size && !((stock.has("in") && p.inStock) || (stock.has("out") && !p.inStock))) return false;
      return true;
    });
    const byPrice = (a: ShopProduct, b: ShopProduct) => (a.price ?? 0) - (b.price ?? 0);
    if (sort === "price-asc") list = [...list].sort(byPrice);
    if (sort === "price-desc") list = [...list].sort((a, b) => byPrice(b, a));
    if (sort === "name") list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "newest") list = [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return list;
  }, [scope, cats, price, priceActive, moments, offers, stock, sort]);

  // The bundles promo takes one slot on page 1, so page 1 holds one product fewer.
  const promoOn = results.length >= 5 && !offers.has("bundles");
  const first = promoOn ? PAGE_SIZE - 1 : PAGE_SIZE;
  const pages = results.length <= first ? 1 : 1 + Math.ceil((results.length - first) / PAGE_SIZE);
  const current = Math.min(page, pages);
  const start = current === 1 ? 0 : first + (current - 2) * PAGE_SIZE;
  const shown = results.slice(start, current === 1 ? first : start + PAGE_SIZE);
  const showPromo = current === 1 && promoOn;

  // Keep the URL shareable without re-rendering on the server.
  useEffect(() => {
    const sp = new URLSearchParams();
    if (initial.q) sp.set("q", initial.q);
    if (cats.size === 1) sp.set("category", [...cats][0]);
    if (moments.size === 1) sp.set("moment", [...moments][0]);
    if (offers.size === 1) sp.set("offer", [...offers][0]);
    if (sort !== "featured") sp.set("sort", sort);
    if (current > 1) sp.set("page", String(current));
    const qs = sp.toString();
    const path = window.location.pathname;
    window.history.replaceState(null, "", qs ? `${path}?${qs}` : path);
  }, [initial.q, cats, moments, offers, sort, current]);

  useEffect(() => {
    if (!sortOpen) return;
    const close = (e: MouseEvent) => !sortRef.current?.contains(e.target as Node) && setSortOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [sortOpen]);

  useEffect(() => {
    document.body.style.overflow = drawer ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [drawer]);

  function go(n: number) {
    setPage(n);
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const count = (test: (p: ShopProduct) => boolean) => scope.filter(test).length;
  const categoryOptions = CATEGORY_ORDER.map((slug) => ({ slug, label: FILTER_CATEGORY_LABEL[slug] ?? CATEGORY_LABEL[slug], n: count((p) => p.categorySlug === slug) })).filter(
    (c) => c.n > 0
  );
  const outCount = count((p) => !p.inStock);

  const filters = (
    <>
      <Group title="Category">
        {categoryOptions.map((c) => (
          <CheckRow key={c.slug} label={c.label} count={c.n} checked={cats.has(c.slug)} onChange={() => toggle(cats, c.slug, setCats)} />
        ))}
      </Group>
      {bounds[1] > bounds[0] && (
        <Group title="Price">
          <PriceRange
            bounds={bounds}
            value={price}
            onChange={(v) => {
              setPrice([Math.max(bounds[0], v[0]), Math.min(bounds[1], v[1])]);
              setPage(1);
            }}
          />
        </Group>
      )}
      <Group title="Occasion">
        <div className="flex flex-wrap gap-2">
          {MOMENTS.map((m) => {
            const on = moments.has(m);
            return (
              <button
                key={m}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(moments, m, setMoments)}
                className={`rounded-full border px-3 py-1.5 text-sm leading-5 tracking-[-0.1px] transition-colors ${
                  on ? "border-[#89122e] bg-[#fdf1f4] font-medium text-[#750d2e]" : "border-[#e1e4ea] text-[#525866] hover:border-[#cacfd8]"
                }`}
              >
                {FILTER_MOMENT_LABEL[m] ?? MOMENT_LABEL[m]}
              </button>
            );
          })}
        </div>
      </Group>
      <Group title="Offers">
        {OFFERS.map((o) => (
          <CheckRow key={o.key} label={o.label} count={count(o.test)} checked={offers.has(o.key)} onChange={() => toggle(offers, o.key, setOffers)} />
        ))}
      </Group>
      <Group title="Availability">
        <CheckRow label="In stock" count={count((p) => p.inStock)} checked={stock.has("in")} onChange={() => toggle(stock, "in", setStock)} />
        {outCount > 0 && <CheckRow label="Out of stock" count={outCount} checked={stock.has("out")} onChange={() => toggle(stock, "out", setStock)} />}
      </Group>
    </>
  );

  const header = (
    <div className="flex items-center justify-between gap-2 border-b border-[#e1e4ea] bg-[#f5f7fa] px-5 py-3 font-medium tracking-[-0.1px]">
      <span className="text-lg leading-7 text-[#181b25]">Filters</span>
      <button type="button" onClick={clearAll} disabled={activeCount === 0} className="text-sm leading-5 text-[#750d2e] hover:underline disabled:text-[#99a0ae] disabled:no-underline">
        Clear all
      </button>
    </div>
  );

  return (
    <div ref={top} className="flex w-full scroll-mt-28 flex-col gap-10">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1.5">
          <h1 className="text-2xl font-medium leading-[1.2] tracking-[-0.28px] text-[#0c0a20] md:text-[28px]">{title}</h1>
          <p className="text-base leading-6 tracking-[-0.1px] text-[#525866]">
            {subtitle ??
              (q
                ? `${results.length} ${results.length === 1 ? "piece matches" : "pieces match"} your search.`
                : `${results.length} thoughtfully chosen ${results.length === 1 ? "piece" : "pieces"}: books, attar, wear, watches, food and gifts.`)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawer(true)}
            className="flex items-center gap-2 h-14 whitespace-nowrap rounded-full border border-[#e1e4ea] px-5 text-sm font-medium leading-5 text-[#181b25] lg:hidden"
          >
            <Filter size={16} variant="Linear" color="currentColor" />
            Filters{activeCount > 0 && ` (${activeCount})`}
          </button>
          <div ref={sortRef} className="relative">
            <button
              type="button"
              onClick={() => setSortOpen((o) => !o)}
              aria-haspopup="listbox"
              aria-expanded={sortOpen}
              className="flex items-center gap-2 h-14 whitespace-nowrap rounded-full border border-[#e1e4ea] pl-5 pr-4 text-sm leading-5 tracking-[-0.1px] transition-colors hover:border-[#cacfd8]"
            >
              <span className="text-[#717784]">Sort by:</span>
              <span className="font-medium text-[#181b25]">{SORTS.find((s) => s.key === sort)!.label}</span>
              <ArrowDown2 size={16} variant="Linear" color="#525866" className={`transition-transform ${sortOpen ? "rotate-180" : ""}`} />
            </button>
            {sortOpen && (
              <ul role="listbox" aria-label="Sort products" className="absolute right-0 top-[calc(100%+6px)] z-30 w-56 overflow-hidden rounded-2xl border border-[#e1e4ea] bg-white p-1 shadow-[0px_16px_40px_-8px_rgba(88,92,95,0.2)]">
                {SORTS.map((s) => (
                  <li key={s.key}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={s.key === sort}
                      onClick={() => {
                        setSort(s.key);
                        setSortOpen(false);
                        setPage(1);
                      }}
                      className={`w-full rounded-xl px-3 py-2.5 text-left text-sm leading-5 ${
                        s.key === sort ? "bg-[#fdf1f4] font-medium text-[#750d2e]" : "text-[#525866] hover:bg-[#f5f7fa]"
                      }`}
                    >
                      {s.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      <div className="flex w-full items-start gap-10">
        <aside aria-label="Filters" className="sticky top-24 hidden w-[280px] shrink-0 overflow-hidden rounded-[20px] border border-[#e1e4ea] bg-white shadow-[0px_2px_4px_0px_rgba(27,28,29,0.04)] lg:block">
          {header}
          {filters}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col gap-6">
          {shown.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-[20px] border border-dashed border-[#e1e4ea] px-6 py-20 text-center">
              <p className="text-xl font-medium leading-[30px] text-[#181b25]">এই ফিল্টারে কোনো পণ্য নেই</p>
              <p className="max-w-[360px] text-sm leading-5 text-[#717784]">একটা ফিল্টার সরিয়ে দেখুন, অথবা অন্যভাবে খুঁজুন।</p>
              {activeCount > 0 && (
                <button type="button" onClick={clearAll} className="mt-2 h-14 whitespace-nowrap rounded-full bg-[#89122e] px-6 text-sm font-medium text-white hover:bg-[#750d2e]">
                  সব ফিল্টার মুছুন
                </button>
              )}
            </div>
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-3">
              {shown.map((p, i) => (
                <FragmentWithPromo key={p.id} index={i} showPromo={showPromo} onShop={() => {
                  setOffers(new Set(["bundles"]));
                  setPage(1);
                }}>
                  <ProductTile p={p} />
                </FragmentWithPromo>
              ))}
            </ul>
          )}

          {pages > 1 && (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3 border-t border-[#f2f5f8] pt-6">
              <button
                type="button"
                disabled={current === 1}
                onClick={() => go(current - 1)}
                className="flex items-center gap-2 h-14 whitespace-nowrap rounded-full border border-[#e1e4ea] bg-white px-5 text-base font-medium leading-6 text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] disabled:opacity-40"
              >
                <ArrowLeft2 size={20} variant="Linear" color="currentColor" className="sm:hidden" />
                <span className="hidden sm:inline">আগের</span>
              </button>
              <ol className="flex items-center gap-1.5">
                {pageList(current, pages).map((n, i) =>
                  n === "…" ? (
                    <li key={`gap-${i}`} className="flex size-10 items-center justify-center text-sm font-medium text-[#525866]">…</li>
                  ) : (
                    <li key={n}>
                      <button
                        type="button"
                        onClick={() => go(n)}
                        aria-current={n === current ? "page" : undefined}
                        className={`flex size-10 items-center justify-center rounded-full text-sm font-medium leading-5 transition-colors ${
                          n === current ? "bg-[#89122e] text-white" : "text-[#525866] hover:bg-[#f5f7fa]"
                        }`}
                      >
                        {n}
                      </button>
                    </li>
                  )
                )}
              </ol>
              <button
                type="button"
                disabled={current === pages}
                onClick={() => go(current + 1)}
                className="flex items-center gap-2 h-14 whitespace-nowrap rounded-full border border-[#e1e4ea] bg-white px-5 text-base font-medium leading-6 text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] disabled:opacity-40"
              >
                <span className="hidden sm:inline">পরের</span>
                <ArrowRight2 data-motion="slide" size={20} variant="Linear" color="currentColor" />
              </button>
            </nav>
          )}
        </div>
      </div>

      {/* Mobile filter drawer */}
      {drawer && (
        <div className="fixed inset-0 z-[70] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <button type="button" aria-label="Close filters" onClick={() => setDrawer(false)} className="absolute inset-0 bg-[#0c0a20]/40" />
          <div className="absolute inset-y-0 right-0 flex w-[min(360px,92vw)] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#e1e4ea] px-5 py-3">
              <span className="text-lg font-medium leading-7 text-[#181b25]">Filters</span>
              <XClose label="Close filters" onClick={() => setDrawer(false)} />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">{filters}</div>
            <div className="flex gap-2.5 border-t border-[#e1e4ea] p-4">
              <button type="button" onClick={clearAll} className="h-14 whitespace-nowrap flex-1 rounded-full border border-[#e1e4ea] px-4 text-sm font-medium text-[#181b25]">
                Clear all
              </button>
              <button type="button" onClick={() => setDrawer(false)} className="h-14 whitespace-nowrap flex-1 rounded-full bg-[#89122e] px-4 text-sm font-medium text-white">
                Show {results.length} {results.length === 1 ? "result" : "results"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Puts the bundles promo in the sixth slot of the first page (Figma row 2, column 3). */
function FragmentWithPromo({ index, showPromo, onShop, children }: { index: number; showPromo: boolean; onShop: () => void; children: ReactNode }) {
  return (
    <>
      {showPromo && index === 5 && <BundlesPromo onShop={onShop} />}
      {children}
    </>
  );
}

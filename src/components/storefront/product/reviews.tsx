"use client";

import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import Image from "next/image";
import { UserAvatar } from "../user-avatar";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowDown2, Box, Clock, CloseCircle, Export, Money, SearchNormal1, ShieldTick, Star1, TickCircle, Truck } from "@/lib/iconsax";
import { createClient } from "@/lib/supabase/client";
import { REVIEW_DETAILS, reviewSourceNote, type DetailKey, type Review, type ReviewSummary } from "@/lib/storefront/reviews";
import { getReviewerContext, submitReview } from "@/lib/storefront/review-actions";
import { btnPrimary, btnSecondary, CloseButton, Dialog, StarPath, Stars } from "./shared";

const DETAIL_ICON = { clock: Clock, star: Star1, box: Box, money: Money, truck: Truck } as const;
const SCALE_WORD = ["", "খারাপ", "মোটামুটি", "ঠিক আছে", "খুব ভালো", "চমৎকার"];

export type ReviewProduct = {
  slug: string;
  name: string;
  image: string | null;
  categoryLabel: string;
  detailKeys: DetailKey[];
  variants: string[];
};

/* ---------------------------------------------------------------- summary */

function Laurel({ flip }: { flip?: boolean }) {
  return (
    <svg width="44" height="108" viewBox="0 0 44 108" aria-hidden style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M34 104C14 88 6 62 12 6" fill="none" stroke="#cfa133" strokeWidth="2.5" strokeLinecap="round" />
      {[14, 28, 42, 56, 70, 84].map((y, i) => (
        <g key={y} fill="#cfa133">
          <ellipse cx={i < 3 ? 6 : 8 + i} cy={y} rx="4.5" ry="9" transform={`rotate(-35 ${i < 3 ? 6 : 8 + i} ${y})`} />
          <ellipse cx={i < 3 ? 19 : 21 + i} cy={y + 4} rx="4.5" ry="9" transform={`rotate(35 ${i < 3 ? 19 : 21 + i} ${y + 4})`} />
        </g>
      ))}
    </svg>
  );
}

function Summary({ summary, product, onWrite }: { summary: ReviewSummary; product: ReviewProduct; onWrite: () => void }) {
  const max = Math.max(1, ...Object.values(summary.distribution));
  const favourite = summary.count >= 10 && summary.average >= 4.5;
  const details = product.detailKeys.filter((k) => summary.details[k] !== undefined);

  return (
    <div className="flex w-full shrink-0 flex-col gap-8 rounded-3xl border border-[#e1e4ea] bg-white px-6 pb-6 pt-8 lg:w-[480px]">
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex items-center gap-2">
          <Laurel />
          <span className="text-[72px] font-medium leading-[84px] tracking-[-0.1px] text-[#181b25]">
            {summary.count ? summary.average.toFixed(1) : "–"}
          </span>
          <Laurel flip />
        </div>
        <p className="text-xl font-medium leading-[30px] tracking-[-0.1px] text-[#181b25]">
          {summary.count === 0 ? "এখনো কোনো রিভিউ নেই" : favourite ? "গ্রাহকদের পছন্দের" : `${summary.count}টি রিভিউ`}
        </p>
        <p className="text-base leading-6 tracking-[-0.1px] text-[#525866]">
          {summary.count === 0 ? (
            "কিনেছেন? কেমন লাগল জানান, আপনার রিভিউ অন্যদের বাছাই করতে সাহায্য করবে।"
          ) : favourite ? (
            <>
              গ্রাহকদের রেটিং অনুযায়ী MIROON-এর <span className="font-medium text-[#181b25]">সবচেয়ে ভালো রেটিং পাওয়া</span> {product.categoryLabel}-এর একটি।
            </>
          ) : (
            "MIROON গ্রাহকদের রেটিং ও রিভিউ।"
          )}
        </p>
      </div>

      {summary.count > 0 && (
        <>
          <div className="h-px w-full bg-[#e1e4ea]" />
          <div className="flex flex-col gap-2.5">
            <p className="text-lg font-medium leading-7 tracking-[-0.1px] text-[#181b25]">সার্বিক রেটিং</p>
            {([5, 4, 3, 2, 1] as const).map((n) => (
              <div key={n} className="flex items-center gap-3 font-medium tracking-[-0.1px]">
                <span className="w-2.5 text-sm leading-5 text-[#525866]">{n}</span>
                <span className="h-1 flex-1 overflow-hidden rounded-[2px] bg-[#e1e4ea]">
                  <span className="block h-1 rounded-[2px] bg-[#181b25]" style={{ width: `${(summary.distribution[n] / max) * 100}%` }} />
                </span>
                <span className="w-7 text-right text-xs leading-4 text-[#717784]">{summary.distribution[n]}</span>
              </div>
            ))}
          </div>
          {details.length > 0 && (
            <ul className="flex flex-col">
              {details.map((k, i) => {
                const d = REVIEW_DETAILS.find((x) => x.key === k)!;
                const Icon = DETAIL_ICON[d.icon];
                return (
                  <li key={k} className={`flex items-center gap-3.5 py-3.5 text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25] ${i ? "border-t border-[#f2f5f8]" : ""}`}>
                    <Icon size={22} variant="Linear" color="#181b25" />
                    <span className="flex-1">{d.label}</span>
                    <span>{summary.details[k]!.toFixed(1)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <button type="button" onClick={onWrite} className={btnSecondary}>
        রিভিউ লিখুন
      </button>
    </div>
  );
}

/* ---------------------------------------------------------------- list */

type Filter = "all" | "photos" | "five" | "verified";
type Sort = "recent" | "highest" | "lowest" | "helpful";

function ReviewItem({ r }: { r: Review }) {
  const [voted, setVoted] = useState<"yes" | "no" | null>(null);
  return (
    <li className="flex flex-col gap-3.5 border-t border-[#f2f5f8] py-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <UserAvatar size={40} />
          <div className="flex min-w-0 flex-col gap-0.5 font-medium tracking-[-0.1px]">
            <p className="flex flex-wrap items-center gap-2">
              <span className="text-sm leading-5 text-[#181b25]">{r.name}</span>
              {r.verified && <span className="rounded-full bg-[#ebf8cc] px-2 py-0.5 text-xs leading-4 text-[#1d4b03]">যাচাই করা ক্রেতা</span>}
              {reviewSourceNote(r.source) && (
                <span className="rounded-full bg-[#f2f5f8] px-2 py-0.5 text-xs leading-4 text-[#525866]">{reviewSourceNote(r.source)}</span>
              )}
            </p>
            {(r.location || r.variant) && (
              <p className="text-xs leading-4 text-[#717784]">{[r.location, r.variant && `Size ${r.variant}`].filter(Boolean).join(" · ")}</p>
            )}
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Stars value={r.rating} />
          <span className="text-xs font-medium leading-4 text-[#717784]">
            {new Date(r.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
          </span>
        </div>
      </div>
      <p className="text-base font-medium leading-6 tracking-[-0.1px] text-[#181b25]">{r.title}</p>
      <p className="whitespace-pre-line text-sm leading-5 tracking-[-0.1px] text-[#525866]">{r.body}</p>
      {r.photos.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {r.photos.map((src) => (
            <a key={src} href={src} target="_blank" rel="noreferrer" className="relative size-[72px] overflow-hidden rounded-[10px] bg-[#f2f5f8]">
              <Image src={src} alt="Customer photo" fill sizes="72px" className="object-cover" unoptimized />
            </a>
          ))}
        </div>
      )}
      <div className="flex items-center gap-4 text-xs font-medium leading-4 text-[#717784]">
        {voted ? (
          <span>মতামতের জন্য ধন্যবাদ</span>
        ) : (
          <>
            <span>কাজে লেগেছে?</span>
            <button type="button" onClick={() => setVoted("yes")} className="rounded-full border border-[#e1e4ea] px-2.5 py-1 text-[#525866] hover:border-[#cacfd8]">
              Yes{r.helpful > 0 && ` (${r.helpful})`}
            </button>
            <button type="button" onClick={() => setVoted("no")} className="rounded-full border border-[#e1e4ea] px-2.5 py-1 text-[#525866] hover:border-[#cacfd8]">
              No
            </button>
          </>
        )}
      </div>
    </li>
  );
}

function ReviewList({ reviews }: { reviews: Review[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(3);
  const [sortOpen, setSortOpen] = useState(false);

  const list = useMemo(() => {
    let l = reviews.filter((r) => {
      if (filter === "photos" && !r.photos.length) return false;
      if (filter === "five" && r.rating !== 5) return false;
      if (filter === "verified" && !r.verified) return false;
      if (q && !`${r.title} ${r.body}`.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
    if (sort === "highest") l = [...l].sort((a, b) => b.rating - a.rating);
    if (sort === "lowest") l = [...l].sort((a, b) => a.rating - b.rating);
    if (sort === "helpful") l = [...l].sort((a, b) => b.helpful - a.helpful);
    return l;
  }, [reviews, filter, sort, q]);

  const sorts: { key: Sort; label: string }[] = [
    { key: "recent", label: "সাম্প্রতিক" },
    { key: "highest", label: "সর্বোচ্চ রেটিং" },
    { key: "lowest", label: "সর্বনিম্ন রেটিং" },
    { key: "helpful", label: "সবচেয়ে কাজের" },
  ];
  const chips: { key: Filter; label: string }[] = [
    { key: "all", label: "সব" },
    { key: "photos", label: "ছবিসহ" },
    { key: "five", label: "৫ স্টার" },
    { key: "verified", label: "যাচাই করা ক্রেতা" },
  ];

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1 font-medium tracking-[-0.1px]">
          <h3 className="text-[30px] leading-[38px] text-[#181b25]">
            {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
          </h3>
          <Link href="/faqs#faq-reviews" className="text-sm leading-5 text-[#525866] underline underline-offset-2">
            রিভিউ কীভাবে কাজ করে
          </Link>
        </div>
        <label className="flex h-14 w-full items-center gap-2.5 rounded-full border border-[#e1e4ea] px-5 focus-within:border-[#89122e] sm:w-[320px]">
          <SearchNormal1 size={18} variant="Linear" color="#717784" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setShown(3);
            }}
            placeholder="রিভিউ খুঁজুন"
            className="min-w-0 flex-1 bg-transparent text-sm leading-5 text-[#181b25] outline-none placeholder:text-[#717784]"
          />
        </label>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <button
              key={c.key}
              type="button"
              aria-pressed={filter === c.key}
              onClick={() => {
                setFilter(c.key);
                setShown(3);
              }}
              className={`rounded-full px-3.5 py-[7px] text-sm font-medium leading-5 tracking-[-0.1px] ${
                filter === c.key ? "bg-[#89122e] text-white" : "border border-[#e1e4ea] text-[#181b25] hover:border-[#cacfd8]"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="relative">
          <button type="button" onClick={() => setSortOpen((o) => !o)} className="flex items-center gap-1.5 text-sm leading-5 tracking-[-0.1px]">
            <span className="text-[#717784]">সাজান:</span>
            <span className="font-medium text-[#181b25]">{sorts.find((s) => s.key === sort)!.label}</span>
            <ArrowDown2 size={16} variant="Linear" color="#525866" />
          </button>
          {sortOpen && (
            <ul className="absolute right-0 top-[calc(100%+6px)] z-20 w-48 rounded-2xl border border-[#e1e4ea] bg-white p-1 shadow-[0px_16px_40px_-8px_rgba(88,92,95,0.2)]">
              {sorts.map((s) => (
                <li key={s.key}>
                  <button
                    type="button"
                    onClick={() => {
                      setSort(s.key);
                      setSortOpen(false);
                    }}
                    className={`w-full rounded-xl px-3 py-2 text-left text-sm ${s.key === sort ? "bg-[#fdf1f4] font-medium text-[#750d2e]" : "text-[#525866] hover:bg-[#f5f7fa]"}`}
                  >
                    {s.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {list.length === 0 ? (
        <p className="border-t border-[#f2f5f8] py-10 text-center text-sm text-[#717784]">কোনো রিভিউ মেলেনি। অন্য ফিল্টার দেখুন।</p>
      ) : (
        <ul className="flex flex-col">
          {list.slice(0, shown).map((r) => (
            <ReviewItem key={r.id} r={r} />
          ))}
        </ul>
      )}
      {list.length > shown && (
        <button type="button" onClick={() => setShown((n) => n + 5)} className={`${btnSecondary} !flex-none w-fit !px-4 !py-3`}>
          আরও রিভিউ দেখুন
        </button>
      )}
    </div>
  );
}

/** Reviews tab (Figma 4455:22349). Shows approved reviews only. */
export function ReviewsPanel({ product, reviews, summary }: { product: ReviewProduct; reviews: Review[]; summary: ReviewSummary }) {
  const [writing, setWriting] = useState(false);
  // No reviews yet: no zero score or empty list — just a quiet invitation,
  // so genuine reviews can still come in.
  if (reviews.length === 0) {
    return (
      <div role="tabpanel" className="flex flex-col items-start justify-between gap-4 rounded-3xl bg-[#f5f7fa] px-6 py-6 md:flex-row md:items-center md:px-8">
        <div className="flex flex-col gap-1 tracking-[-0.1px]">
          <p className="text-lg font-medium leading-7 text-[#181b25]">Bought {product.name}?</p>
          <p className="text-sm leading-5 text-[#525866]">কেমন লাগল জানান, আপনার রিভিউ অন্যদের বাছাই করতে সাহায্য করবে।</p>
        </div>
        <button type="button" onClick={() => setWriting(true)} className={`${btnSecondary} !flex-none !px-6 !py-3`}>
          রিভিউ লিখুন
        </button>
        {writing && <WriteReview product={product} onClose={() => setWriting(false)} />}
      </div>
    );
  }

  return (
    <div role="tabpanel" className="flex flex-col gap-10 lg:flex-row lg:items-start lg:gap-20">
      <Summary summary={summary} product={product} onWrite={() => setWriting(true)} />
      <ReviewList reviews={reviews} />
      {writing && <WriteReview product={product} onClose={() => setWriting(false)} />}
    </div>
  );
}

/* ---------------------------------------------------------------- write */

type Upload = { id: string; name: string; size: number; preview: string; path: string | null; state: "uploading" | "done" | "error" };

function WriteReview({ product, onClose }: { product: ReviewProduct; onClose: () => void }) {
  const router = useRouter();
  const [ctx, setCtx] = useState<Awaited<ReturnType<typeof getReviewerContext>> | null>(null);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [details, setDetails] = useState<Partial<Record<DetailKey, number>>>({});
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [cover, setCover] = useState(0);
  const [showName, setShowName] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    getReviewerContext(product.slug).then((c) => {
      if (!live) return;
      if (!c.signedIn) router.push(`/login?next=${encodeURIComponent(`/product/${product.slug}#product-info`)}`);
      else setCtx(c);
    });
    return () => {
      live = false;
    };
  }, [product.slug, router]);

  async function addFiles(files: FileList | null) {
    if (!files) return;
    const supabase = createClient();
    const { data } = await supabase.auth.getUser();
    const uid = data.user?.id;
    if (!uid) return;
    const room = 5 - uploads.length;
    for (const f of Array.from(files).slice(0, room)) {
      if (!["image/jpeg", "image/png"].includes(f.type) || f.size > 10 * 1024 * 1024) {
        setError("ছবি JPG বা PNG হতে হবে, প্রতিটি সর্বোচ্চ 10 MB");
        continue;
      }
      const id = crypto.randomUUID();
      const ext = f.type === "image/png" ? "png" : "jpg";
      const key = `${uid}/${id}.${ext}`;
      setUploads((u) => [...u, { id, name: f.name, size: f.size, preview: URL.createObjectURL(f), path: null, state: "uploading" }]);
      supabase.storage
        .from("review-photos")
        .upload(key, f, { contentType: f.type })
        .then(({ error: e }) =>
          setUploads((u) => u.map((x) => (x.id === id ? { ...x, state: e ? "error" : "done", path: e ? null : `review-photos/${key}` } : x)))
        );
    }
  }

  function removeUpload(id: string) {
    const u = uploads.find((x) => x.id === id);
    if (u?.path) createClient().storage.from("review-photos").remove([u.path.replace("review-photos/", "")]);
    setUploads((list) => list.filter((x) => x.id !== id));
    setCover(0);
  }

  const busy = uploads.some((u) => u.state === "uploading");
  const canSubmit = rating > 0 && title.trim().length >= 3 && body.trim().length >= 10 && !busy && !pending;

  function submit() {
    setError(null);
    const ordered = [uploads[cover], ...uploads.filter((_, i) => i !== cover)].filter(Boolean);
    start(async () => {
      const res = await submitReview({
        slug: product.slug,
        rating,
        details,
        title: title.trim(),
        body: body.trim(),
        photos: ordered.map((u) => u!.path).filter((p): p is string => !!p),
        displayName: showName && ctx ? ctx.displayName : "MIROON customer",
        variant: product.variants.length === 1 ? product.variants[0] : null,
      });
      if (!res.ok) setError(res.error);
      else setDone(true);
    });
  }

  if (done) {
    return (
      <Dialog open onClose={onClose} label="Review submitted" className="max-w-[480px]">
        <div className="relative flex flex-col items-center gap-3.5 bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,#fff5f0_57.75%),linear-gradient(90deg,#fff_0%,#fff_100%)] px-8 pb-6 pt-9 text-center tracking-[-0.1px]">
          <CloseButton onClick={onClose} className="absolute right-4 top-4 !bg-white" />
          <span className="flex h-24 w-[76px] items-center justify-center rounded-b-[14px] rounded-t-[38px] bg-[#89122e]">
            <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden>
              <path d="M12 2.5l2.95 5.98 6.6.96-4.78 4.65 1.13 6.57L12 17.56l-5.9 3.1 1.13-6.57L2.45 9.44l6.6-.96L12 2.5z" fill="#e7c15c" />
            </svg>
          </span>
          <h2 className="text-2xl font-medium leading-8 text-[#181b25]">রিভিউয়ের জন্য ধন্যবাদ</h2>
          <p className="text-base leading-6 text-[#525866]">
            একটু যাচাই করে সাধারণত ২৪ ঘণ্টার মধ্যে প্রকাশ করব। অন্যদের সাহায্য করার জন্য জাযাকাল্লাহু খাইরান।
          </p>
        </div>
        <div className="flex flex-col gap-3.5 overflow-y-auto p-6">
          <div className="flex flex-col gap-4 rounded-2xl border border-[#e1e4ea] p-4 tracking-[-0.1px]">
            <div className="flex items-center justify-between">
              <Stars value={rating} size={20} gap={2} />
              <span className="rounded-full bg-[#faf1c8] px-2 py-0.5 text-xs font-medium leading-4 text-[#663900]">যাচাই চলছে</span>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-base font-medium leading-6 text-[#181b25]">{title}</p>
              <p className="line-clamp-2 text-sm leading-5 text-[#525866]">{body}</p>
            </div>
            {uploads.length > 0 && (
              <div className="flex gap-2">
                {uploads.map((u) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={u.id} src={u.preview} alt="" className="size-11 rounded-lg object-cover" />
                ))}
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className={btnSecondary}>
              পণ্যে ফিরে যান
            </button>
            <Link href="/account/orders" className={btnPrimary}>
              আরেকটি পণ্যের রিভিউ দিন
            </Link>
          </div>
        </div>
      </Dialog>
    );
  }

  const shownRating = hover || rating;
  const coverUpload = uploads[cover];

  return (
    <Dialog open onClose={onClose} label="Write a review" className="max-w-[920px]">
      <div className="flex items-center gap-3 px-7 pb-5 pt-6 tracking-[-0.1px]">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h2 className="text-xl font-medium leading-[30px] text-[#181b25]">রিভিউ লিখুন</h2>
          <p className="text-sm leading-5 text-[#717784]">আপনার সৎ রিভিউ অন্য ক্রেতাদের ভালোভাবে বাছাই করতে সাহায্য করে</p>
        </div>
        <CloseButton onClick={onClose} />
      </div>
      <div className="h-px w-full bg-[#f2f5f8]" />

      {!ctx ? (
        <div className="h-[420px] animate-pulse bg-[#f5f7fa]" aria-label="Loading" />
      ) : ctx.alreadyReviewed ? (
        <div className="flex flex-col items-center gap-3 px-8 py-16 text-center">
          <p className="text-lg font-medium text-[#181b25]">এই পণ্যের রিভিউ আপনি আগেই দিয়েছেন</p>
          <p className="text-sm text-[#717784]">ধন্যবাদ! প্রতিটি পণ্যে একজন একটি রিভিউ দিতে পারেন।</p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto md:flex-row">
          {/* Left: product, photos, ratings */}
          <div className="flex w-full shrink-0 flex-col gap-3.5 bg-[#f5f7fa] p-6 md:w-[400px]">
            <div className="flex items-center gap-2.5">
              <span className="relative size-10 shrink-0 overflow-hidden rounded-[10px] bg-white">
                {product.image && <Image src={product.image} alt="" fill sizes="40px" className="object-cover" />}
              </span>
              <div className="flex min-w-0 flex-col gap-0.5 font-medium tracking-[-0.1px]">
                <p className="truncate text-sm leading-5 text-[#181b25]">{product.name}</p>
                {ctx.deliveredOn && (
                  <p className="flex items-center gap-1 text-xs leading-4 text-[#1d4b03]">
                    <ShieldTick size={12} variant="Linear" color="currentColor" />
                    Verified purchase · Delivered {ctx.deliveredOn}
                  </p>
                )}
              </div>
            </div>

            {uploads.length > 0 && (
              <div className="flex flex-col gap-2.5 rounded-2xl bg-white p-3.5">
                <div className="flex items-center justify-between tracking-[-0.1px]">
                  <span className="text-sm font-medium leading-5 text-[#181b25]">আপনার ছবি</span>
                  <span className="text-xs leading-4 text-[#717784]">
                    {uploads.length} of 5{busy && ` · ${uploads.filter((u) => u.state === "uploading").length} uploading`}
                  </span>
                </div>
                {coverUpload && (
                  <div className="relative h-[124px] overflow-hidden rounded-xl">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={coverUpload.preview} alt="" className="size-full object-cover" />
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-black/55 px-2 py-[3px] text-xs font-medium text-white">
                      {cover + 1} / {uploads.length}
                    </span>
                    {cover === 0 && <span className="absolute right-2.5 top-2.5 rounded-full bg-white px-2 py-[3px] text-xs font-medium text-[#181b25]">কভার ছবি</span>}
                    <button
                      type="button"
                      aria-label="ছবি সরান"
                      onClick={() => removeUpload(coverUpload.id)}
                      className="absolute bottom-2.5 right-2.5 flex size-7 items-center justify-center rounded-full bg-white"
                    >
                      <CloseCircle size={16} variant="Linear" color="#181b25" />
                    </button>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  {Array.from({ length: 5 }, (_, i) => {
                    const u = uploads[i];
                    if (!u)
                      return (
                        <button
                          key={i}
                          type="button"
                          aria-label="ছবি যোগ করুন"
                          onClick={() => fileRef.current?.click()}
                          className="flex size-[50px] items-center justify-center rounded-[10px] border border-dashed border-[#cacfd8] text-[#717784] hover:border-[#89122e]"
                        >
                          +
                        </button>
                      );
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setCover(i)}
                        className={`relative size-[50px] overflow-hidden rounded-[10px] ${i === cover ? "border-2 border-[#89122e]" : ""}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={u.preview} alt="" className="size-full object-cover" />
                        {u.state === "uploading" && <span className="absolute inset-0 animate-pulse bg-[rgba(15,3,10,0.55)]" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 rounded-2xl bg-white p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium leading-5 tracking-[-0.1px] text-[#181b25]">সার্বিক রেটিং</span>
                {shownRating > 0 && (
                  <span className="rounded-full bg-[#fdf1f4] px-2.5 py-[3px] text-xs font-medium leading-4 text-[#750d2e]">
                    {shownRating} · {SCALE_WORD[shownRating]}
                  </span>
                )}
              </div>
              <div className="flex gap-1.5" role="radiogroup" aria-label="সার্বিক রেটিং" onMouseLeave={() => setHover(0)}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="radio"
                    aria-checked={rating === n}
                    aria-label={`${n} স্টার`}
                    onMouseEnter={() => setHover(n)}
                    onClick={() => setRating(n)}
                    className="rounded-lg"
                  >
                    <StarPath on={n <= shownRating} />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-2.5 rounded-2xl bg-white px-3.5 pb-3.5 pt-3">
              <div className="flex items-center justify-between tracking-[-0.1px]">
                <span className="text-sm font-medium leading-5 text-[#181b25]">বিস্তারিত রেটিং দিন</span>
                <span className="text-xs leading-4 text-[#717784]">
                  {Object.keys(details).length} of {product.detailKeys.length} rated
                </span>
              </div>
              {product.detailKeys.map((k) => {
                const d = REVIEW_DETAILS.find((x) => x.key === k)!;
                const v = details[k] ?? 0;
                return (
                  <div key={k} className="flex items-center gap-2.5">
                    <div className="flex w-[118px] shrink-0 flex-col font-medium tracking-[-0.1px]">
                      <span className="text-sm leading-5 text-[#181b25]">{d.label}</span>
                      <span className="text-xs leading-4 text-[#750d2e]">{v ? SCALE_WORD[v] : " "}</span>
                    </div>
                    <div className="flex flex-1 gap-1" role="radiogroup" aria-label={d.label}>
                      {[1, 2, 3, 4, 5].map((n) => {
                        const on = n <= v;
                        const tone = on ? (v >= 4 ? "bg-[#89122e] text-white" : "border border-[#f2a39e] bg-[#fdf1f4] text-[#750d2e]") : "bg-[#f5f7fa] text-[#717784]";
                        return (
                          <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={v === n}
                            onClick={() => setDetails((s) => ({ ...s, [k]: n }))}
                            className={`flex h-8 flex-1 items-center justify-center rounded-[10px] text-sm font-medium ${tone}`}
                          >
                            {n}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: words and photos */}
          <div className="flex min-w-0 flex-1 flex-col gap-5 px-7 py-6">
            <Input label="রিভিউয়ের শিরোনাম" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="কয়েক শব্দে লিখুন" />
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium leading-5 tracking-[-0.1px] text-[#181b25]">আপনার রিভিউ</span>
              <span className="flex flex-col gap-2 rounded-xl border border-[#e1e4ea] px-4 py-3.5 focus-within:border-[1.5px] focus-within:border-[#89122e]">
                <textarea
                  value={body}
                  maxLength={1000}
                  rows={4}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="কী ভালো লাগল? কেমন অবস্থায় পৌঁছাল? কাকে কিনতে বলবেন?"
                  className="w-full resize-none bg-transparent text-base leading-6 text-[#181b25] outline-none placeholder:text-[#99a0ae]"
                />
                <span className="text-right text-xs leading-4 text-[#717784]">{body.length} / 1,000</span>
              </span>
            </label>
            <div className="flex flex-col gap-2.5">
              <div className="flex items-start justify-between tracking-[-0.1px]">
                <span className="text-sm font-medium leading-5 text-[#181b25]">ছবি যোগ করুন (ঐচ্ছিক)</span>
                <span className="text-xs leading-4 text-[#717784]">{uploads.length} of 5</span>
              </div>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  addFiles(e.dataTransfer.files);
                }}
                className="flex flex-col items-center justify-center gap-5 rounded-xl border border-dashed border-[#cacfd8] bg-white p-8 text-center"
              >
                <Export size={24} variant="Outline" color="#525866" />
                <span className="flex flex-col gap-1 tracking-[-0.1px]">
                  <span className="text-sm font-medium leading-5 text-[#0a0d14]">ক্লিক করে আপলোড করুন বা টেনে আনুন</span>
                  <span className="text-xs leading-4 text-[#717784]">JPG বা PNG · সর্বোচ্চ ৫টি ছবি, প্রতিটি 10 MB</span>
                </span>
                <button
                  type="button"
                  disabled={uploads.length >= 5}
                  onClick={() => fileRef.current?.click()}
                  className="h-14 whitespace-nowrap rounded-full border border-[#e1e4ea] bg-white px-5 text-sm font-medium text-[#181b25] shadow-[inset_0px_-2px_0px_0px_rgba(0,0,0,0.05)] disabled:opacity-40"
                >
                  ফাইল বাছুন
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png"
                  multiple
                  hidden
                  onChange={(e) => {
                    addFiles(e.target.files);
                    e.target.value = "";
                  }}
                />
              </div>
              {uploads.map((u) => (
                <div key={u.id} className="flex flex-col gap-4 rounded-xl border border-[#e1e4ea] py-4 pl-3.5 pr-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-8 shrink-0 items-end justify-start rounded-[4px] border border-[#e1e4ea] bg-white pb-1.5">
                      <span className="-ml-1.5 rounded-[4px] bg-[#a7170f] px-[3px] py-0.5 text-[11px] font-semibold uppercase leading-3 text-white">
                        {u.name.toLowerCase().endsWith(".png") ? "PNG" : "JPG"}
                      </span>
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate text-sm font-medium leading-5 text-[#181b25]">{u.name}</span>
                      <span className="flex items-center gap-1 text-xs leading-4 text-[#525866]">
                        {(u.size / 1024 / 1024).toFixed(1)} MB ·
                        {u.state === "done" ? (
                          <>
                            <TickCircle size={16} variant="Bold" color="#38c793" /> <span className="text-[#0a0d14]">সম্পন্ন</span>
                          </>
                        ) : u.state === "error" ? (
                          <span className="text-[#d54033]">আপলোড হয়নি</span>
                        ) : (
                          <span className="text-[#0a0d14]">আপলোড হচ্ছে…</span>
                        )}
                      </span>
                    </div>
                    <button type="button" aria-label={`${u.name} সরান`} onClick={() => removeUpload(u.id)} className="text-[#525866] hover:text-[#181b25]">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
                        <path d="M7 7l10 10M17 7L7 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                      </svg>
                    </button>
                  </div>
                  {u.state === "uploading" && (
                    <span className="h-1.5 w-full overflow-hidden rounded-full bg-[#e2e4e9]">
                      <span className="block h-full w-2/5 animate-pulse rounded-full bg-[#89122e]" />
                    </span>
                  )}
                </div>
              ))}
              {error && <p className="text-sm text-[#d54033]">{error}</p>}
            </div>
          </div>
        </div>
      )}

      <div className="h-px w-full bg-[#f2f5f8]" />
      <div className="flex flex-wrap items-center gap-3 px-7 py-[18px]">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-sm font-medium leading-5 tracking-[-0.1px] text-[#181b25]">
          <Checkbox checked={showName} onChange={(e) => setShowName(e.target.checked)} />
          {ctx ? `আমার নাম “${ctx.displayName}” হিসেবে দেখান` : "আমার নাম দেখান"}
        </label>
        <button type="button" onClick={onClose} className={`${btnSecondary} !flex-none !px-4 !py-3`}>
          বাতিল
        </button>
        <button type="button" onClick={submit} disabled={!canSubmit || !ctx || ctx.alreadyReviewed} className={`${btnPrimary} !flex-none !px-4 !py-3`}>
          {pending ? "পাঠানো হচ্ছে…" : "রিভিউ জমা দিন"}
        </button>
      </div>
    </Dialog>
  );
}


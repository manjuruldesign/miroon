import type { SupabaseClient } from "@supabase/supabase-js";

export const REVIEW_DETAILS = [
  { key: "longevity", label: "স্থায়িত্ব", icon: "clock" },
  { key: "scent", label: "ঘ্রাণ", icon: "star" },
  { key: "packaging", label: "প্যাকেজিং", icon: "box" },
  { key: "value", label: "দামের তুলনায় মান", icon: "money" },
  { key: "delivery", label: "ডেলিভারি", icon: "truck" },
] as const;
export type DetailKey = (typeof REVIEW_DETAILS)[number]["key"];

/** Only fragrances get "Longevity" and "Scent"; everything else rates packaging, value and delivery. */
export function detailKeysFor(categorySlug: string | null): DetailKey[] {
  return categorySlug === "attar"
    ? ["longevity", "scent", "packaging", "value", "delivery"]
    : ["packaging", "value", "delivery"];
}

export type Review = {
  id: string;
  name: string;
  location: string | null;
  variant: string | null;
  rating: number;
  title: string;
  body: string;
  photos: string[];
  verified: boolean;
  /** Where the customer shared it; "website" unless staff recorded it from elsewhere. */
  source: string;
  helpful: number;
  createdAt: string;
};

const SOURCE_LABEL: Record<string, string> = {
  whatsapp: "WhatsApp",
  facebook: "Facebook",
  instagram: "Instagram",
  phone: "a phone call",
  in_person: "in person",
  email: "email",
};
/** "Shared via WhatsApp" etc. for reviews recorded by staff; null for website reviews. */
export const reviewSourceNote = (source: string) =>
  source === "website" || !SOURCE_LABEL[source]
    ? null
    : source === "in_person"
      ? "Shared in person"
      : `Shared via ${SOURCE_LABEL[source]}`;

export type ReviewSummary = {
  count: number;
  average: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
  details: Partial<Record<DetailKey, number>>;
};

const PHOTO_BASE = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/`;
export const reviewPhotoUrl = (path: string) => (path.startsWith("http") ? path : PHOTO_BASE + path);

/** Approved reviews only — nothing is shown until staff approve it. */
export async function getProductReviews(
  supabase: SupabaseClient,
  productId: string
): Promise<{ reviews: Review[]; summary: ReviewSummary }> {
  const empty: ReviewSummary = { count: 0, average: 0, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, details: {} };
  try {
    const { data } = await supabase
      .from("product_reviews")
      .select("id, display_name, location, variant_label, rating, details, title, body, photos, verified, source, helpful_yes, created_at")
      .eq("product_id", productId)
      .eq("status", "approved")
      .order("created_at", { ascending: false });
    const rows = data ?? [];
    if (!rows.length) return { reviews: [], summary: empty };

    const distribution = { ...empty.distribution };
    const sums: Partial<Record<DetailKey, [number, number]>> = {};
    let total = 0;
    for (const r of rows) {
      distribution[r.rating as 1 | 2 | 3 | 4 | 5] += 1;
      total += r.rating;
      for (const [k, v] of Object.entries((r.details ?? {}) as Record<string, number>)) {
        const s = sums[k as DetailKey] ?? [0, 0];
        sums[k as DetailKey] = [s[0] + Number(v), s[1] + 1];
      }
    }
    const details: Partial<Record<DetailKey, number>> = {};
    for (const [k, [s, n]] of Object.entries(sums) as [DetailKey, [number, number]][]) details[k] = Math.round((s / n) * 10) / 10;

    return {
      reviews: rows.map((r) => ({
        id: r.id,
        name: r.display_name,
        location: r.location,
        variant: r.variant_label,
        rating: r.rating,
        title: r.title,
        body: r.body,
        photos: (r.photos ?? []).map(reviewPhotoUrl),
        verified: r.verified,
        source: r.source ?? "website",
        helpful: r.helpful_yes,
        createdAt: r.created_at,
      })),
      summary: { count: rows.length, average: Math.round((total / rows.length) * 10) / 10, distribution, details },
    };
  } catch {
    return { reviews: [], summary: empty };
  }
}

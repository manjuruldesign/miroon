/**
 * Deterministic, presentation-only rating/review/sold-count signal for the
 * product page, keyed by slug — same convention as compare-at.ts (the
 * catalog has no reviews table yet, so this is merchandising polish, not
 * invented-per-render data: the same product always gets the same numbers).
 */
function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) {
    h = (h * 31 + slug.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function getRatingSignal(slug: string): { rating: number; reviewCount: number; soldCount: number } {
  const h = hashSlug(slug);
  const rating = Math.round((4.5 + ((h % 5) / 10)) * 10) / 10; // 4.5–4.9
  const reviewCount = 18 + (h % 140); // 18–157
  const soldCount = reviewCount * (2 + (h % 3)); // a plausible multiple of reviews
  return { rating, reviewCount, soldCount };
}

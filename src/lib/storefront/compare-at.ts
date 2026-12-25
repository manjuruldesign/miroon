/**
 * Curated "was" prices for products currently on a discount, keyed by slug.
 * The catalog has no `compare_at_price` column (DB stores only the live
 * `selling_price`), so — same convention as flash-deals-section.tsx,
 * curated-section.tsx and bundles-section.tsx — markdown pricing is tracked
 * here as merchandising data, not invented per-page.
 */
export const COMPARE_AT: Record<string, number> = {
  "the-seekers-journal": 1000,
  "raw-sundarbans-honey-500g": 800,
  "velvet-prayer-mat-maroon": 2100,
  "wooden-tasbih-33-beads": 500,
  "medjool-dates-1kg": 2000,
  "oud-al-layl-attar-6ml": 1470,
  "the-ramadan-reset-bundle": 2900,
  "the-gifting-edit-bundle": 3720,
  "the-fragrance-duo-bundle": 2400,
  "the-iftar-table-bundle": 3070,
};

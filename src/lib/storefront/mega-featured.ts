/** Real catalog product shown on the right of each menu (fetched server-side by slug). */
export type MegaFeatured = {
  name: string;
  slug: string;
  price: number | null;
  compareAtPrice: number | null;
  image: string | null;
  /** Average rating; only shown when real reviews exist. */
  rating?: number | null;
};

/** Featured product per menu, in the same order as NAV_LINKS. */
export const MEGA_FEATURED_SLUGS: Record<string, string> = {
  panjabi: "charcoal-everyday-panjabi",
  watches: "miroon-classic-steel",
  attar: "oud-al-layl-attar-6ml",
  "gift-box": "signature-gift-box",
};


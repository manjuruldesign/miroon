/**
 * Homepage "Customer experiences" (Figma 4333:14493).
 *
 * Only add entries that are real, verified reviews, and reels only with the
 * customer's consent (per the Figma component notes). The section stays
 * hidden while this list is empty.
 */
export type CustomerStory = {
  id: string;
  name: string; // e.g. "Rafiq H."
  city: string;
  product: { name: string; slug?: string; thumb?: string };
} & (
  | { kind: "text"; rating: 1 | 2 | 3 | 4 | 5; quote: string }
  | { kind: "reel"; poster: string; posterPosition?: string; video?: string; duration: string }
);

/**
 * True while the list below is sample content from the Figma file. The section
 * then shows a "Sample reviews" label and neutral copy so visitors aren't told
 * these are real customers. Set to false once the entries are real.
 */
export const STORIES_ARE_SAMPLES = true;

export const CUSTOMER_STORIES: CustomerStory[] = [
  {
    id: "rafiq-h",
    kind: "text",
    rating: 5,
    quote:
      "I’ve tried a lot of local attar. Oud Al Layl stayed through Jumu’ah and dinner after. Cash on delivery made the first order easy to trust.",
    name: "Rafiq H.",
    city: "Sylhet",
    product: { name: "Oud Al Layl Attar", slug: "oud-al-layl-attar-6ml", thumb: "/home/categories/fragrance.png" },
  },
  {
    id: "tanvir-a",
    kind: "reel",
    poster: "/home/hero-model.png",
    posterPosition: "58% 50%",
    duration: "0:48",
    name: "Tanvir A.",
    city: "Chattogram",
    product: { name: "Charcoal everyday panjabi", slug: "charcoal-everyday-panjabi", thumb: "/home/categories/fashion.png" },
  },
  {
    id: "nusrat-j",
    kind: "text",
    rating: 5,
    quote: "I ordered The Gifting Edit for my parents’ anniversary. Everything arrived wrapped, checked and exactly as shown.",
    name: "Nusrat J.",
    city: "Dhaka",
    product: { name: "The Gifting Edit", slug: "the-gifting-edit-bundle", thumb: "/home/categories/gifts.png" },
  },
  {
    id: "imran-k",
    kind: "reel",
    poster: "/home/gift-box-banner.jpg",
    posterPosition: "78% 40%",
    duration: "0:32",
    name: "Imran K.",
    city: "Khulna",
    product: { name: "Signature gift box", slug: "signature-gift-box", thumb: "/home/categories/gifts.png" },
  },
];

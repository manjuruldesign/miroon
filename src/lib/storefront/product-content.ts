/**
 * Product page copy and imagery that the database doesn't hold yet
 * (Figma 4379:11325). Images from the product_images table win when present.
 */
export type ProductSpec = { label: string; value: string };
export type ProductContent = {
  subtitle?: string;
  headline?: string;
  paragraphs?: string[];
  specs?: ProductSpec[];
  howToUse?: string[];
  images?: string[];
  /** Note under "7-day easy returns". */
  returnsNote?: string;
};

const CAT = {
  books: "/home/categories/books.png",
  watches: "/home/categories/watches.png",
  foods: "/home/categories/foods.png",
  fashion: "/home/categories/fashion.png",
  fragrance: "/home/categories/fragrance.png",
  gifts: "/home/categories/gifts.png",
};

export const PRODUCT_CONTENT: Record<string, ProductContent> = {
  "oud-al-layl-attar-6ml": {
    subtitle: "অ্যালকোহলমুক্ত উদ আতর · 6ml রোল-অন",
    headline: "সন্ধ্যার জন্য গভীর, শান্ত উদ",
    paragraphs: [
      "উদ আল লাইল শুরু হয় উষ্ণ জাফরানে, তারপর ধোঁয়াটে আগরে, আর শেষে নরম অ্যাম্বার ও মাস্কে। তেলভিত্তিক ও অ্যালকোহলমুক্ত, তাই ত্বকের কাছাকাছি থাকে আর জুম্মা থেকে রাত পর্যন্ত টেকে।",
      "পাঠানোর আগে প্রতিটি বোতলের সিল আর পরিমাণ যাচাই করা হয়, তারপর আমাদের সিগনেচার স্লিভে প্যাক, নিজের জন্য বা উপহারে।",
    ],
    specs: [
      { label: "টপ নোট", value: "জাফরান, বারগামট" },
      { label: "হার্ট নোট", value: "আগর (উদ), গোলাপ" },
      { label: "বেস নোট", value: "অ্যাম্বার, হোয়াইট মাস্ক" },
      { label: "স্থায়িত্ব", value: "ত্বকে ৮–১০ ঘণ্টা" },
      { label: "পরিমাণ", value: "6ml রোল-অন" },
      { label: "অ্যালকোহল", value: "নেই, খাঁটি তেল" },
    ],
    images: [CAT.fragrance],
    returnsNote: "না খোলা বোতল ফেরতযোগ্য",
  },
  "fresh-attar-daytime": { images: [CAT.fragrance], returnsNote: "না খোলা বোতল ফেরতযোগ্য" },
  "the-fragrance-duo-bundle": { images: [CAT.fragrance], returnsNote: "না খোলা বোতল ফেরতযোগ্য" },
  "the-seekers-journal": { images: ["/home/picks/the-seekers-journal.png"] },
  "raw-sundarbans-honey-500g": { images: ["/home/picks/raw-sundarbans-honey-500g.png"], returnsNote: "Sealed jars, full refund" },
  "velvet-prayer-mat-maroon": { images: ["/home/picks/velvet-prayer-mat-maroon.png"] },
  "medjool-dates-1kg": { images: [CAT.foods], returnsNote: "Sealed packs, full refund" },
  "the-iftar-table-bundle": { images: [CAT.foods] },
  "charcoal-everyday-panjabi": { images: [CAT.fashion], returnsNote: "না পরা পণ্য ফেরতযোগ্য" },
  "cream-everyday-panjabi": { images: [CAT.fashion], returnsNote: "না পরা পণ্য ফেরতযোগ্য" },
  "minimalist-field-watch": { images: [CAT.watches] },
  "miroon-classic-steel": { images: [CAT.watches] },
  "miroon-heritage-leather": { images: [CAT.watches] },
  "classic-reading-set-3-books": { images: [CAT.books] },
  "reflections-on-faith": { images: [CAT.books] },
  "riyad-as-salihin-english": { images: [CAT.books] },
  "the-seerah-companion": { images: [CAT.books] },
  "the-ramadan-reset-bundle": { images: [CAT.books] },
  "signature-gift-box": { images: [CAT.gifts] },
  "the-gifting-edit-bundle": { images: [CAT.gifts] },
};

/** "How to use" guidance by category, used when a product has none of its own. */
export const HOW_TO_USE_BY_CATEGORY: Record<string, string[]> = {
  "attar": [
    "কব্জি, কানের পেছনে আর গলার নিচে অল্প করে লাগান।",
    "ঘষবেন না, নিজে থেকে বসতে দিন। অল্পতেই যথেষ্ট; চাইলে কয়েক ঘণ্টা পর আবার লাগান।",
    "খাড়া করে রাখুন, তাপ আর সরাসরি রোদ থেকে দূরে।",
  ],
  foods: [
    "Store in a cool, dry place and keep sealed after opening.",
    "Raw honey can crystallise naturally, warm the jar gently in water to loosen it.",
  ],
  "panjabi": [
    "একই রঙের কাপড়ের সাথে ঠান্ডা পানিতে হালকাভাবে ধুয়ে নিন।",
    "ছায়ায় শুকান, উল্টো করে মাঝারি তাপে ইস্ত্রি করুন।",
  ],
  watches: ["হালকা পানির ছিটা ছাড়া পানি থেকে দূরে রাখুন।", "নরম, শুকনো কাপড় দিয়ে কেস আর বেল্ট মুছে নিন।"],
  "islamic-books": ["Keep away from damp and direct sunlight.", "Store upright on a shelf to protect the spine."],
};
export const DEFAULT_HOW_TO_USE = [
  "MIROON-এর প্রতিটি অর্ডার পাঠানোর আগে হাতে যাচাই করা হয়।",
  "পণ্য হাতে পেয়ে কিছু ঠিক না থাকলে ৭ দিনের মধ্যে মেসেজ করুন, আমরা ঠিক করে দেব।",
];

/** Extra demo photos so the gallery slider shows while real product photos are not uploaded yet. */
const DEMO_POOL = ["/home/hero-model.png", "/home/gift-box-banner.jpg", "/home/categories/fashion.png", "/home/categories/watches.png", "/home/categories/fragrance.png", "/home/categories/gifts.png"];

/** Uploaded photos win; until then a product shows its demo image plus demo extras (4 in all). */
export function productImages(slug: string, dbImages: string[]): string[] {
  if (dbImages.length) return dbImages;
  const own = PRODUCT_CONTENT[slug]?.images ?? [];
  if (!own.length) return [];
  return [...own, ...DEMO_POOL.filter((src) => !own.includes(src))].slice(0, 4);
}

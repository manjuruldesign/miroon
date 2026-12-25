/** Website content shapes + defaults (identical to the hand-built site, so nothing changes until edited). Client-safe. */

export type HomeSectionKey =
  | "hero"
  | "categories"
  | "picks"
  | "moments"
  | "seasonal"
  | "curated"
  | "membership"
  | "bundles"
  | "stories"
  | "giftbox";

export const HOME_SECTION_INFO: Record<HomeSectionKey, { label: string; source: string; detail: string }> = {
  hero: { label: "Hero", source: "Homepage", detail: "Heading, intro, button and photo" },
  categories: { label: "Featured categories", source: "Catalog", detail: "Category tiles" },
  picks: { label: "This week's picks", source: "Catalog", detail: "Products picked by hand" },
  moments: { label: "Shop by moment", source: "Built-in", detail: "Jumu'ah, Eid, wedding, gifting…" },
  seasonal: { label: "Seasonal banner", source: "Banners", detail: "Countdown campaign (Eid)" },
  curated: { label: "Curated for you", source: "Catalog", detail: "Products picked by hand" },
  membership: { label: "Membership", source: "Built-in", detail: "MIROON points explainer" },
  bundles: { label: "Bundles", source: "Catalog", detail: "Bundle products" },
  stories: { label: "Customer experiences", source: "Built-in", detail: "Customer stories" },
  giftbox: { label: "Gift box banner", source: "Banners", detail: "Full-width photo banner" },
};

export interface HomepageContent {
  sections: { key: HomeSectionKey; visible: boolean }[];
  hero: { heading: string; subheading: string; cta_label: string; cta_href: string; image_url: string; image_alt: string };
  category_slugs: string[];
  picks_slugs: string[];
  curated_slugs: string[];
}

export interface AnnouncementContent {
  enabled: boolean;
  badge: string;
  text: string;
  link: string;
  starts_at: string | null;
  ends_at: string | null;
}

export interface BannerContent {
  enabled: boolean;
  eyebrow: string;
  heading: string;
  body: string;
  cta_label: string;
  cta_href: string;
  image_url: string;
  image_alt: string;
  starts_at: string | null;
  ends_at: string | null;
  /** Seasonal banner only: the countdown counts down to this moment. */
  countdown_to?: string | null;
}

export interface BannersContent {
  seasonal: BannerContent;
  giftbox: BannerContent;
}

export interface PageSeo {
  title: string;
  description: string;
}
export type SeoContent = Record<string, PageSeo>;

/** Link-preview image (Open Graph) used when a page is shared on Facebook, WhatsApp, Messenger, X, LinkedIn… */
export interface SharingImage {
  image_url: string;
  image_alt: string;
}
export interface SharingContent extends SharingImage {
  /** Optional per-page overrides, keyed by SITE_PAGES path. */
  pages: Record<string, SharingImage>;
}
/** Recommended by Facebook/LinkedIn; WhatsApp and X crop to the same 1.91:1 shape. */
export const OG_IMAGE = { width: 1200, height: 630, minWidth: 600, minHeight: 315 } as const;
/** JPG and PNG are the only formats every major app previews reliably. */
export const isOgFormat = (url: string) => /\.(jpe?g|png)$/i.test(url.split(/[?#]/)[0]);

export interface ContentMap {
  homepage: HomepageContent;
  announcement: AnnouncementContent;
  banners: BannersContent;
  seo: SeoContent;
  sharing: SharingContent;
}
export type ContentKey = keyof ContentMap;

export const DEFAULT_CONTENT: ContentMap = {
  homepage: {
    // Membership (points) and sample customer stories stay hidden until they are real.
    sections: (Object.keys(HOME_SECTION_INFO) as HomeSectionKey[]).map((key) => ({ key, visible: key !== "membership" && key !== "stories" })),
    hero: {
      heading: "জুম্মা থেকে ঈদ,\nআপনার পরিপাটি সাজ।",
      subheading: "পাঞ্জাবি, ঘড়ি, আতর আর গিফট বক্স। যত্ন করে বাছাই করা, হাতে যাচাই করে পাঠানো।",
      cta_label: "কালেকশন দেখুন",
      cta_href: "/search",
      image_url: "/home/hero-model.png",
      image_alt: "মেরুন MIROON পাঞ্জাবি পরে চামড়ার চেয়ারে বসা একজন",
    },
    category_slugs: ["panjabi", "watches", "attar", "gift-box"],
    picks_slugs: ["charcoal-everyday-panjabi", "miroon-classic-steel", "oud-al-layl-attar-6ml", "signature-gift-box", "cream-everyday-panjabi"],
    curated_slugs: [
      "miroon-heritage-leather",
      "fresh-attar-daytime",
      "the-fragrance-duo-bundle",
      "minimalist-field-watch",
      "cream-everyday-panjabi",
      "oud-al-layl-attar-6ml",
      "charcoal-everyday-panjabi",
      "signature-gift-box",
    ],
  },
  announcement: {
    enabled: true,
    badge: "নতুন",
    text: "সারা বাংলাদেশে ক্যাশ অন ডেলিভারি",
    link: "",
    starts_at: null,
    ends_at: null,
  },
  banners: {
    seasonal: {
      enabled: true,
      eyebrow: "ঈদ কালেকশন ১৪৪৮",
      heading: "ঈদের পাঞ্জাবি, আগেভাগেই বেছে নিন।",
      body: "নতুন পাঞ্জাবি, মানানসই আতর আর ঘড়ি, ভিড়ের আগেই অর্ডার করুন, সময়মতো হাতে পান।",
      cta_label: "ঈদ কালেকশন দেখুন",
      cta_href: "/search?moment=eid",
      image_url: "",
      image_alt: "",
      starts_at: null,
      ends_at: null,
      countdown_to: null,
    },
    giftbox: {
      enabled: true,
      eyebrow: "ভালোবাসায় মোড়ানো উপহার",
      heading: "এমন উপহার দিন, যা মনে থাকে।",
      body: "আতর, ঘড়ি আর পাঞ্জাবি দিয়ে সাজানো সেট। আমাদের সিগনেচার বক্সে হাতে প্যাক করা, দেওয়ার জন্য তৈরি। বিয়ের উপহারে নিকাহনামাও যোগ করা যায়।",
      cta_label: "গিফট বক্স দেখুন",
      cta_href: "/category/gift-box",
      image_url: "/home/gift-box-banner.jpg",
      image_alt: "ক্রিম রঙের ফিতা বাঁধা একটি মেরুন MIROON গিফট বক্স",
      starts_at: null,
      ends_at: null,
    },
  },
  seo: {},
  sharing: { image_url: "", image_alt: "", pages: {} },
};

/** Storefront pages whose search title/description can be set from Content → Pages & SEO. */
export const SITE_PAGES: { path: string; name: string; type: string; defaultTitle: string; defaultDescription: string }[] = [
  { path: "/", name: "Homepage", type: "Home", defaultTitle: "MIROON | পাঞ্জাবি, ঘড়ি, আতর ও গিফট বক্স", defaultDescription: "পাঞ্জাবি, ঘড়ি, আতর আর গিফট বক্স, সারা বাংলাদেশে ক্যাশ অন ডেলিভারি।" },
  { path: "/search", name: "Shop all", type: "Catalog", defaultTitle: "সব পণ্য | MIROON", defaultDescription: "" },
  { path: "/our-story", name: "Our story", type: "Brand page", defaultTitle: "আমাদের গল্প | MIROON", defaultDescription: "MIROON যত্ন করে বাছাই করা পাঞ্জাবি, ঘড়ি, আতর আর গিফট বক্স পৌঁছে দেয় সারা বাংলাদেশে।" },
  { path: "/journal", name: "Journal", type: "Brand page", defaultTitle: "Journal | MIROON", defaultDescription: "Reading lists, guides and gentle reminders for living your faith a little more fully, every day." },
  { path: "/faqs", name: "FAQs", type: "Help", defaultTitle: "সাধারণ জিজ্ঞাসা | MIROON", defaultDescription: "অর্ডার, ডেলিভারি, পেমেন্ট আর রিটার্ন নিয়ে দ্রুত উত্তর।" },
  { path: "/contact", name: "Contact", type: "Help", defaultTitle: "যোগাযোগ | MIROON", defaultDescription: "অর্ডার, পণ্য বা উপহার নিয়ে প্রশ্ন? কল, হোয়াটসঅ্যাপ, ইমেইল বা মেসেজ করুন।" },
  { path: "/returns-exchanges", name: "Returns & exchanges", type: "Policy", defaultTitle: "রিটার্ন ও এক্সচেঞ্জ | MIROON", defaultDescription: "" },
  { path: "/privacy-policy", name: "Privacy policy", type: "Policy", defaultTitle: "প্রাইভেসি পলিসি | MIROON", defaultDescription: "" },
  { path: "/terms", name: "Terms & conditions", type: "Policy", defaultTitle: "শর্তাবলি | MIROON", defaultDescription: "" },
];

export function contentWithDefaults<K extends ContentKey>(key: K, stored: unknown): ContentMap[K] {
  const base = DEFAULT_CONTENT[key];
  if (!stored || typeof stored !== "object") return base;
  if (key === "homepage") {
    const s = stored as Partial<HomepageContent>;
    const known = new Set(Object.keys(HOME_SECTION_INFO));
    const sections = (s.sections ?? []).filter((x) => known.has(x.key));
    // Any section added to the site later is appended so it never silently disappears.
    for (const k of Object.keys(HOME_SECTION_INFO) as HomeSectionKey[]) if (!sections.some((x) => x.key === k)) sections.push({ key: k, visible: true });
    const b = base as HomepageContent;
    return { ...b, ...s, sections, hero: { ...b.hero, ...(s.hero ?? {}) } } as ContentMap[K];
  }
  if (key === "banners") {
    const s = stored as Partial<BannersContent>;
    const b = base as BannersContent;
    return { seasonal: { ...b.seasonal, ...(s.seasonal ?? {}) }, giftbox: { ...b.giftbox, ...(s.giftbox ?? {}) } } as ContentMap[K];
  }
  return { ...base, ...(stored as object) } as ContentMap[K];
}

/** Within its schedule (and switched on)? Dates are ISO strings; null = open-ended. */
export function isLive(item: { enabled: boolean; starts_at: string | null; ends_at: string | null }, now: number) {
  if (!item.enabled) return false;
  if (item.starts_at && Date.parse(item.starts_at) > now) return false;
  if (item.ends_at && Date.parse(item.ends_at) <= now) return false;
  return true;
}

export function scheduleState(item: { enabled: boolean; starts_at: string | null; ends_at: string | null }, now: number) {
  if (!item.enabled) return "Off" as const;
  if (item.starts_at && Date.parse(item.starts_at) > now) return "Scheduled" as const;
  if (item.ends_at && Date.parse(item.ends_at) <= now) return "Ended" as const;
  return "Live" as const;
}

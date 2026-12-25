/**
 * Copy for the About pages (Our story, Journal, FAQs), taken from the Figma
 * file (MIROON / About / Our story, Journal, Help / FAQs).
 *
 * Images: Figma's asset host is not reachable from the build environment, so
 * every photo slot renders a branded placeholder until a file is set here.
 * Drop the exported image into /public/about/ and set its path — nothing else
 * needs to change.
 */

export const ABOUT_IMAGES: Record<string, string | null> = {
  storyHero: null,
  storyWhyMiroon: null, // wooden tasbih
  storyWhyStarted: null, // stacked books
  carryBooks: null,
  carryWear: null,
  carryWatches: null,
  carryAttar: null,
  carryHoney: null,
  carryGifts: null,
  journalHero: null,
  faqHero: null,
  contactHero: null,
};

/* ------------------------------ Our story ------------------------------ */

export const STORY_VALUES = [
  { icon: "heart", title: "যত্ন করে বাছাই", text: "অনেক পণ্যের চেয়ে কম কিন্তু ভরসার পণ্য রাখাই আমাদের পছন্দ।" },
  { icon: "shield", title: "উৎস নিয়ে সৎ", text: "পণ্য কোথা থেকে আসে আর তাতে কী আছে, আমরা খোলাখুলি জানাই।" },
  { icon: "star", title: "হালাল ও খাঁটি", text: "অ্যালকোহলমুক্ত আতর আর এমন পণ্য, যাতে আমাদের নাম দিতে দ্বিধা নেই।" },
  { icon: "moon", title: "প্রতিদিনের জন্য", text: "শুধু রমজান আর ঈদ নয়, প্রতিদিনের ব্যবহারের পণ্য।" },
] as const;

export const STORY_CARRY = [
  { image: "carryWear", title: "পাঞ্জাবি", text: "জুম্মা, ঈদ আর প্রতিদিনের জন্য", href: "/category/panjabi" },
  { image: "carryWatches", title: "ঘড়ি", text: "সাদামাটা, প্রতিদিনের", href: "/category/watches" },
  { image: "carryAttar", title: "আতর", text: "অ্যালকোহলমুক্ত তেল", href: "/category/attar" },
  { image: "carryGifts", title: "গিফট বক্স", text: "সেট আর কম্বো", href: "/category/gift-box" },
] as const;

export const STORY_STEPS = [
  { icon: "book", title: "সংগ্রহ", text: "চেনা কারিগর আর সরবরাহকারীর কাছ থেকে।" },
  { icon: "shield", title: "হাতে যাচাই", text: "প্যাক করার আগে প্রতিটি পণ্য।" },
  { icon: "box", title: "যত্নে প্যাক", text: "সুরক্ষিত প্যাকেটে, চাইলে গিফট বক্সে।" },
  { icon: "truck", title: "ডেলিভারি", text: "ঢাকা থেকে সারা দেশে ২–৪ দিনে।" },
] as const;

/* ------------------------------- Journal ------------------------------- */

export const JOURNAL_TOPICS = ["All", "Reading", "Ramadan", "Fragrance", "Food", "Gifting", "Everyday sunnah"] as const;
export type JournalTopic = (typeof JOURNAL_TOPICS)[number];

export type Article = {
  slug: string;
  topic: Exclude<JournalTopic, "All">;
  /** Extra topics the article is also filed under. */
  alsoIn?: Exclude<JournalTopic, "All">[];
  title: string;
  excerpt: string;
  minutes: number;
  /** ISO date, used for sorting. */
  date: string;
  image: string | null;
  tone: string;
  /** Full article; cards without a body aren't linked yet. */
  body?: ArticleBlock[];
  /** Standfirst under the title on the detail page (falls back to excerpt). */
  dek?: string;
  tags?: string[];
  /** Hand-picked "Keep reading" slugs; otherwise chosen automatically. */
  related?: string[];
};

export type ArticleBlock =
  | { type: "p"; text: string }
  | { type: "h"; id: string; text: string; toc: string }
  | { type: "quote"; text: string }
  | { type: "products"; title: string; slugs: string[] };

export const FEATURED_ARTICLE: Article = {
  slug: "ramadan-reading-habit",
  topic: "Reading",
  alsoIn: ["Ramadan"],
  title: "How to build a Ramadan reading habit that lasts past Eid",
  excerpt:
    "Most of us start Ramadan with a reading plan and drop it by the second week. Here’s a simpler approach: smaller goals, the right books, and a routine that fits around suhoor and taraweeh.",
  minutes: 7,
  date: "2026-11-24",
  image: null,
  tone: "#e9e4df",
  dek: "Most of us start Ramadan with a reading plan and drop it by the second week. Here’s a simpler approach that fits around suhoor and taraweeh.",
  tags: ["Ramadan", "Reading", "Habits"],
  related: ["islamic-books-for-beginners", "sunnah-foods-for-suhoor", "beginners-guide-to-attar"],
  body: [
    {
      type: "p",
      text: "Every Ramadan starts with good intentions. We plan to finish a book, read more Qur’an, maybe start a journal. By the second week, the late nights and long days catch up with us, and the plan quietly slips.",
    },
    {
      type: "p",
      text: "The problem usually isn’t motivation. It’s that the plan was built for a perfect month, not a real one. Here are five small changes that make reading stick, during Ramadan and after it.",
    },
    { type: "h", id: "start-smaller", toc: "Start smaller than you think", text: "1. Start smaller than you think" },
    {
      type: "p",
      text: "Instead of a chapter a day, aim for ten pages. Ten pages takes about fifteen minutes, which fits even on the busiest days. On good days you’ll read more. On hard days, you’ll still keep the habit alive.",
    },
    { type: "h", id: "one-book", toc: "Choose one book, not five", text: "2. Choose one book, not five" },
    {
      type: "p",
      text: "A pile of unread books feels like a to-do list. Pick one book for the month and keep it somewhere you’ll see it, like beside your prayer mat or on the iftar table. When you finish it, choose the next one.",
    },
    {
      type: "h",
      id: "attach-reading",
      toc: "Attach reading to something you already do",
      text: "3. Attach reading to something you already do",
    },
    {
      type: "p",
      text: "Habits stick when they follow an existing routine. Read for ten minutes after suhoor, before you sleep again. Or read while waiting for iftar, when the house is quiet and the dates are already on the table.",
    },
    { type: "quote", text: "“Small, steady habits beat big plans that don’t survive the second week.”" },
    { type: "h", id: "read-with-someone", toc: "Read with someone", text: "4. Read with someone" },
    {
      type: "p",
      text: "Share a book with a sibling, a friend or your spouse, and talk about one idea from it each evening. Reading together turns a private goal into a shared one, and you’re far less likely to skip a day when someone is waiting to talk about it.",
    },
    { type: "h", id: "after-eid", toc: "Plan for the week after Eid", text: "5. Plan for the week after Eid" },
    {
      type: "p",
      text: "The week after Eid is when most habits disappear. Before Ramadan ends, decide what you’ll read next and when. Even three days a week keeps the momentum going into Shawwal.",
    },
    {
      type: "products",
      title: "Books to start with",
      slugs: ["classic-reading-set-3-books", "the-seekers-journal", "wooden-tasbih-33-beads"],
    },
    {
      type: "p",
      text: "You don’t need a perfect plan. You need a small one you can keep. Start with ten pages tonight.",
    },
  ],
};

export const ARTICLES: Article[] = [
  {
    slug: "beginners-guide-to-attar",
    topic: "Fragrance",
    title: "A beginner’s guide to attar: oud, musk and rose explained",
    excerpt: "What each note smells like, how long it lasts, and how to choose your first attar.",
    minutes: 6,
    date: "2026-11-20",
    image: null,
    tone: "#e8e1d8",
  },
  {
    slug: "sunnah-foods-for-suhoor",
    topic: "Food",
    alsoIn: ["Ramadan"],
    title: "Dates, honey and milk: sunnah foods for a better suhoor",
    excerpt: "Simple, filling foods from the sunnah and how to fit them into a busy morning.",
    minutes: 5,
    date: "2026-11-17",
    image: null,
    tone: "#ebe3d6",
  },
  {
    slug: "gifts-for-a-new-muslim",
    topic: "Gifting",
    title: "Thoughtful gifts for a new Muslim in your family",
    excerpt: "Gentle, useful gifts that welcome someone without overwhelming them.",
    minutes: 4,
    date: "2026-11-12",
    image: null,
    tone: "#ece2e2",
  },
  {
    slug: "choosing-a-prayer-mat",
    topic: "Everyday sunnah",
    title: "Choosing a prayer mat: thickness, size and travel options",
    excerpt: "What to look for if you pray at home, at work or on the move.",
    minutes: 4,
    date: "2026-11-08",
    image: null,
    tone: "#ebe1e3",
  },
  {
    slug: "islamic-books-for-beginners",
    topic: "Reading",
    title: "10 Islamic books for readers who are just starting out",
    excerpt: "Short, clear and well-translated books to begin with, in Bangla and English.",
    minutes: 8,
    date: "2026-11-03",
    image: null,
    tone: "#e6e1dc",
  },
  {
    slug: "real-sundarbans-honey",
    topic: "Food",
    title: "How to tell real Sundarbans honey from the rest",
    excerpt: "Colour, texture and taste: what pure honey looks like, and the myths to ignore.",
    minutes: 6,
    date: "2026-10-29",
    image: null,
    tone: "#f0e6d2",
  },
];

export const ALL_ARTICLES: Article[] = [FEATURED_ARTICLE, ...ARTICLES];

export function getArticle(slug: string) {
  return ALL_ARTICLES.find((a) => a.slug === slug) ?? null;
}

/** Articles that have a full body and therefore a detail page. */
export function hasDetail(a: Article) {
  return Boolean(a.body?.length);
}

/** Related reads: same topic first, then newest, excluding the current one. */
export function getRelatedArticles(current: Article, count = 3) {
  if (current.related?.length) {
    return current.related.map(getArticle).filter((a): a is Article => a !== null).slice(0, count);
  }
  const others = ALL_ARTICLES.filter((a) => a.slug !== current.slug);
  const score = (a: Article) =>
    (a.topic === current.topic ? 2 : 0) + ((a.alsoIn ?? []).includes(current.topic) || (current.alsoIn ?? []).includes(a.topic) ? 1 : 0);
  return [...others].sort((x, y) => score(y) - score(x) || y.date.localeCompare(x.date)).slice(0, count);
}

export function formatArticleDate(iso: string) {
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* --------------------------------- FAQs -------------------------------- */

export type FaqTopicId = "orders" | "delivery" | "payment" | "returns" | "products" | "points";

export type Faq = { q: string; a: string };

/**
 * Questions and the first answer in each group come from Figma. The remaining
 * answers are written from the published Terms, Returns and Privacy pages so
 * they stay consistent with policy — review before launch.
 */
export const FAQ_GROUPS: { id: FaqTopicId; title: string; icon: string; items: Faq[] }[] = [
  {
    id: "orders",
    title: "অর্ডার",
    icon: "bag",
    items: [
      {
        q: "কীভাবে অর্ডার করব?",
        a: "পণ্য কার্টে যোগ করুন, চেকআউটে গিয়ে ডেলিভারির তথ্য দিন আর পেমেন্ট পদ্ধতি বাছুন। SMS-এ কনফার্মেশন পাবেন। ক্যাশ অন ডেলিভারি হলে পাঠানোর আগে আমরা ফোন করে কনফার্ম করতে পারি।",
      },
      {
        q: "অর্ডার বদলানো বা বাতিল করা যায়?",
        a: "পাঠানোর আগে পর্যন্ত বিনা খরচে বাতিল করতে পারবেন, আমার অর্ডার থেকে বা আমাদের ফোন করে। পাঠানোর পর এটা রিটার্ন হিসেবে ধরা হয়। পণ্য বা ঠিকানা বদলাতে যত দ্রুত সম্ভব কল বা হোয়াটসঅ্যাপ করুন।",
      },
      {
        q: "অর্ডার করতে কি অ্যাকাউন্ট লাগবে?",
        a: "হ্যাঁ। অ্যাকাউন্ট থাকলে অর্ডার ট্র্যাক করা, ঠিকানা সেভ রাখা আর উইশলিস্ট রাখা যায়। খুলতে এক মিনিটও লাগে না।",
      },
    ],
  },
  {
    id: "delivery",
    title: "ডেলিভারি",
    icon: "truck",
    items: [
      {
        q: "ডেলিভারি চার্জ কত?",
        a: "সারা বাংলাদেশে একই ডেলিভারি চার্জ, ৳120। আমরা ঢাকা থেকে পাঠাই।",
      },
      {
        q: "ডেলিভারিতে কত দিন লাগে?",
        a: "সাধারণত সারা বাংলাদেশে ২–৪ কর্মদিবস। রমজান, ঈদ আর সরকারি ছুটিতে একটু বেশি সময় লাগতে পারে।",
      },
      {
        q: "অর্ডার কীভাবে ট্র্যাক করব?",
        a: "অ্যাকাউন্টের আমার অর্ডার পেজে প্রতিটি অর্ডারের সর্বশেষ অবস্থা দেখতে পাবেন। অর্ডার এগোলে SMS-এও জানাই।",
      },
      {
        q: "বাংলাদেশের বাইরে ডেলিভারি দেন?",
        a: "এখনো না। আপাতত শুধু বাংলাদেশের ভেতরে ডেলিভারি দিই।",
      },
    ],
  },
  {
    id: "payment",
    title: "পেমেন্ট",
    icon: "wallet",
    items: [
      { q: "কোন কোন পদ্ধতিতে পেমেন্ট করা যায়?", a: "দুইভাবে: ক্যাশ অন ডেলিভারি আর বিকাশ।" },
      {
        q: "বিকাশে পেমেন্ট কি নিরাপদ?",
        a: "হ্যাঁ। পেমেন্ট হয় বিকাশের নিজস্ব সুরক্ষিত পেজে, আপনার পিন বা OTP আমরা কখনো দেখি না, চাইও না।",
      },
      {
        q: "সব জায়গায় কি ক্যাশ অন ডেলিভারি আছে?",
        a: "হ্যাঁ, সারা বাংলাদেশে ক্যাশ অন ডেলিভারি আছে। কুরিয়ারকে অর্ডারের ঠিক টাকাটা দিন। পাঠানোর আগে আমরা ফোন করে কনফার্ম করতে পারি।",
      },
    ],
  },
  {
    id: "returns",
    title: "রিটার্ন",
    icon: "refresh",
    items: [
      {
        q: "রিটার্ন পলিসি কী?",
        a: "ডেলিভারির ৭ দিনের মধ্যে রিটার্ন বা এক্সচেঞ্জ চাইতে পারবেন। পাঞ্জাবি ট্যাগসহ না পরা অবস্থায় থাকতে হবে। খোলা আতর ত্রুটিপূর্ণ না হলে ফেরত নেওয়া যায় না।",
      },
      {
        q: "পাঞ্জাবির সাইজ না মিললে কী করব?",
        a: "৭ দিনের মধ্যে জানান। স্টকে থাকলে অন্য সাইজের সাথে এক্সচেঞ্জ করে দেব, পণ্য না পরা আর ট্যাগসহ থাকতে হবে।",
      },
      {
        q: "পণ্য ক্ষতিগ্রস্ত অবস্থায় এলে কী করব?",
        a: "ডেলিভারির ৪৮ ঘণ্টার মধ্যে পণ্য আর প্যাকেটের ছবিসহ জানান। আমরা বিনা খরচে পিকআপ করে বদলে দেব বা ডেলিভারি চার্জসহ পুরো টাকা ফেরত দেব।",
      },
      {
        q: "রিফান্ড কবে পাব?",
        a: "রিটার্ন পেয়ে যাচাইয়ের পর ৭ কর্মদিবসের মধ্যে রিফান্ড প্রসেস করি। বিকাশে দেখাতে আরও কয়েক দিন লাগতে পারে।",
      },
    ],
  },
  {
    id: "products",
    title: "পণ্য",
    icon: "box",
    items: [
      { q: "আপনাদের আতর কি অ্যালকোহলমুক্ত?", a: "হ্যাঁ। আমাদের সব আতর তেলভিত্তিক আর অ্যালকোহলমুক্ত।" },
      {
        q: "পাঞ্জাবির সঠিক সাইজ কীভাবে বুঝব?",
        a: "প্রতিটি পাঞ্জাবির পেজে সাইজের মাপ দেওয়া থাকে। নিশ্চিত না হলে হোয়াটসঅ্যাপে আপনার উচ্চতা আর বুকের মাপ পাঠান, আমরা সাইজ বলে দেব।",
      },
      {
        q: "ঘড়িতে কি ওয়ারেন্টি আছে?",
        a: "প্রতিটি ঘড়ি পাঠানোর আগে চালু করে যাচাই করা হয়। হাতে পেয়ে কোনো সমস্যা থাকলে ৭ দিনের মধ্যে জানান, আমরা বদলে দেব।",
      },
      {
        q: "গিফট র‍্যাপিং করে দেন?",
        a: "হ্যাঁ। কার্ট থেকে আমাদের সিগনেচার গিফট বক্স যোগ করতে পারেন, অথবা রেডি গিফট বক্স কম্বো বেছে নিন। বিয়ের উপহারে নিকাহনামাও যোগ করা যায়।",
      },
    ],
  },
  {
    id: "points",
    title: "অ্যাকাউন্ট",
    icon: "award",
    items: [
      {
        q: "পাসওয়ার্ড ভুলে গেলে কী করব?",
        a: "লগইন পেজে “পাসওয়ার্ড ভুলে গেছেন” চাপুন আর ইমেইল দিন। নতুন পাসওয়ার্ড সেট করার লিংক পাঠিয়ে দেব।",
      },
    ],
  },
];

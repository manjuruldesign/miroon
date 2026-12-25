import type { GiftField, GiftItem } from "@/lib/gifts/shared";

/**
 * Sample gifts for trying the builder on preview deployments before the store has its own
 * designs. Never shown on the live site. supabase/demo/custom_gifts_demo.sql adds the same
 * samples to a database.
 */
const text = (key: string, label: string, placeholder: string, required = false): GiftField => ({ key, label, type: "text", required, placeholder });
const long = (key: string, label: string, placeholder: string, required = false): GiftField => ({ key, label, type: "long", required, placeholder });
const names: GiftField = { key: "names", label: "নামগুলো", type: "names", required: true, placeholder: "প্রতি লাইনে একটি নাম" };

const design = (key: string, name: string, options: { label: string; price: number }[]) => ({
  id: `demo-${key}`,
  slug: `demo-gift-${key}`,
  name,
  subtitle: "নমুনা ডিজাইন",
  image: `/gifts/demo/${key}.webp`,
  compareAt: null,
  options,
});
const template = (key: string, name: string, body: string, fields: GiftField[]) => ({ id: `demo-${key}`, name, body, fields, designId: null });

const FRAME_SIZES = [
  { label: "A4", price: 650 },
  { label: "A3", price: 950 },
];
const one = (price: number) => [{ label: "", price }];

export const DEMO_GIFTS: GiftItem[] = [
  {
    id: "demo-frames",
    slug: "custom-frames",
    name: "নামসহ হাদিয়া ফ্রেম",
    description: null,
    unit: "ফ্রেম",
    allowCustomText: true,
    designs: [
      design("frame-gold", "সোনালি নকশা", FRAME_SIZES),
      design("frame-floral", "ফুলেল বর্ডার", FRAME_SIZES),
      design("frame-night", "চাঁদনি রাত", FRAME_SIZES),
      design("frame-minimal", "মিহরাব", FRAME_SIZES),
    ],
    templates: [
      template("names", "নামসহ হাদিয়া", "{নামগুলো}\n{প্রতিষ্ঠানের নাম}\n{সাল বা ব্যাচ}", [
        names,
        text("institution", "প্রতিষ্ঠানের নাম", "মাদরাসা বা প্রতিষ্ঠানের নাম"),
        text("year", "সাল বা ব্যাচ", "যেমন: ২০২৭ বা ১৪৪৮ হি."),
      ]),
      template("hifz", "হিফজ সমাপনী", "হিফজুল কুরআন সমাপনী\n{নামগুলো}\n{মাদরাসার নাম}\n{তারিখ}", [
        names,
        text("madrasa", "মাদরাসার নাম", "মাদরাসার পুরো নাম", true),
        text("date", "তারিখ", "যেমন: ১৫ শাবান ১৪৪৮"),
      ]),
      template("newborn", "নবজাতকের জন্য দোয়া", "{শিশুর নাম}\nআল্লাহ তোমাকে নেক হায়াত দিন\nজন্ম: {জন্ম তারিখ}\n{কার পক্ষ থেকে}", [
        text("child", "শিশুর নাম", "শিশুর পুরো নাম", true),
        text("born", "জন্ম তারিখ", "যেমন: ৫ জানুয়ারি ২০২৭"),
        text("from", "কার পক্ষ থেকে", "যেমন: ভালোবাসায়, নানু ও নানা"),
      ]),
    ],
  },
  {
    id: "demo-nikahnama",
    slug: "nikahnama",
    name: "নিকাহনামা",
    description: null,
    unit: "কপি",
    allowCustomText: true,
    designs: [design("nikah-royal", "রাজকীয় সোনালি", one(1200)), design("nikah-emerald", "পান্না সবুজ", one(1200))],
    templates: [
      template(
        "nikah",
        "নিকাহনামা",
        "বর: {বরের নাম}\nপিতা: {বরের বাবার নাম}\nকনে: {কনের নাম}\nপিতা: {কনের বাবার নাম}\nতারিখ: {বিয়ের তারিখ}\nস্থান: {স্থান}\nমোহরানা: {মোহরানা}",
        [
          text("groom", "বরের নাম", "বরের পুরো নাম", true),
          text("groom_father", "বরের বাবার নাম", "বাবার নাম"),
          text("bride", "কনের নাম", "কনের পুরো নাম", true),
          text("bride_father", "কনের বাবার নাম", "বাবার নাম"),
          text("date", "বিয়ের তারিখ", "যেমন: ১২ জানুয়ারি ২০২৭", true),
          text("venue", "স্থান", "মসজিদ বা অনুষ্ঠানের স্থান"),
          text("mahr", "মোহরানা", "যেভাবে লেখা থাকবে"),
        ]
      ),
    ],
  },
  {
    id: "demo-mug",
    slug: "custom-mug",
    name: "দোয়া মগ",
    description: null,
    unit: "মগ",
    allowCustomText: true,
    designs: [design("mug-dua", "সাদা দোয়া মগ", one(450)), design("mug-navy", "নীল মিহরাব মগ", one(490)), design("mug-teacher", "ফুলেল উস্তাদ মগ", one(450))],
    templates: [
      template("mug-name", "নাম আর দোয়া", "{নাম}\n{দোয়া বা শুভেচ্ছা}", [
        text("name", "নাম", "যাঁকে দেবেন তাঁর নাম", true),
        long("dua", "দোয়া বা শুভেচ্ছা", "যেমন: আজকের দিনটা বরকতময় হোক"),
      ]),
      template("mug-teacher", "উস্তাদের জন্য শুকরিয়া", "প্রিয় {উস্তাদের নাম}\nজাযাকাল্লাহু খাইরান\n{কার পক্ষ থেকে}", [
        text("teacher", "উস্তাদের নাম", "উস্তাদ বা উস্তাদার নাম", true),
        text("from", "কার পক্ষ থেকে", "যেমন: আপনার ছাত্ররা, ২০২৭"),
      ]),
    ],
  },
];

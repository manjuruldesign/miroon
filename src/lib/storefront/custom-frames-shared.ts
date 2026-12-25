/**
 * Made-to-order prints: name frames ("নামসহ হাদিয়া ফ্রেম") and nikahnama.
 * Each design is a normal product in the kind's category: add it in Admin -> Products
 * with its photos and price. The storefront lists the active ones on the kind's page and
 * orders go through place_print_order, which keeps the names or couple details on the order.
 */
export type PrintKind = "frame" | "nikahnama";

export const CUSTOM_FRAME_CATEGORY = "custom-frames";
export const CUSTOM_FRAME_PATH = "/custom-frames";
export const CUSTOM_FRAME_LABEL = "নামসহ হাদিয়া ফ্রেম";

export const NIKAHNAMA_CATEGORY = "nikahnama";
export const NIKAHNAMA_PATH = "/nikahnama";
export const NIKAHNAMA_LABEL = "নিকাহনামা";

export const PRINT_KINDS: Record<PrintKind, { category: string; path: string; label: string; unit: string }> = {
  frame: { category: CUSTOM_FRAME_CATEGORY, path: CUSTOM_FRAME_PATH, label: CUSTOM_FRAME_LABEL, unit: "ফ্রেম" },
  nikahnama: { category: NIKAHNAMA_CATEGORY, path: NIKAHNAMA_PATH, label: NIKAHNAMA_LABEL, unit: "কপি" },
};

export const kindForCategory = (slug: string | null | undefined): PrintKind | null =>
  slug === CUSTOM_FRAME_CATEGORY ? "frame" : slug === NIKAHNAMA_CATEGORY ? "nikahnama" : null;

/** Most names in one order; matches the database check. */
export const MAX_FRAME_NAMES = 300;
export const MAX_NAME_LENGTH = 80;
/** Most nikahnama copies in one order; matches the database check. */
export const MAX_NIKAHNAMA_COPIES = 10;
export const MAX_DETAIL_LENGTH = 150;

/** Couple details on a nikahnama. Keys match what the database accepts. */
export const NIKAHNAMA_FIELDS = [
  { key: "groom", label: "বরের নাম", required: true, placeholder: "বরের পুরো নাম" },
  { key: "groom_father", label: "বরের বাবার নাম", required: false, placeholder: "বাবার নাম" },
  { key: "bride", label: "কনের নাম", required: true, placeholder: "কনের পুরো নাম" },
  { key: "bride_father", label: "কনের বাবার নাম", required: false, placeholder: "বাবার নাম" },
  { key: "date", label: "বিয়ের তারিখ", required: true, placeholder: "যেমন: ১২ জানুয়ারি ২০২৭" },
  { key: "venue", label: "স্থান", required: false, placeholder: "মসজিদ বা অনুষ্ঠানের স্থান" },
  { key: "mahr", label: "মোহরানা", required: false, placeholder: "যেভাবে লেখা থাকবে" },
] as const;
export type NikahnamaKey = (typeof NIKAHNAMA_FIELDS)[number]["key"];

/** Splits the names box into a clean list: one name per line, blanks dropped. */
export function parseNames(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((n) => n.trim())
    .filter(Boolean);
}

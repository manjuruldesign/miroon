/**
 * Custom gifts: types and rules shared by the storefront builder, the cart and the admin.
 * Client-safe. Limits match place_order_v3 in supabase/migrations/20261222_custom_gifts.sql.
 */

export const GIFT_BUILDER_PATH = "/custom-gift";
export const GIFT_BUILDER_LABEL = "নিজের মতো গিফট বানান";

export const MAX_GIFT_NAMES = 300;
export const MAX_GIFT_NAME_LENGTH = 80;
export const MAX_GIFT_TEXT = 1000;
export const MAX_GIFT_INSTRUCTIONS = 500;
export const MAX_GIFT_QTY = 20;
export const MAX_TEMPLATE_FIELDS = 12;

/** Gift items live in categories whose address starts with "custom-", plus nikahnama, which came first. */
export const GIFT_CATEGORY_PREFIX = "custom-";
export const isGiftCategory = (slug: string | null | undefined) =>
  Boolean(slug) && (slug!.startsWith(GIFT_CATEGORY_PREFIX) || slug === "nikahnama");

/** "names" takes one name per line, and each name is one piece. */
export type GiftFieldType = "text" | "long" | "names";
export type GiftField = { key: string; label: string; type: GiftFieldType; required: boolean; placeholder: string };
export const fieldLimit = (type: GiftFieldType) => (type === "long" ? 500 : 150);

export type GiftTemplate = {
  id: string;
  name: string;
  /** Wording with {Field label} where an answer goes. */
  body: string;
  fields: GiftField[];
  /** Null = works with every design of the item. */
  designId: string | null;
};

export type GiftDesign = {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  image: string | null;
  compareAt: number | null;
  /** Sizes or finishes. One entry with an empty label when there is nothing to choose. */
  options: { label: string; price: number }[];
};

export type GiftItem = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  unit: string;
  allowCustomText: boolean;
  designs: GiftDesign[];
  templates: GiftTemplate[];
};

/** What to print, carried on a cart line. */
export type GiftLine = {
  id: string;
  itemSlug: string;
  itemName: string;
  templateId: string | null;
  templateName: string | null;
  answers: Record<string, string>;
  text: string;
  instructions: string;
  /** Short line shown in the cart so the shopper can tell gifts apart. */
  preview: string;
  /** The quantity is the number of names, so the cart can't change it. */
  qtyFromNames?: boolean;
};

export type GiftPayload = { template_id: string | null; answers: Record<string, string>; text: string; instructions: string };

export const giftPayload = (g: GiftLine): GiftPayload => ({
  template_id: g.templateId,
  answers: g.answers,
  text: g.text,
  instructions: g.instructions,
});

export const giftSummary = (g: GiftLine) => `${g.templateName ?? "নিজের লেখা"}: ${g.preview}`;

export function giftHref({ item, design, line }: { item?: string; design?: string; line?: string }) {
  const q = new URLSearchParams();
  if (item) q.set("item", item);
  if (design) q.set("design", design);
  if (line) q.set("line", line);
  const s = q.toString();
  return s ? `${GIFT_BUILDER_PATH}?${s}` : GIFT_BUILDER_PATH;
}

/** Reopens a gift from the cart with everything filled in. */
export const giftEditHref = (l: { slug: string; gift?: GiftLine }) =>
  giftHref({ item: l.gift?.itemSlug, design: l.slug, line: l.gift?.id });

export const parseGiftNames = (text: string) =>
  text
    .split(/\r?\n/)
    .map((n) => n.trim())
    .filter(Boolean);

export type PreviewPart = { text: string; blank?: boolean };

/**
 * The template's wording with answers in place, one entry per line. A line whose blanks are all
 * optional and still empty is left out, so an unused "venue" never prints as a gap.
 */
export function renderTemplate(
  body: string,
  fields: Pick<GiftField, "key" | "label" | "type" | "required">[],
  answers: Record<string, string>
): PreviewPart[][] {
  const byLabel = new Map(fields.map((f) => [f.label, f]));
  const valueOf = (f: (typeof fields)[number]) => (answers[f.key] ?? "").trim();
  const source = body.trim() ? body : fields.map((f) => `{${f.label}}`).join("\n");
  const lines: PreviewPart[][] = [];
  for (const line of source.split("\n")) {
    const parts: PreviewPart[] = [];
    let used = 0;
    let keep = 0;
    for (const chunk of line.split(/(\{[^{}]+\})/)) {
      if (!chunk) continue;
      const f = chunk.startsWith("{") ? byLabel.get(chunk.slice(1, -1).trim()) : undefined;
      if (!f) {
        parts.push({ text: chunk });
        continue;
      }
      used++;
      const v = valueOf(f);
      if (v || f.required) keep++;
      if (!v) {
        if (f.required) parts.push({ text: f.label, blank: true });
        continue;
      }
      parts.push({ text: f.type === "names" ? parseGiftNames(v)[0] ?? "" : v });
    }
    if (used === 0 || keep > 0) lines.push(parts);
  }
  return lines;
}

/** {Labels} in the wording that don't match any field. */
export function unknownBlanks(body: string, fields: Pick<GiftField, "label">[]) {
  const known = new Set(fields.map((f) => f.label.trim()));
  return [...body.matchAll(/\{([^{}]+)\}/g)].map((m) => m[1].trim()).filter((l) => !known.has(l));
}

/** Reads the fields column defensively: anything malformed is dropped. */
export function toFields(raw: unknown): GiftField[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((f) => {
    if (!f || typeof f.key !== "string" || typeof f.label !== "string") return [];
    const type: GiftFieldType = f.type === "long" || f.type === "names" ? f.type : "text";
    return [{ key: f.key, label: f.label, type, required: f.required === true, placeholder: typeof f.placeholder === "string" ? f.placeholder : "" }];
  });
}

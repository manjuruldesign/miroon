"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/catalog/slug";
import { syncImages } from "@/lib/catalog/sync-images";
import type { ProductImageInput } from "@/lib/catalog/types";
import { SETTINGS_TAG } from "@/lib/settings/store";
import { GIFT_CATEGORY_PREFIX, MAX_TEMPLATE_FIELDS, unknownBlanks, type GiftField } from "@/lib/gifts/shared";

export type GiftResult = { success: true; id: string } | { success: false; error: string; fieldErrors?: Record<string, string> };

const FIX = "Please fix the highlighted fields.";
const EXPIRED: GiftResult = { success: false, error: "Your session has expired. Sign in again." };
const DENIED = "You don't have permission to change gifts.";

const code = () => crypto.randomUUID().replace(/-/g, "").slice(0, 6);

async function session() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  // The gift tables are not in the generated database types yet.
  return { supabase, db: supabase as unknown as SupabaseClient, user };
}

async function done(db: SupabaseClient, actorId: string, action: string) {
  await db.from("admin_activity").insert({ area: "gifts", action: action.slice(0, 200), sensitive: false, actor_id: actorId });
  revalidateTag("catalog", "max");
  // The store menu shows the gift builder link only while a design is live.
  revalidateTag(SETTINGS_TAG, "max");
  revalidatePath("/admin/gifts");
}

export interface GiftItemInput {
  id: string | null;
  name: string;
  description: string;
  unit: string;
  allowCustomText: boolean;
  active: boolean;
}

/** A gift item is a category (so its designs are ordinary products) plus its gift settings. */
export async function saveGiftItem(input: GiftItemInput): Promise<GiftResult> {
  const name = input.name.trim();
  const description = input.description.trim();
  const unit = input.unit.trim();
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Give the gift a name.";
  else if (name.length > 40) fieldErrors.name = "Keep the name to 40 characters.";
  if (!unit) fieldErrors.unit = "Say what one piece is called.";
  else if (unit.length > 20) fieldErrors.unit = "Keep it to 20 characters.";
  if (description.length > 300) fieldErrors.description = "Keep the description to 300 characters.";
  if (Object.keys(fieldErrors).length) return { success: false, error: FIX, fieldErrors };

  const { db, user } = await session();
  if (!user) return EXPIRED;
  const now = new Date().toISOString();
  const settings = { unit_label: unit, allow_custom_text: input.allowCustomText, is_active: input.active };

  const { data: cats } = await db.from("categories").select("id, name, slug, sort_order");
  let categoryId: string | null = null;
  if (input.id) {
    const { data } = await db.from("gift_items").select("category_id").eq("id", input.id).maybeSingle();
    if (!data) return { success: false, error: "That gift no longer exists." };
    categoryId = data.category_id;
  }
  if ((cats ?? []).some((c) => c.id !== categoryId && c.name.trim().toLowerCase() === name.toLowerCase()))
    return { success: false, error: FIX, fieldErrors: { name: "A gift or category with this name already exists." } };

  if (input.id) {
    const { data: cat, error: catError } = await db.from("categories").update({ name, description: description || null, updated_at: now }).eq("id", categoryId).select("id");
    if (catError || !cat?.length) return { success: false, error: catError?.message ?? DENIED };
    const { data, error } = await db.from("gift_items").update({ ...settings, updated_at: now }).eq("id", input.id).select("id");
    if (error || !data?.length) return { success: false, error: error?.message ?? DENIED };
    await done(db, user.id, `Updated custom gift ${name}`);
    return { success: true, id: input.id };
  }

  const base = GIFT_CATEGORY_PREFIX + (slugify(name).slice(0, 50) || code());
  const slug = (cats ?? []).some((c) => c.slug === base) ? `${base}-${code()}` : base;
  const order = Math.max(-1, ...(cats ?? []).map((c) => c.sort_order ?? 0)) + 1;
  const { data: cat, error: catError } = await db
    .from("categories")
    .insert({ name, slug, description: description || null, show_in_menu: false, sort_order: order })
    .select("id")
    .single();
  if (catError) return { success: false, error: catError.message };
  const { data, error } = await db.from("gift_items").insert({ ...settings, category_id: cat.id, sort_order: order }).select("id").single();
  if (error) {
    // Don't leave an ordinary category behind when the gift settings fail.
    await db.from("categories").delete().eq("id", cat.id);
    return { success: false, error: error.message };
  }
  await done(db, user.id, `Added custom gift ${name}`);
  return { success: true, id: data.id };
}

export interface GiftDesignInput {
  id: string | null;
  itemId: string;
  name: string;
  subtitle: string;
  compareAt: number | null;
  live: boolean;
  options: { id?: string; label: string; price: number }[];
  images: ProductImageInput[];
}

/** A design is a product in the gift's category. It can go live with one photo. */
export async function saveGiftDesign(input: GiftDesignInput): Promise<GiftResult> {
  const name = input.name.trim();
  const options = input.options.map((o) => ({ ...o, label: o.label.trim() }));
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Give the design a name.";
  else if (name.length > 120) fieldErrors.name = "Keep the name to 120 characters.";
  if (options.length === 0) fieldErrors.options = "Add a price.";
  options.forEach((o, i) => {
    if (!Number.isFinite(o.price) || o.price <= 0) fieldErrors[`price-${i}`] = "Enter a price.";
    if (options.length > 1 && !o.label) fieldErrors[`label-${i}`] = "Name this size.";
    else if (o.label.length > 40) fieldErrors[`label-${i}`] = "Keep it to 40 characters.";
    else if (o.label && options.findIndex((x) => x.label === o.label) !== i) fieldErrors[`label-${i}`] = "This size is already listed.";
  });
  const cheapest = Math.min(...options.map((o) => o.price));
  if (input.compareAt != null && !(input.compareAt > cheapest)) fieldErrors.compareAt = "Must be higher than the price, or empty.";
  if (input.live && input.images.length === 0) fieldErrors.images = "Add a photo to show this design in the store.";
  if (Object.keys(fieldErrors).length) return { success: false, error: FIX, fieldErrors };

  const { supabase, db, user } = await session();
  if (!user) return EXPIRED;
  const { data: item } = await db.from("gift_items").select("category_id").eq("id", input.itemId).maybeSingle();
  if (!item) return { success: false, error: "That gift no longer exists." };

  const row = { name, subtitle: input.subtitle.trim() || null, compare_at_price: input.compareAt };
  const variant = (o: (typeof options)[number]) => ({ variant_label: o.label || null, selling_price: o.price, is_active: true });
  const fresh = (o: (typeof options)[number], productId: string) => ({ ...variant(o), product_id: productId, sku_code: `GIFT-${code().toUpperCase()}`, reorder_threshold: 0 });
  let id = input.id;

  if (id) {
    const { data, error } = await db
      .from("products")
      .update({ ...row, updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("category_id", item.category_id)
      .select("id");
    if (error || !data?.length) return { success: false, error: error?.message ?? DENIED };
    for (const o of options.filter((x) => x.id)) {
      const { error: e } = await db.from("product_variants").update(variant(o)).eq("id", o.id).eq("product_id", id);
      if (e) return { success: false, error: e.message };
    }
    const added = options.filter((o) => !o.id);
    if (added.length) {
      const { error: e } = await db.from("product_variants").insert(added.map((o) => fresh(o, id!)));
      if (e) return { success: false, error: e.message };
    }
    // Past orders point at old sizes, so a removed one is switched off instead of deleted.
    const { data: all, error: readError } = await db.from("product_variants").select("id, variant_label").eq("product_id", id);
    if (readError) return { success: false, error: readError.message };
    const keep = new Set(options.map((o) => o.id).filter(Boolean));
    const labels = new Set(added.map((o) => o.label));
    const off = (all ?? []).filter((v) => !keep.has(v.id) && !labels.has(v.variant_label ?? "")).map((v) => v.id);
    if (off.length) {
      const { error: e } = await db.from("product_variants").update({ is_active: false }).in("id", off);
      if (e) return { success: false, error: e.message };
    }
  } else {
    const slug = `gift-${slugify(name).slice(0, 60) || "design"}-${code()}`;
    const { data, error } = await db.from("products").insert({ ...row, slug, category_id: item.category_id, status: "draft" }).select("id").single();
    if (error) return { success: false, error: error.message };
    id = data.id as string;
    const { error: e } = await db.from("product_variants").insert(options.map((o) => fresh(o, id!)));
    if (e) {
      await db.from("products").delete().eq("id", id);
      return { success: false, error: e.message };
    }
  }

  // Photos first, so the publish rule in the database counts the final set.
  const imageError = await syncImages(supabase, id, input.images);
  if (imageError) return { success: false, error: `Saved, but the photos failed: ${imageError}` };
  const { error: statusError } = await db.from("products").update({ status: input.live ? "active" : "draft" }).eq("id", id);
  if (statusError) return { success: false, error: statusError.message };
  await done(db, user.id, `${input.id ? "Updated" : "Added"} gift design ${name}`);
  return { success: true, id };
}

export interface GiftTemplateInput {
  id: string | null;
  itemId: string;
  designId: string | null;
  name: string;
  body: string;
  fields: GiftField[];
  active: boolean;
}

export async function saveGiftTemplate(input: GiftTemplateInput): Promise<GiftResult> {
  const name = input.name.trim();
  const body = input.body.trim();
  const fields = input.fields.map((f) => ({ ...f, label: f.label.trim(), placeholder: f.placeholder.trim() }));
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Give the template a name.";
  else if (name.length > 80) fieldErrors.name = "Keep the name to 80 characters.";
  if (body.length > 1000) fieldErrors.body = "Keep the wording to 1,000 characters.";
  if (fields.length === 0) fieldErrors.fields = "Add at least one field for the customer to fill in.";
  else if (fields.length > MAX_TEMPLATE_FIELDS) fieldErrors.fields = `Use ${MAX_TEMPLATE_FIELDS} fields or fewer.`;
  else if (fields.filter((f) => f.type === "names").length > 1) fieldErrors.fields = "Only one field can be a list of names.";
  else if (!fields.some((f) => f.required)) fieldErrors.fields = "Make at least one field required, so an order is never blank.";
  fields.forEach((f, i) => {
    if (!f.label) fieldErrors[`label-${i}`] = "Name this field.";
    else if (/[{}]/.test(f.label)) fieldErrors[`label-${i}`] = "Leave out { and }.";
    else if (f.label.length > 60) fieldErrors[`label-${i}`] = "Keep it to 60 characters.";
    else if (fields.findIndex((x) => x.label === f.label) !== i) fieldErrors[`label-${i}`] = "Another field has this name.";
  });
  const unknown = unknownBlanks(body, fields);
  if (!fieldErrors.body && unknown.length) fieldErrors.body = `No field is called {${unknown[0]}}.`;
  // A required answer that never prints would be asked for nothing.
  const missing = body ? fields.find((f) => f.required && f.label && !body.includes(`{${f.label}}`)) : undefined;
  if (!fieldErrors.body && missing) fieldErrors.body = `Add {${missing.label}} to the wording.`;
  if (Object.keys(fieldErrors).length) return { success: false, error: FIX, fieldErrors };

  const { db, user } = await session();
  if (!user) return EXPIRED;
  const row = {
    name,
    body,
    product_id: input.designId,
    is_active: input.active,
    fields: fields.map(({ key, label, type, required, placeholder }) => ({ key: key || `f_${code()}`, label, type, required, placeholder: placeholder.slice(0, 120) })),
  };
  if (input.id) {
    const { data, error } = await db.from("gift_templates").update({ ...row, updated_at: new Date().toISOString() }).eq("id", input.id).select("id");
    if (error || !data?.length) return { success: false, error: error?.message ?? DENIED };
    await done(db, user.id, `Updated gift template ${name}`);
    return { success: true, id: input.id };
  }
  const { count } = await db.from("gift_templates").select("id", { count: "exact", head: true }).eq("gift_item_id", input.itemId);
  const { data, error } = await db.from("gift_templates").insert({ ...row, gift_item_id: input.itemId, sort_order: count ?? 0 }).select("id").single();
  if (error) return { success: false, error: error.message };
  await done(db, user.id, `Added gift template ${name}`);
  return { success: true, id: data.id };
}

/** Past orders keep their own copy of the wording, so a template can be deleted safely. */
export async function deleteGiftTemplate(id: string): Promise<GiftResult> {
  const { db, user } = await session();
  if (!user) return EXPIRED;
  const { data, error } = await db.from("gift_templates").delete().eq("id", id).select("name");
  if (error || !data?.length) return { success: false, error: error?.message ?? DENIED };
  await done(db, user.id, `Deleted gift template ${data[0].name}`);
  return { success: true, id };
}

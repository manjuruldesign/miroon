"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { SETTINGS_TAG } from "@/lib/settings/store";
import { isGiftCategory } from "@/lib/gifts/shared";

export interface CategoryMenuInput {
  id: string;
  showInMenu: boolean;
  showDropdown: boolean;
  menuLabel: string;
}

export type CategoryMenuResult = { success: true } | { success: false; error: string; fieldErrors?: Record<string, string> };

/** Save which categories appear in the storefront menus, their labels and order (array order). */
export async function saveCategoryMenu(rows: CategoryMenuInput[]): Promise<CategoryMenuResult> {
  const fieldErrors: Record<string, string> = {};
  for (const r of rows) {
    const label = r.menuLabel.trim();
    if (label.length > 24) fieldErrors[r.id] = "Keep it to 24 characters so the menu fits.";
  }
  if (Object.keys(fieldErrors).length) return { success: false, error: "Please fix the highlighted labels.", fieldErrors };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Your session has expired. Sign in again." };

  const { data: before } = await supabase.from("categories").select("id, name, show_in_menu, show_dropdown");
  const now = new Date().toISOString();
  const results = await Promise.all(
    rows.map((r, i) =>
      supabase
        .from("categories")
        .update({ show_in_menu: r.showInMenu, show_dropdown: r.showDropdown, menu_label: r.menuLabel.trim() || null, sort_order: i, updated_at: now })
        .eq("id", r.id)
        .select("id")
    )
  );
  const failed = results.find((r) => r.error || !r.data?.length);
  if (failed) return { success: false, error: failed.error?.message ?? "You don't have permission to change categories." };

  const was = new Map((before ?? []).map((c) => [c.id, c]));
  const turnedOn = rows.filter((r) => r.showInMenu && was.get(r.id)?.show_in_menu === false).map((r) => was.get(r.id)!.name);
  const turnedOff = rows.filter((r) => !r.showInMenu && was.get(r.id)?.show_in_menu === true).map((r) => was.get(r.id)!.name);
  const dropOn = rows.filter((r) => r.showDropdown && was.get(r.id)?.show_dropdown === false).map((r) => was.get(r.id)!.name);
  const dropOff = rows.filter((r) => !r.showDropdown && was.get(r.id)?.show_dropdown === true).map((r) => was.get(r.id)!.name);
  const parts = [
    turnedOn.length ? `Showed ${turnedOn.join(", ")}` : "",
    turnedOff.length ? `Hid ${turnedOff.join(", ")}` : "",
    dropOn.length ? `Dropdown on for ${dropOn.join(", ")}` : "",
    dropOff.length ? `Dropdown off for ${dropOff.join(", ")}` : "",
  ].filter(Boolean);
  await supabase.from("admin_activity").insert({
    area: "categories",
    action: (parts.length ? `${parts.join(" · ")} in the store menu` : "Store menu labels or order updated").slice(0, 200),
    sensitive: false,
    actor_id: user.id,
  });

  revalidateTag(SETTINGS_TAG, "max");
  revalidateTag("catalog", "max");
  revalidatePath("/", "layout");
  return { success: true };
}

export interface NewCategoryInput {
  name: string;
  slug: string;
  description: string;
  showInMenu: boolean;
}

export type NewCategoryResult = { success: true; slug: string } | { success: false; error: string; fieldErrors?: Record<string, string> };

const slugify = (v: string) =>
  v
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

/** Create a category at the end of the menu order. It starts hidden from the store menu unless asked. */
export async function createCategory(input: NewCategoryInput): Promise<NewCategoryResult> {
  const name = input.name.trim();
  const slug = slugify(input.slug || input.name);
  const description = input.description.trim();
  const fieldErrors: Record<string, string> = {};
  if (name.length < 2) fieldErrors.name = "Give the category a name.";
  if (name.length > 40) fieldErrors.name = "Keep the name to 40 characters.";
  if (!slug) fieldErrors.slug = "Use letters or numbers for the web address.";
  if (isGiftCategory(slug)) fieldErrors.slug = "Addresses starting with custom- are for gifts. Add it in Custom gifts instead.";
  if (description.length > 300) fieldErrors.description = "Keep the description to 300 characters.";
  if (Object.keys(fieldErrors).length) return { success: false, error: "Please fix the highlighted fields.", fieldErrors };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Your session has expired. Sign in again." };

  const { data: existing } = await supabase.from("categories").select("slug, name, sort_order");
  if ((existing ?? []).some((c) => c.slug === slug))
    return { success: false, error: "Please fix the highlighted fields.", fieldErrors: { slug: "Another category already uses this web address." } };
  if ((existing ?? []).some((c) => c.name.trim().toLowerCase() === name.toLowerCase()))
    return { success: false, error: "Please fix the highlighted fields.", fieldErrors: { name: "A category with this name already exists." } };
  const sortOrder = Math.max(-1, ...(existing ?? []).map((c) => c.sort_order)) + 1;

  const { error } = await supabase
    .from("categories")
    .insert({ name, slug, description: description || null, show_in_menu: input.showInMenu, sort_order: sortOrder });
  if (error) return { success: false, error: error.message };

  await supabase.from("admin_activity").insert({
    area: "categories",
    action: `Created category ${name}${input.showInMenu ? " (shown in the store menu)" : ""}`.slice(0, 200),
    sensitive: false,
    actor_id: user.id,
  });
  revalidateTag(SETTINGS_TAG, "max");
  revalidateTag("catalog", "max");
  revalidatePath("/admin/products", "layout");
  if (input.showInMenu) revalidatePath("/", "layout");
  return { success: true, slug };
}

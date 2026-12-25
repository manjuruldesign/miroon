"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { CONTENT_TAG } from "@/lib/content/store";
import type { Json } from "@/lib/supabase/database.types";
import {
  HOME_SECTION_INFO,
  SITE_PAGES,
  type AnnouncementContent,
  type BannerContent,
  type BannersContent,
  type ContentKey,
  type ContentMap,
  type HomepageContent,
  type SeoContent,
  type SharingContent,
  isOgFormat,
} from "@/lib/content/types";

export type ContentResult = { success: true } | { success: false; error: string; fieldErrors?: Record<string, string> };

/** Internal paths ("/search") or full https links only — no javascript: or protocol-relative URLs. */
const okLink = (v: string) => !v || /^\/(?!\/)[^\s]*$/.test(v) || /^https:\/\/[^\s]+\.[^\s]+$/.test(v);
const okImage = (v: string) => !v || /^\/(?!\/)[^\s]*$/.test(v) || /^https:\/\/[^\s]+$/.test(v);
const okDate = (v: string | null) => v === null || Number.isFinite(Date.parse(v));

function checkBanner(b: BannerContent, prefix: string, e: Record<string, string>, opts: { needsHeading: boolean }) {
  if (opts.needsHeading && b.enabled && !b.heading.trim()) e[`${prefix}.heading`] = "Add a heading, or switch the banner off.";
  if (b.heading.length > 120) e[`${prefix}.heading`] = "Keep the heading under 120 characters.";
  if (b.body.length > 300) e[`${prefix}.body`] = "Keep the text under 300 characters.";
  if (!okLink(b.cta_href)) e[`${prefix}.cta_href`] = "Use a site path like /search, or a full https:// link.";
  if (!okImage(b.image_url)) e[`${prefix}.image_url`] = "Pick an image from the media library.";
  if (b.image_url && !b.image_alt.trim()) e[`${prefix}.image_alt`] = "Describe the image for screen readers.";
  if (!okDate(b.starts_at) || !okDate(b.ends_at)) e[`${prefix}.schedule`] = "Check the dates.";
  if (b.starts_at && b.ends_at && Date.parse(b.ends_at) <= Date.parse(b.starts_at)) e[`${prefix}.schedule`] = "The end must be after the start.";
  if (b.countdown_to && !okDate(b.countdown_to)) e[`${prefix}.countdown_to`] = "Check the countdown date.";
}

function validate(key: ContentKey, value: unknown): Record<string, string> {
  const e: Record<string, string> = {};
  if (key === "homepage") {
    const v = value as HomepageContent;
    const known = Object.keys(HOME_SECTION_INFO);
    if (v.sections.length !== known.length || v.sections.some((s) => !known.includes(s.key))) e.sections = "Section list is out of date, reload the page.";
    if (!v.sections.some((s) => s.visible)) e.sections = "Keep at least one section visible.";
    if (!v.hero.heading.trim()) e["hero.heading"] = "The hero needs a heading.";
    if (v.hero.heading.length > 90) e["hero.heading"] = "Keep the heading under 90 characters.";
    if (v.hero.subheading.length > 220) e["hero.subheading"] = "Keep the intro under 220 characters.";
    if (!v.hero.cta_label.trim()) e["hero.cta_label"] = "Add button text.";
    if (!okLink(v.hero.cta_href)) e["hero.cta_href"] = "Use a site path like /search, or a full https:// link.";
    if (!okImage(v.hero.image_url)) e["hero.image_url"] = "Pick an image from the media library.";
    if (v.hero.image_url && !v.hero.image_alt.trim()) e["hero.image_alt"] = "Describe the photo for screen readers.";
    if (v.picks_slugs.length > 12) e.picks_slugs = "Up to 12 products.";
    if (v.curated_slugs.length > 12) e.curated_slugs = "Up to 12 products.";
    if (v.category_slugs.length > 8) e.category_slugs = "Up to 8 categories.";
  }
  if (key === "announcement") {
    const v = value as AnnouncementContent;
    if (v.enabled && !v.text.trim()) e.text = "Write the message, or switch the bar off.";
    if (v.text.length > 110) e.text = "Keep it under 110 characters so it fits on phones.";
    if (v.badge.length > 12) e.badge = "Keep the badge short, e.g. NEW.";
    if (!okLink(v.link)) e.link = "Use a site path like /search, or a full https:// link.";
    if (!okDate(v.starts_at) || !okDate(v.ends_at)) e.schedule = "Check the dates.";
    if (v.starts_at && v.ends_at && Date.parse(v.ends_at) <= Date.parse(v.starts_at)) e.schedule = "The end must be after the start.";
  }
  if (key === "banners") {
    const v = value as BannersContent;
    checkBanner(v.seasonal, "seasonal", e, { needsHeading: true });
    checkBanner(v.giftbox, "giftbox", e, { needsHeading: true });
  }
  if (key === "seo") {
    const v = value as SeoContent;
    for (const [path, s] of Object.entries(v)) {
      if (!SITE_PAGES.some((p) => p.path === path)) e[path] = "Unknown page.";
      if (s.title.length > 70) e[`${path}.title`] = "Keep titles to 70 characters.";
      if (s.description.length > 170) e[`${path}.description`] = "Keep descriptions to 170 characters.";
    }
  }
  if (key === "sharing") {
    const v = value as SharingContent;
    const check = (img: { image_url: string; image_alt: string }, prefix: string) => {
      if (!img.image_url) return;
      if (!okImage(img.image_url)) e[`${prefix}image_url`] = "Pick an image from the media library.";
      else if (!isOgFormat(img.image_url)) e[`${prefix}image_url`] = "Use a JPG or PNG. Facebook and WhatsApp don't always show WebP or AVIF.";
      if (!img.image_alt.trim()) e[`${prefix}image_alt`] = "Describe the image for screen readers.";
      if (img.image_alt.length > 160) e[`${prefix}image_alt`] = "Keep it under 160 characters.";
    };
    check(v, "");
    for (const [path, img] of Object.entries(v.pages ?? {})) {
      if (!SITE_PAGES.some((p) => p.path === path)) e[`pages.${path}`] = "Unknown page.";
      check(img, `pages.${path}.`);
    }
  }
  return e;
}

const LABEL: Record<ContentKey, string> = { homepage: "Homepage", announcement: "Announcement bar", banners: "Banners", seo: "Page SEO", sharing: "Social sharing" };

/** Save as draft (only staff see it) or publish (goes live). Every change is logged. */
export async function saveContent<K extends ContentKey>(key: K, value: ContentMap[K], publish: boolean): Promise<ContentResult> {
  const errors = validate(key, value);
  if (Object.keys(errors).length) return { success: false, error: "Please fix the highlighted fields.", fieldErrors: errors };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Your session has expired. Sign in again." };

  const now = new Date().toISOString();
  const json = value as unknown as Json;
  const { error } = publish
    ? await supabase.from("site_content").upsert({ key, draft: null, published: json, published_at: now, published_by: user.id, updated_at: now, updated_by: user.id })
    : await supabase.from("site_content").upsert({ key, draft: json, updated_at: now, updated_by: user.id });
  if (error) return { success: false, error: error.message };

  await supabase.from("admin_activity").insert({
    area: "content",
    action: `${publish ? "Published" : "Draft saved"} · ${LABEL[key]}`,
    actor_id: user.id,
  });
  if (publish) revalidateTag(CONTENT_TAG, "max");
  revalidatePath("/admin/content", "layout");
  return { success: true };
}

export async function discardDraft(key: ContentKey): Promise<ContentResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Your session has expired. Sign in again." };
  const { error } = await supabase.from("site_content").update({ draft: null, updated_at: new Date().toISOString(), updated_by: user.id }).eq("key", key);
  if (error) return { success: false, error: error.message };
  await supabase.from("admin_activity").insert({ area: "content", action: `Draft discarded · ${LABEL[key]}`, actor_id: user.id });
  revalidatePath("/admin/content", "layout");
  return { success: true };
}

/** Deletes a media file unless something still uses it. */
export async function deleteMedia(bucket: string, path: string, url: string): Promise<ContentResult> {
  if (!["site-media", "product-images"].includes(bucket)) return { success: false, error: "Unknown folder." };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { success: false, error: "Your session has expired. Sign in again." };

  const [{ count }, { data: content }] = await Promise.all([
    supabase.from("product_images").select("id", { count: "exact", head: true }).eq("url", url),
    supabase.from("site_content").select("key, draft, published"),
  ]);
  const inContent = (content ?? []).filter((c) => JSON.stringify([c.draft, c.published]).includes(url)).map((c) => LABEL[c.key as ContentKey]);
  if ((count ?? 0) > 0 || inContent.length)
    return {
      success: false,
      error: `Still in use${count ? ` by ${count} product photo${count === 1 ? "" : "s"}` : ""}${inContent.length ? ` in ${inContent.join(", ")}` : ""}. Replace it there first.`,
    };

  const { error } = await supabase.storage.from(bucket).remove([path]);
  if (error) return { success: false, error: error.message };
  await supabase.from("admin_activity").insert({ area: "content", action: `Deleted image ${path.split("/").pop()}`, actor_id: user.id });
  revalidatePath("/admin/content", "layout");
  return { success: true };
}

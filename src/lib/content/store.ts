import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { Metadata } from "next";
import { DEFAULT_CONTENT, SITE_PAGES, contentWithDefaults, type ContentMap, type SharingImage } from "@/lib/content/types";

export const CONTENT_TAG = "content";

/** Published website content, cached until an admin publishes (or 5 minutes, so schedules kick in). */
export const getSiteContentCached = unstable_cache(
  async (): Promise<ContentMap> => {
    try {
      const { data } = await createPublicClient().rpc("get_site_content");
      const by = new Map(((data ?? []) as { key: string; value: unknown }[]).map((r) => [r.key, r.value]));
      return {
        homepage: contentWithDefaults("homepage", by.get("homepage")),
        announcement: contentWithDefaults("announcement", by.get("announcement")),
        banners: contentWithDefaults("banners", by.get("banners")),
        seo: contentWithDefaults("seo", by.get("seo")),
        sharing: contentWithDefaults("sharing", by.get("sharing")),
      };
    } catch {
      return DEFAULT_CONTENT;
    }
  },
  ["site-content-v1"],
  { revalidate: 300, tags: [CONTENT_TAG] }
);

/** The sharing image for a page: its own override, else the site default. Null when none is set. */
export async function sharingImageFor(path?: string): Promise<SharingImage | null> {
  const { sharing } = await getSiteContentCached();
  const own = path ? sharing.pages?.[path] : undefined;
  if (own?.image_url) return own;
  return sharing.image_url ? { image_url: sharing.image_url, image_alt: sharing.image_alt } : null;
}

/** Open Graph + X card tags for a page. Pass `image` to use the page's own picture (e.g. a product photo). */
export async function sharingMeta(
  path: string,
  text: { title: string; description?: string },
  image?: SharingImage | null
): Promise<Pick<Metadata, "openGraph" | "twitter">> {
  const img = image?.image_url ? image : await sharingImageFor(path);
  const images = img ? [{ url: img.image_url, alt: img.image_alt || text.title }] : undefined;
  return {
    openGraph: { type: "website", siteName: "MIROON", locale: "bn_BD", url: path, title: text.title, description: text.description, images },
    twitter: { card: img ? "summary_large_image" : "summary", title: text.title, description: text.description, images: img ? [img.image_url] : undefined },
  };
}

/** Merge admin SEO for a path over the page's own title/description, plus its sharing tags. */
export async function seoFor(path: string, fallback: { title?: string; description?: string }): Promise<Metadata> {
  const { seo } = await getSiteContentCached();
  const s = seo[path];
  const page = SITE_PAGES.find((p) => p.path === path);
  const titleText = s?.title?.trim() || fallback.title || page?.defaultTitle || "MIROON";
  const description = s?.description?.trim() || fallback.description || page?.defaultDescription || undefined;
  return {
    title: s?.title?.trim() ? { absolute: s.title.trim() } : fallback.title,
    description,
    ...(await sharingMeta(path, { title: titleText, description })),
  };
}

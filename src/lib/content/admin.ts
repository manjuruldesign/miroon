import "server-only";
import { createClient } from "@/lib/supabase/server";
import { contentWithDefaults, type ContentKey, type ContentMap } from "@/lib/content/types";

export interface ContentState<K extends ContentKey> {
  /** What the editor shows: the draft if there is one, else what's live. */
  working: ContentMap[K];
  live: ContentMap[K];
  hasDraft: boolean;
  publishedAt: string | null;
  publishedBy: string | null;
  updatedAt: string | null;
}

export async function getContentState<K extends ContentKey>(key: K): Promise<ContentState<K>> {
  const supabase = await createClient();
  const [{ data }, staff] = await Promise.all([
    supabase.from("site_content").select("*").eq("key", key).maybeSingle(),
    supabase.from("profiles").select("id, full_name"),
  ]);
  const live = contentWithDefaults(key, data?.published);
  const draft = data?.draft ? contentWithDefaults(key, data.draft) : null;
  const who = data?.published_by ? (staff.data ?? []).find((p) => p.id === data.published_by)?.full_name ?? "Staff" : null;
  return {
    working: draft ?? live,
    live,
    hasDraft: Boolean(draft) && JSON.stringify(draft) !== JSON.stringify(live),
    publishedAt: data?.published_at ?? null,
    publishedBy: who,
    updatedAt: data?.updated_at ?? null,
  };
}

export async function getAllContentStates() {
  const [homepage, announcement, banners, seo, sharing] = await Promise.all([
    getContentState("homepage"),
    getContentState("announcement"),
    getContentState("banners"),
    getContentState("seo"),
    getContentState("sharing"),
  ]);
  return { homepage, announcement, banners, seo, sharing };
}

export interface MediaFile {
  bucket: string;
  path: string;
  name: string;
  url: string;
  size: number;
  type: string;
  created_at: string;
}

/** Files in the public image buckets (site media + product photos). */
export async function listMedia(): Promise<{ files: MediaFile[]; error: string | null }> {
  const supabase = await createClient();
  const out: MediaFile[] = [];
  let error: string | null = null;
  const walk = async (bucket: string, prefix: string, depth: number) => {
    const { data, error: e } = await supabase.storage.from(bucket).list(prefix, { limit: 1000, sortBy: { column: "created_at", order: "desc" } });
    if (e) {
      error = e.message;
      return;
    }
    for (const f of data ?? []) {
      const path = prefix ? `${prefix}/${f.name}` : f.name;
      if (!f.id) {
        if (depth < 2) await walk(bucket, path, depth + 1);
        continue;
      }
      if (f.name === ".emptyFolderPlaceholder") continue;
      out.push({
        bucket,
        path,
        name: f.name,
        url: supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl,
        size: (f.metadata?.size as number) ?? 0,
        type: (f.metadata?.mimetype as string) ?? "",
        created_at: f.created_at ?? "",
      });
    }
  };
  await Promise.all([walk("site-media", "", 0), walk("product-images", "", 0)]);
  out.sort((a, b) => b.created_at.localeCompare(a.created_at));
  return { files: out, error };
}

/** Where each image URL is used (product photos and published/draft content), for safe deletion. */
export async function mediaUsage(): Promise<Map<string, string[]>> {
  const supabase = await createClient();
  const [imgs, content] = await Promise.all([
    supabase.from("product_images").select("url, products(name)"),
    supabase.from("site_content").select("key, draft, published"),
  ]);
  const used = new Map<string, string[]>();
  const add = (url: string, where: string) => used.set(url, [...(used.get(url) ?? []), where]);
  for (const r of imgs.data ?? []) {
    const p = r.products as unknown as { name: string } | { name: string }[] | null;
    add(r.url, `Product · ${(Array.isArray(p) ? p[0]?.name : p?.name) ?? "product"}`);
  }
  for (const c of content.data ?? []) {
    const text = JSON.stringify([c.draft, c.published]);
    for (const m of text.matchAll(/https?:\/\/[^"\\]+/g)) add(m[0], `Content · ${c.key}`);
  }
  return used;
}

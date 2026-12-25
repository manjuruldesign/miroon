import { getContentState, listMedia } from "@/lib/content/admin";
import { SharingEditor } from "@/components/admin/content/sharing-editor";
import { SITE_PAGES } from "@/lib/content/types";

export const metadata = { title: "Social sharing" };

export default async function SharingPage() {
  const [state, seo, media] = await Promise.all([getContentState("sharing"), getContentState("seo"), listMedia()]);
  const pageText = Object.fromEntries(
    SITE_PAGES.map((p) => {
      const s = seo.live[p.path];
      return [p.path, { title: s?.title?.trim() || p.defaultTitle, description: s?.description?.trim() || p.defaultDescription }];
    })
  );
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <SharingEditor
        state={state}
        pageText={pageText}
        media={media.files.map((f) => ({ url: f.url, name: f.name, size: f.size }))}
      />
    </div>
  );
}

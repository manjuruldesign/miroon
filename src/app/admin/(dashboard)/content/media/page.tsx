import { listMedia, mediaUsage } from "@/lib/content/admin";
import { ContentHeader } from "@/components/admin/content/content-header";
import { MediaLibrary } from "@/components/admin/content/media-library";

export default async function MediaPage() {
  const [{ files, error }, usage] = await Promise.all([listMedia(), mediaUsage()]);
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <ContentHeader title="Media" subtitle={`${files.length} images · banners, pages and product photos`} active="media" counts={{ media: files.length }} />
      {error && <p className="rounded-[var(--radius-2xl)] bg-[var(--color-error-50)] px-4 py-3 text-[length:var(--text-sm)] text-[var(--color-error-600)]">Couldn&apos;t load every folder: {error}</p>}
      <MediaLibrary files={files.map((f) => ({ ...f, usedIn: usage.get(f.url) ?? [] }))} />
    </div>
  );
}

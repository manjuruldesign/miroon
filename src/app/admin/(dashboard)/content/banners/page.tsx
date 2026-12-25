import { getContentState, listMedia } from "@/lib/content/admin";
import { ContentHeader } from "@/components/admin/content/content-header";
import { AnnouncementEditor, CampaignBannersEditor } from "@/components/admin/content/banners-editor";

export default async function BannersPage() {
  const [announcement, banners, media] = await Promise.all([getContentState("announcement"), getContentState("banners"), listMedia()]);
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <ContentHeader title="Banners" subtitle="Announcement bar and campaign banners, with start and end dates" active="banners" />
      <AnnouncementEditor state={announcement} />
      <CampaignBannersEditor state={banners} media={media.files.map((f) => ({ url: f.url, name: f.name }))} />
    </div>
  );
}

import Link from "next/link";
import { Calendar, DocumentText, Edit, Image as ImageIcon } from "@/lib/iconsax";
import { getAllContentStates, listMedia, mediaUsage } from "@/lib/content/admin";
import { listAdminActivity } from "@/lib/settings/admin";
import { SITE_PAGES, scheduleState } from "@/lib/content/types";
import { requestTime } from "@/lib/content/time";
import { ContentHeader } from "@/components/admin/content/content-header";
import { SectionCard, StatCard, smallBtn } from "@/components/admin/customers/ui";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export default async function ContentOverviewPage() {
  const [states, media, usage, { rows: activity }] = await Promise.all([
    getAllContentStates(),
    listMedia(),
    mediaUsage(),
    listAdminActivity({ area: "content", limit: 8 }),
  ]);
  const now = requestTime();
  const live = { homepage: states.homepage.live, announcement: states.announcement.live, banners: states.banners.live, seo: states.seo.live };
  const drafts = (Object.entries(states) as [string, { hasDraft: boolean }][]).filter(([, s]) => s.hasDraft).map(([k]) => k);

  const schedulable = [
    { name: "Announcement bar", item: live.announcement, href: "/admin/content/banners" },
    { name: "Seasonal banner", item: live.banners.seasonal, href: "/admin/content/banners" },
    { name: "Gift box banner", item: live.banners.giftbox, href: "/admin/content/banners" },
  ];
  const scheduled = schedulable.filter((s) => scheduleState(s.item, now) === "Scheduled");
  const liveCount = schedulable.filter((s) => scheduleState(s.item, now) === "Live").length;
  const ended = schedulable.filter((s) => scheduleState(s.item, now) === "Ended");

  const seoMissing = SITE_PAGES.filter((p) => !(live.seo[p.path]?.description?.trim() || p.defaultDescription));
  const unused = media.files.filter((f) => f.bucket === "site-media" && !usage.get(f.url)?.length);
  const attention = [
    ...(!states.sharing.live.image_url ? [{ title: "No social sharing image", detail: "Shared links show without a picture", href: "/admin/content/sharing", action: "Add" }] : []),
    ...(seoMissing.length ? [{ title: `${seoMissing.length} page${seoMissing.length === 1 ? "" : "s"} without a meta description`, detail: seoMissing.map((p) => p.name).join(", "), href: "/admin/content/pages", action: "Review" }] : []),
    ...(ended.length ? [{ title: `${ended.length} banner${ended.length === 1 ? "" : "s"} past the end date`, detail: ended.map((e) => e.name).join(", "), href: "/admin/content/banners", action: "Update" }] : []),
    ...(drafts.length ? [{ title: `${drafts.length} unpublished draft${drafts.length === 1 ? "" : "s"}`, detail: drafts.join(", "), href: `/admin/content/${drafts[0] === "seo" ? "pages" : drafts[0] === "announcement" ? "banners" : drafts[0]}`, action: "Open" }] : []),
    ...(unused.length ? [{ title: `${unused.length} uploaded image${unused.length === 1 ? "" : "s"} not used`, detail: "Safe to delete if you don't need them", href: "/admin/content/media", action: "Media" }] : []),
  ];

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <ContentHeader
        title="Content"
        subtitle="Website content for miroon.example.com · homepage, banners, page SEO, social sharing and images"
        active="overview"
        counts={{ media: media.files.length }}
        actions={
          <>
            <Link href="/admin/content/media" className={buttonVariants({ variant: "secondary" })}>Upload media</Link>
            <Link href="/admin/content/homepage" className={buttonVariants({})}>Edit homepage</Link>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-[var(--spacing-md)] lg:grid-cols-4">
        <StatCard icon={DocumentText} label="Pages with SEO" value={`${SITE_PAGES.length - seoMissing.length}/${SITE_PAGES.length}`} caption="Title and description set" />
        <StatCard icon={Edit} label="Drafts" value={drafts.length} caption={drafts.length ? "Not published yet" : "Everything is live"} />
        <StatCard icon={Calendar} label="Banners live" value={liveCount} caption={scheduled.length ? `${scheduled.length} scheduled` : "Nothing scheduled"} />
        <StatCard icon={ImageIcon} label="Images" value={media.files.length} caption={`${unused.length} not used`} />
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-md)] lg:grid-cols-[1fr_360px]">
        <SectionCard title="Content activity" subtitle="Edits and publishing, newest first" action={<Link href="/admin/settings/activity?area=content" className={smallBtn}>View all</Link>}>
          {activity.length === 0 ? (
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No content changes yet. The site is showing its original content.</p>
          ) : (
            <ol className="flex flex-col">
              {activity.map((a, i) => (
                <li key={a.id} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < activity.length - 1 && <span className="absolute left-[3.5px] top-3 h-full w-px bg-[var(--color-border-default)]" aria-hidden />}
                  <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", a.action.startsWith("Published") ? "bg-[var(--color-success-500)]" : "bg-[var(--color-neutral-300)]")} />
                  <div>
                    <p className="text-[length:var(--text-sm)] font-medium">{a.action}</p>
                    <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{a.actor} · {new Date(a.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </SectionCard>
        <div className="flex flex-col gap-[var(--spacing-md)]">
          <SectionCard title="Coming up" subtitle="Scheduled to go live" action={<Link href="/admin/content/banners" className={smallBtn}>Schedule</Link>}>
            {scheduled.length === 0 ? (
              <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">Nothing scheduled.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {scheduled.map((s) => (
                  <li key={s.name} className="flex items-center justify-between text-[length:var(--text-sm)]">
                    <span>{s.name}</span>
                    <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{new Date(s.item.starts_at!).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
          <SectionCard title="Needs attention">
            {attention.length === 0 ? (
              <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">All good.</p>
            ) : (
              <ul className="flex flex-col gap-3">
                {attention.map((a) => (
                  <li key={a.title} className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[length:var(--text-sm)] font-medium">{a.title}</p>
                      <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{a.detail}</p>
                    </div>
                    <Link href={a.href} className="shrink-0 rounded-full bg-[var(--color-warning-100)] px-2 py-0.5 text-[length:var(--text-xs)] font-medium text-[var(--color-warning-800)]">{a.action}</Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

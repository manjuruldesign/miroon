import Link from "next/link";
import { Add, ArrowLeft2, ArrowRight2, Gift } from "@/lib/iconsax";
import { cn } from "@/lib/cn";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/admin/empty-state";
import { ListBody, ListPagination, paginate } from "@/components/admin/list-frame";
import { ProductThumb } from "@/components/admin/product-thumb";
import { RouteDrawer } from "@/components/admin/route-drawer";
import { priceRange } from "@/components/admin/products/category-card";
import { GiftDesignForm } from "@/components/admin/gifts/design-form";
import { GiftItemForm } from "@/components/admin/gifts/item-form";
import { GiftTemplateForm } from "@/components/admin/gifts/template-form";
import { listGiftItems, type AdminGiftItem } from "@/lib/gifts/admin";
import { giftHref } from "@/lib/gifts/shared";

export const metadata = { title: "Custom gifts" };

type Sp = { item?: string; tab?: string; page?: string; create?: string; edit?: string; design?: string; template?: string };

const PAGE = "flex flex-col gap-[var(--spacing-xl)]";
const PANEL = "rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]";
const TITLE = "text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)]";
const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;
const liveDesigns = (i: AdminGiftItem) => i.designs.filter((d) => d.status === "active").length;

export default async function AdminGiftsPage({ searchParams }: { searchParams: Promise<Sp> }) {
  const sp = await searchParams;
  const { items, error } = await listGiftItems();
  const item = sp.item ? items.find((i) => i.id === sp.item) : undefined;
  if (item) return <ItemView item={item} sp={sp} />;

  return (
    <div className={PAGE}>
      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <h1 className={TITLE}>Custom gifts</h1>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">Gifts customers personalise and order.</p>
        </div>
        <LinkButton href="/admin/gifts?create=item" scroll={false} size="small">
          <Add size={18} color="currentColor" /> Add gift
        </LinkButton>
      </div>
      {error || sp.item || items.length === 0 ? (
        <section className={PANEL}>
          {error ? (
            <EmptyState icon={Gift} title="Couldn't load gifts" description={error} />
          ) : sp.item ? (
            <EmptyState icon={Gift} title="Gift not found" description="It may have been removed." actionLabel="All gifts" actionHref="/admin/gifts" />
          ) : (
            <EmptyState icon={Gift} title="No gifts yet" description="Add a gift, then its designs and templates." actionLabel="Add gift" actionHref="/admin/gifts?create=item" />
          )}
        </section>
      ) : (
        <ul className="grid grid-cols-1 gap-[var(--spacing-lg)] sm:grid-cols-2 xl:grid-cols-3">
          {items.map((i) => (
            <li key={i.id}>
              <ItemCard item={i} />
            </li>
          ))}
        </ul>
      )}
      {sp.create === "item" ? (
        <RouteDrawer title="Add gift" closeHref="/admin/gifts">
          <GiftItemForm cancelHref="/admin/gifts" />
        </RouteDrawer>
      ) : null}
    </div>
  );
}

function StoreBadge({ item }: { item: AdminGiftItem }) {
  if (!item.active) return <Badge tone="neutral">Hidden</Badge>;
  return liveDesigns(item) > 0 ? <Badge tone="success">In the store</Badge> : <Badge tone="warning">Needs a design</Badge>;
}

function ItemCard({ item }: { item: AdminGiftItem }) {
  const photos = item.designs.flatMap((d) => d.images[0]?.url ?? []).slice(0, 3);
  return (
    <Link
      href={`/admin/gifts?item=${item.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)] transition-shadow hover:shadow-[var(--shadow-lg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]"
    >
      <div className="flex aspect-[16/9] gap-[2px] overflow-hidden bg-[var(--color-bg-secondary)]">
        {photos.length ? (
          // eslint-disable-next-line @next/next/no-img-element -- admin thumbnails from storage
          photos.map((src) => <img key={src} src={src} alt="" loading="lazy" className="h-full min-w-0 flex-1 object-cover" />)
        ) : (
          <span className="flex flex-1 items-center justify-center text-[var(--color-text-tertiary)]">
            <Gift size={32} variant="Bulk" color="currentColor" />
          </span>
        )}
      </div>
      <div className="flex flex-1 items-start justify-between gap-2 p-[var(--spacing-xl)]">
        <div className="flex min-w-0 flex-col items-start gap-[var(--spacing-md)]">
          <div className="min-w-0">
            <h2 className="truncate text-[length:var(--text-lg)] font-medium">{item.name}</h2>
            <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
              {plural(item.designs.length, "design")} · {plural(item.templates.length, "template")}
            </p>
          </div>
          <StoreBadge item={item} />
        </div>
        <ArrowRight2 size={20} color="currentColor" className="mt-1 shrink-0 text-[var(--color-text-tertiary)]" />
      </div>
    </Link>
  );
}

function ItemView({ item, sp }: { item: AdminGiftItem; sp: Sp }) {
  const tab = sp.tab === "templates" ? "templates" : "designs";
  const href = (extra: Record<string, string> = {}, t = tab) => `/admin/gifts?${new URLSearchParams({ item: item.id, ...(t === "templates" ? { tab: t } : {}), ...extra })}`;
  const list = paginate<{ id: string }>(tab === "designs" ? item.designs : item.templates, sp.page);
  const shown = new Set(list.rows.map((r) => r.id));
  const paged = list.page > 1 ? { page: String(list.page) } : undefined;
  const back = href(paged);
  const noun = tab === "designs" ? "design" : "template";
  const addHref = href({ ...paged, [noun]: "new" });
  const design = item.designs.find((d) => d.id === sp.design);
  const template = item.templates.find((t) => t.id === sp.template);
  const th = "px-3 py-3 font-medium first:pl-[var(--spacing-xl)]";
  const td = "truncate px-3 py-3 text-[var(--color-text-secondary)]";
  const row = "relative border-t border-[var(--color-border-default)] hover:bg-[var(--color-bg-secondary)]";
  const open = "font-medium text-[var(--color-text-primary)] after:absolute after:inset-0 after:content-['']";

  return (
    <div className={PAGE}>
      <Link href="/admin/gifts" className="flex w-fit items-center gap-1 text-[length:var(--text-sm)] text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]">
        <ArrowLeft2 size={16} color="currentColor" /> All gifts
      </Link>
      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div className="flex flex-wrap items-center gap-[var(--spacing-md)]">
          <h1 className={TITLE}>{item.name}</h1>
          <StoreBadge item={item} />
        </div>
        <div className="flex flex-wrap gap-[var(--spacing-md)]">
          {item.active && liveDesigns(item) > 0 ? (
            <LinkButton href={giftHref({ item: item.slug })} target="_blank" size="small" variant="secondary">
              View on site
            </LinkButton>
          ) : null}
          <LinkButton href={href({ ...paged, edit: "1" })} scroll={false} size="small" variant="secondary">
            Edit gift
          </LinkButton>
          <LinkButton href={addHref} scroll={false} size="small">
            <Add size={18} color="currentColor" /> Add {noun}
          </LinkButton>
        </div>
      </div>

      <section className={cn("flex flex-col overflow-hidden", PANEL)}>
        <nav aria-label="Gift sections" className="flex border-b border-[var(--color-border-default)] px-[var(--spacing-md)]">
          {(["designs", "templates"] as const).map((t) => (
            <Link
              key={t}
              href={href({}, t)}
              scroll={false}
              aria-current={t === tab ? "page" : undefined}
              className={cn(
                "-mb-px border-b-2 px-[var(--spacing-lg)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] font-medium",
                t === tab ? "border-[var(--color-brand-bg)] text-[var(--color-text-primary)]" : "border-transparent text-[var(--color-text-tertiary)] hover:text-[var(--color-text-primary)]"
              )}
            >
              {t === "designs" ? `Designs (${item.designs.length})` : `Templates (${item.templates.length})`}
            </Link>
          ))}
        </nav>
        <ListBody empty={list.total === 0}>
          {list.total === 0 ? (
            <EmptyState
              icon={Gift}
              title={`No ${noun}s yet`}
              description={tab === "designs" ? "Add one with a photo to open this gift in the store." : "Add ready wording customers can fill in."}
              actionLabel={`Add ${noun}`}
              actionHref={addHref}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] table-fixed text-left text-[length:var(--text-sm)]">
                <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
                  {tab === "designs" ? (
                    <tr>
                      <th className={th}>Design</th>
                      <th className={cn(th, "w-[130px]")}>Status</th>
                      <th className={cn(th, "w-[110px]")}>Sizes</th>
                      <th className={cn(th, "w-[180px] pr-[var(--spacing-xl)] text-right")}>Price</th>
                    </tr>
                  ) : (
                    <tr>
                      <th className={th}>Template</th>
                      <th className={cn(th, "w-[130px]")}>Status</th>
                      <th className={cn(th, "w-[110px]")}>Fields</th>
                      <th className={cn(th, "w-[220px]")}>Works with</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                  {tab === "designs"
                    ? item.designs
                        .filter((d) => shown.has(d.id))
                        .map((d) => {
                          const prices = d.options.filter((o) => o.active).map((o) => o.price);
                          return (
                            <tr key={d.id} className={row}>
                              <td className="py-3 pl-[var(--spacing-xl)] pr-3">
                                <span className="flex items-center gap-3">
                                  <ProductThumb src={d.images[0]?.url} />
                                  <Link href={href({ ...paged, design: d.id })} scroll={false} className={cn("truncate", open)}>
                                    {d.name}
                                  </Link>
                                </span>
                              </td>
                              <td className="px-3 py-3">{d.status === "active" ? <Badge tone="success">Live</Badge> : <Badge tone="neutral">{d.status === "draft" ? "Draft" : "Archived"}</Badge>}</td>
                              <td className={td}>{prices.length}</td>
                              <td className={cn(td, "pr-[var(--spacing-xl)] text-right tabular-nums")}>{prices.length ? priceRange(Math.min(...prices), Math.max(...prices)) : "No price"}</td>
                            </tr>
                          );
                        })
                    : item.templates
                        .filter((t) => shown.has(t.id))
                        .map((t) => (
                          <tr key={t.id} className={cn(row, "h-16")}>
                            <td className="truncate py-3 pl-[var(--spacing-xl)] pr-3">
                              <Link href={href({ ...paged, template: t.id })} scroll={false} className={open}>
                                {t.name}
                              </Link>
                            </td>
                            <td className="px-3 py-3">{t.active ? <Badge tone="success">Live</Badge> : <Badge tone="neutral">Hidden</Badge>}</td>
                            <td className={td}>{t.fields.length}</td>
                            <td className={td}>{t.designId ? (item.designs.find((d) => d.id === t.designId)?.name ?? "One design") : "All designs"}</td>
                          </tr>
                        ))}
                </tbody>
              </table>
            </div>
          )}
        </ListBody>
        <ListPagination page={list.page} pages={list.pages} total={list.total} noun={noun} hrefFor={(n) => href({ page: String(n) })} />
      </section>

      {sp.edit ? (
        <RouteDrawer title="Edit gift" closeHref={back}>
          <GiftItemForm item={item} cancelHref={back} />
        </RouteDrawer>
      ) : design || sp.design === "new" ? (
        <RouteDrawer title={design?.name ?? "Add design"} closeHref={back}>
          <GiftDesignForm key={design?.id ?? "new"} itemId={item.id} design={design} backHref={back} />
        </RouteDrawer>
      ) : template || sp.template === "new" ? (
        <RouteDrawer title={template?.name ?? "Add template"} closeHref={back}>
          <GiftTemplateForm key={template?.id ?? "new"} itemId={item.id} template={template} designs={item.designs.map(({ id, name }) => ({ id, name }))} backHref={back} />
        </RouteDrawer>
      ) : null}
    </div>
  );
}

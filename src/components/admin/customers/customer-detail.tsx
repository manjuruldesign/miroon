import Link from "next/link";
import { Calendar, Chart, ReceiptText, Wallet } from "@/lib/iconsax";
import { getCustomerDetail, orderRef } from "@/lib/customers/queries";
import { CHANNEL_LABEL, SEGMENT_LABEL, SOURCE_LABEL, type ContactChannel } from "@/lib/customers/types";
import { LinkButton, buttonVariants } from "@/components/ui/button";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import {
  CARD,
  SectionCard,
  SegmentBadge,
  StatCard,
  bdt,
  dateTime,
  shortDate,
  smallBtn,
} from "@/components/admin/customers/ui";
import {
  AddressManager,
  CustomerDangerZone,
  LogContactButton,
  NotesPanel,
} from "@/components/admin/customers/customer-panels";
import { cn } from "@/lib/cn";
import { CustomerForm } from "@/components/admin/customers/customer-form";

type Tab = "overview" | "orders" | "addresses" | "notes" | "communication" | "activity" | "edit";

const STATUS_TONE: Record<string, BadgeTone> = {
  pending: "neutral",
  confirmed: "brand",
  shipped: "brand",
  delivered: "success",
  cancelled: "error",
  returned: "warning",
};
const PAY_TONE: Record<string, BadgeTone> = { unpaid: "warning", partial: "warning", paid: "success", refunded: "neutral" };
const PAY_METHOD: Record<string, string> = { cod: "COD", bkash: "bKash", nagad: "Nagad", card: "Card" };

const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "").replace(/^0/, "880")}`;

/**
 * A customer's profile (overview, orders, addresses, notes, communication, activity, edit),
 * shown in the route drawer over the Customers list. `baseHref` is the list URL with
 * `customer=<id>`; tabs add `ctab=`.
 */
export type CustomerDetailData = NonNullable<Awaited<ReturnType<typeof getCustomerDetail>>>;

export function CustomerDetail({
  c,
  tabParam,
  notice,
  baseHref,
}: {
  c: CustomerDetailData;
  tabParam?: string;
  notice?: "created" | "saved";
  baseHref: string;
}) {
  const id = c.row.id;
  const tabHref = (t: Tab | "edit") => (t === "overview" ? baseHref : `${baseHref}&ctab=${t}`);
  const sp = { tab: tabParam };
  const tab = (["overview", "orders", "addresses", "notes", "communication", "activity", "edit"].includes(sp.tab ?? "") ? sp.tab : "overview") as Tab;
  const r = c.row;
  const contacts = c.activity.filter((a) => a.kind === "contact");
  const pinned = c.notes.find((n) => n.pinned);
  const delivered = c.orders.filter((o) => o.status === "delivered");
  const refunded = c.orders.filter((o) => o.payment_status === "refunded");
  const addressViews = c.addresses.map((a) => ({
    id: a.id,
    label: a.label,
    district: a.district,
    area: a.area ?? "",
    address: a.address,
    landmark: a.landmark ?? "",
    is_default: a.is_default,
    usedIn: c.orders.filter((o) => o.shipping_address && o.shipping_address.includes(a.address.slice(0, 24))).length,
  }));

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "overview", label: "Overview" },
    { key: "orders", label: "Orders", count: c.orders.length },
    { key: "addresses", label: "Addresses", count: c.addresses.length },
    { key: "notes", label: "Notes", count: c.notes.length },
    { key: "communication", label: "Communication", count: contacts.length },
    { key: "activity", label: "Activity" },
  ];

  const ordersTable = (list: typeof c.orders) =>
    list.length === 0 ? (
      <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No orders yet.</p>
    ) : (
      <div className="-mx-[var(--spacing-xl)] overflow-x-auto">
        <table className="w-full min-w-[760px] text-left">
          <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
            <tr>
              <th className="px-[var(--spacing-xl)] py-2.5 font-medium">Order</th>
              <th className="px-3 py-2.5 font-medium">Items</th>
              <th className="px-3 py-2.5 font-medium">Order status</th>
              <th className="px-3 py-2.5 font-medium">Payment</th>
              <th className="px-[var(--spacing-xl)] py-2.5 text-right font-medium">Value</th>
            </tr>
          </thead>
          <tbody className="text-[length:var(--text-sm)]">
            {list.map((o) => (
              <tr key={o.id} className="border-t border-[var(--color-border-default)] hover:bg-[var(--color-bg-secondary)]">
                <td className="px-[var(--spacing-xl)] py-3">
                  <Link href={`/admin/orders/${o.id}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                    #{orderRef(o.id)}
                  </Link>
                  <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{dateTime(o.placed_at)}</p>
                </td>
                <td className="max-w-[300px] px-3 py-3">
                  <p className="truncate text-[var(--color-text-primary)]">{o.itemSummary}</p>
                  <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                    {o.itemCount} item{o.itemCount === 1 ? "" : "s"}
                  </p>
                </td>
                <td className="px-3 py-3">
                  <Badge tone={STATUS_TONE[o.status] ?? "neutral"} className="capitalize">
                    {o.status}
                  </Badge>
                </td>
                <td className="px-3 py-3">
                  <Badge tone={PAY_TONE[o.payment_status] ?? "neutral"}>
                    {o.payment_status === "unpaid" ? "Due" : o.payment_status[0].toUpperCase() + o.payment_status.slice(1)}
                    {o.payment_method ? ` · ${PAY_METHOD[o.payment_method] ?? o.payment_method}` : ""}
                  </Badge>
                </td>
                <td
                  className={cn(
                    "px-[var(--spacing-xl)] py-3 text-right font-medium",
                    ["cancelled", "returned"].includes(o.status) || o.payment_status === "refunded"
                      ? "text-[var(--color-text-tertiary)] line-through"
                      : "text-[var(--color-text-primary)]"
                  )}
                >
                  {bdt(o.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );

  const timeline = (items: typeof c.activity) =>
    items.length === 0 ? (
      <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">Nothing logged yet.</p>
    ) : (
      <ol className="flex flex-col">
        {items.map((a, i) => (
          <li key={a.id} className="relative flex gap-3 pb-5 last:pb-0">
            {i < items.length - 1 && <span className="absolute left-[3.5px] top-3 h-full w-px bg-[var(--color-border-default)]" aria-hidden />}
            <span
              className={cn(
                "mt-1.5 size-2 shrink-0 rounded-full",
                a.kind === "contact" ? "bg-[var(--color-brand-500)]" : a.kind === "merged" ? "bg-[var(--color-warning-500)]" : "bg-[var(--color-neutral-300)]"
              )}
            />
            <div className="flex flex-col gap-0.5">
              <span className="text-[length:var(--text-sm)] font-medium text-[var(--color-text-primary)]">
                {a.kind === "contact" && a.channel
                  ? `${a.direction === "inbound" ? "From customer" : "To customer"} · ${CHANNEL_LABEL[a.channel as ContactChannel] ?? a.channel}: `
                  : ""}
                {a.summary}
              </span>
              <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                {a.actor} · {dateTime(a.created_at)}
              </span>
              {a.detail && <span className="whitespace-pre-line text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{a.detail}</span>}
            </div>
          </li>
        ))}
      </ol>
    );

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      {notice && (
        <div role="status" className="rounded-[var(--radius-2xl)] border border-[var(--color-success-300)] bg-[var(--color-success-50)] px-[var(--spacing-xl)] py-3 text-[length:var(--text-sm)] text-[var(--color-success-800)]">
          {notice === "created" ? `${r.name} was added.` : "Changes saved."}
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SegmentBadge segment={r.segment} />
            <Badge tone={r.status === "active" ? "success" : "neutral"} className="capitalize">
              {r.status}
            </Badge>
            {r.possibleDuplicate && (
              <Link href="/admin/customers/duplicates">
                <Badge tone="warning">Possible duplicate</Badge>
              </Link>
            )}
          </div>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            {r.code} · customer since {shortDate(r.createdAt)} · {r.source === "website" ? "website account" : `added via ${SOURCE_LABEL[r.source]}${c.createdByName ? ` by ${c.createdByName}` : ""}`}
          </p>
        </div>
        <div className="flex flex-wrap gap-[var(--spacing-md)]">
          {r.phone && (
            <>
              <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className={buttonVariants({ variant: "secondary" })}>
                Call
              </a>
              <a href={waLink(r.phone)} target="_blank" rel="noreferrer" className={buttonVariants({ variant: "secondary" })}>
                WhatsApp
              </a>
            </>
          )}
          {r.status !== "merged" && (
            <LinkButton href={tabHref("edit")} variant="secondary">
              Edit
            </LinkButton>
          )}
        </div>
      </div>

      <nav aria-label="Customer sections" className={cn(CARD, "flex gap-1 overflow-x-auto px-[var(--spacing-xl)]")}>
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={tabHref(t.key)} scroll={false}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "-mb-px flex shrink-0 items-center gap-2 border-b-2 px-[var(--spacing-lg)] py-[var(--spacing-lg)] text-[length:var(--text-sm)] font-medium",
              tab === t.key ? "border-[var(--color-brand-bg)] text-[var(--color-brand-text)]" : "border-transparent text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]"
            )}
          >
            {t.label}
            {t.count ? <span className="rounded-full bg-[var(--color-neutral-100)] px-1.5 text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">{t.count}</span> : null}
          </Link>
        ))}
      </nav>

      {tab === "overview" && (
        <>
          <div className="grid grid-cols-2 gap-[var(--spacing-md)] @4xl:grid-cols-4">
            <StatCard
              icon={Wallet}
              label="Net spent"
              value={bdt(r.netSpent)}
              caption={refunded.length ? `${refunded.length} refunded order${refunded.length === 1 ? "" : "s"} excluded` : "Delivered orders"}
            />
            <StatCard
              icon={ReceiptText}
              label="Orders"
              value={r.orderCount}
              caption={`${delivered.length} delivered${r.openOrders ? ` · ${r.openOrders} open` : ""}`}
            />
            <StatCard icon={Chart} label="Avg. order value" value={bdt(r.completedOrders ? r.netSpent / r.completedOrders : 0)} caption="Net spent ÷ completed orders" />
            <StatCard icon={Calendar} label="Last order" value={r.lastOrderAt ? shortDate(r.lastOrderAt).replace(/ \d{4}$/, "") : "—"} caption={r.lastOrderAt ? shortDate(r.lastOrderAt) : "No orders yet"} />
          </div>

          <div className="grid grid-cols-1 gap-[var(--spacing-md)] @4xl:grid-cols-[1fr_360px]">
            <div className="flex flex-col gap-[var(--spacing-md)]">
              <SectionCard
                title="Activity"
                subtitle="Profile changes and contact, newest first"
                action={<Link href={tabHref("activity")} className={smallBtn}>All activity</Link>}
              >
                {timeline(c.activity.slice(0, 6))}
              </SectionCard>
              <SectionCard
                title="Orders"
                subtitle={`Latest ${Math.min(4, c.orders.length)} of ${c.orders.length} · values are kept as they were at the time of the order`}
                action={c.orders.length > 4 ? <Link href={tabHref("orders")} className={smallBtn}>View all {c.orders.length}</Link> : undefined}
              >
                {ordersTable(c.orders.slice(0, 4))}
              </SectionCard>
            </div>

            <div className="flex flex-col gap-[var(--spacing-md)]">
              <SectionCard title="Contact" action={r.status !== "merged" ? <Link href={tabHref("edit")} className={smallBtn}>Edit</Link> : undefined}>
                <dl className="flex flex-col gap-3 text-[length:var(--text-sm)]">
                  <div>
                    <dt className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Phone</dt>
                    <dd className="font-medium text-[var(--color-text-primary)]">{r.phone ?? "—"}{r.phone && " · used for delivery"}</dd>
                  </div>
                  {c.altPhone && (
                    <div>
                      <dt className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Alternate phone</dt>
                      <dd className="font-medium text-[var(--color-text-primary)]">{c.altPhone}</dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Email</dt>
                    <dd className="font-medium text-[var(--color-text-primary)]">{r.email ?? "—"}</dd>
                  </div>
                  {c.socialHandle && (
                    <div className="flex items-center justify-between gap-2 rounded-[var(--radius-xl)] bg-[var(--color-bg-secondary)] p-3">
                      <span className="text-[var(--color-text-primary)]">{c.socialHandle}</span>
                      <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Unverified</span>
                    </div>
                  )}
                </dl>
              </SectionCard>

              <SectionCard
                title="Delivery addresses"
                subtitle={`${c.addresses.length} saved · default is used for new orders`}
                action={<Link href={tabHref("addresses")} className={smallBtn}>Manage</Link>}
              >
                {c.addresses.length === 0 ? (
                  <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No saved addresses.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {addressViews.slice(0, 3).map((a) => (
                      <li key={a.id} className={cn("rounded-[var(--radius-2xl)] border p-3", a.is_default ? "border-[var(--color-brand-300)]" : "border-[var(--color-border-default)]")}>
                        <div className="flex items-center justify-between">
                          <span className="text-[length:var(--text-sm)] font-medium">{a.label}</span>
                          {a.is_default && <Badge tone="brand">Default</Badge>}
                        </div>
                        <p className="text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
                          {[a.address, a.area, a.district !== "Not set" ? a.district : null].filter(Boolean).join(", ")}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </SectionCard>

              <SectionCard title="Segment" subtitle="Recalculated from orders every time this page loads">
                <dl className="flex flex-col gap-2 text-[length:var(--text-sm)]">
                  <div className="flex justify-between"><dt className="text-[var(--color-text-secondary)]">Segment</dt><dd className="font-medium">{SEGMENT_LABEL[r.segment]}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-[var(--color-text-secondary)]">Why</dt><dd className="text-right font-medium">{r.segmentReason}</dd></div>
                </dl>
              </SectionCard>

              <SectionCard
                title="Pinned note"
                subtitle="Staff only"
                action={<Link href={tabHref("notes")} className={smallBtn}>All notes</Link>}
              >
                {pinned ? (
                  <div>
                    <p className="whitespace-pre-line text-[length:var(--text-sm)] text-[var(--color-text-primary)]">{pinned.body}</p>
                    <p className="mt-2 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{pinned.author} · {shortDate(pinned.created_at)}</p>
                  </div>
                ) : (
                  <p className="text-[length:var(--text-sm)] text-[var(--color-text-tertiary)]">No pinned note.</p>
                )}
              </SectionCard>
            </div>
          </div>
        </>
      )}

      {tab === "orders" && (
        <SectionCard title="Order history" subtitle="Net spent counts delivered orders only. Cancelled, returned and refunded orders are struck through.">
          {ordersTable(c.orders)}
        </SectionCard>
      )}

      {tab === "addresses" && (
        <SectionCard title="Delivery addresses" subtitle="The default is used for new orders. Past orders keep the address used at the time.">
          <AddressManager customerId={id} addresses={addressViews} />
        </SectionCard>
      )}

      {tab === "notes" && (
        <SectionCard title="Notes" subtitle="Visible to staff only">
          <NotesPanel customerId={id} notes={c.notes} />
        </SectionCard>
      )}

      {tab === "communication" && (
        <div className="flex flex-col gap-[var(--spacing-md)]">
          <SectionCard title="Logged contact" subtitle="Calls and messages recorded by staff" action={<LogContactButton customerId={id} />}>
            {timeline(contacts)}
          </SectionCard>
        </div>
      )}

      {tab === "edit" && r.status !== "merged" && (
        <CustomerForm
          mode="edit"
          customerId={id}
          inDrawer
          initial={{
            full_name: r.name,
            phone: r.phone ?? "",
            alt_phone: c.altPhone ?? "",
            email: r.email ?? "",
            source: r.source,
            social_handle: c.socialHandle ?? "",
          }}
        />
      )}

      {tab === "activity" && (
        <div className="grid grid-cols-1 gap-[var(--spacing-md)] @4xl:grid-cols-[1fr_360px]">
          <SectionCard title="All activity" subtitle="Everything logged on this customer">
            {timeline(c.activity)}
          </SectionCard>
          <SectionCard title="Manage record" subtitle="Archive hides the customer. Deleting personal data is permanent.">
            <CustomerDangerZone customerId={id} name={r.name} status={r.status} openOrders={r.openOrders} />
          </SectionCard>
        </div>
      )}
    </div>
  );
}

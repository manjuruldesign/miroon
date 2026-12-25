import Link from "next/link";
import { Calendar, Chart, Profile2User, Wallet } from "@/lib/iconsax";
import { ListBody, ListPagination, paginate } from "@/components/admin/list-frame";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { getCustomerDetail, loadCustomerBook, requestNow, type CustomerRow } from "@/lib/customers/queries";
import { cn } from "@/lib/cn";
import { RouteDrawer } from "@/components/admin/route-drawer";
import { CustomerDetail } from "@/components/admin/customers/customer-detail";
import { SEGMENT_LABEL, SOURCE_LABEL, phoneKey, type CustomerSource, type Segment } from "@/lib/customers/types";
import { LinkButton, buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/admin/empty-state";
import { CustomersHeader, Initials, SegmentBadge, StatCard, bdt, shortDate } from "@/components/admin/customers/ui";

export const metadata = { title: "Customers" };

const DAY = 86_400_000;

type Sort = "last_order" | "spent" | "orders" | "newest" | "name";
const SORTS: { value: Sort; label: string }[] = [
  { value: "last_order", label: "Last order" },
  { value: "spent", label: "Net spent" },
  { value: "orders", label: "Orders" },
  { value: "newest", label: "Newest customers" },
  { value: "name", label: "Name A–Z" },
];

function matches(r: CustomerRow, q: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return true;
  const key = phoneKey(needle);
  return (
    r.name.toLowerCase().includes(needle) ||
    (r.email ?? "").toLowerCase().includes(needle) ||
    r.code.toLowerCase().includes(needle) ||
    (key !== null && phoneKey(r.phone) === key) ||
    (needle.replace(/\D/g, "").length >= 4 && (r.phone ?? "").replace(/\D/g, "").includes(needle.replace(/\D/g, "")))
  );
}

function sortRows(rows: CustomerRow[], sort: Sort) {
  const by = {
    last_order: (a: CustomerRow, b: CustomerRow) => (b.lastOrderAt ?? "").localeCompare(a.lastOrderAt ?? ""),
    spent: (a: CustomerRow, b: CustomerRow) => b.netSpent - a.netSpent,
    orders: (a: CustomerRow, b: CustomerRow) => b.orderCount - a.orderCount,
    newest: (a: CustomerRow, b: CustomerRow) => b.createdAt.localeCompare(a.createdAt),
    name: (a: CustomerRow, b: CustomerRow) => a.name.localeCompare(b.name),
  }[sort];
  return [...rows].sort(by);
}

type Sp = { customer?: string; ctab?: string; notice?: string; q?: string; segment?: string; source?: string; sort?: string; from?: string; to?: string; page?: string };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Sp> }) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  const segment = (sp.segment && sp.segment in SEGMENT_LABEL ? sp.segment : "all") as Segment | "all";
  const source = (sp.source && sp.source in SOURCE_LABEL ? sp.source : "all") as CustomerSource | "all";
  const sort = (SORTS.some((s) => s.value === sp.sort) ? sp.sort : "last_order") as Sort;
  const from = sp.from ?? "";
  const to = sp.to ?? "";

  const [{ rows, duplicatePairs, error }, detail] = await Promise.all([
    loadCustomerBook(),
    sp.customer ? getCustomerDetail(sp.customer) : Promise.resolve(null),
  ]);
  const now = requestNow();
  const active = rows.filter((r) => r.status === "active");
  const counts = { customers: active.length, duplicates: duplicatePairs.length, archived: rows.filter((r) => r.status === "archived").length };

  // KPI figures
  const buyers = active.filter((r) => r.completedOrders > 0);
  const revenue = buyers.reduce((s, r) => s + r.netSpent, 0);
  const thisMonth = active.filter((r) => now - new Date(r.createdAt).getTime() <= 30 * DAY).length;
  const activeRecent = active.filter((r) => r.lastOrderAt && now - new Date(r.lastOrderAt).getTime() <= 120 * DAY).length;
  const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

  // List: search, channel and join dates narrow the set; the segment dropdown counts within it.
  const base = active.filter(
    (r) =>
      matches(r, q) &&
      (source === "all" || r.source === source) &&
      (!from || r.createdAt.slice(0, 10) >= from) &&
      (!to || r.createdAt.slice(0, 10) <= to)
  );
  const filtered = sortRows(segment === "all" ? base : base.filter((r) => r.segment === segment), sort);
  const { page, pages, rows: shown } = paginate(filtered, sp.page);
  const hasFilters = Boolean(q || from || to) || segment !== "all" || source !== "all";
  const params: Record<string, string> = { q, segment, source, sort, from, to };
  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, page: String(page), ...patch }))
      if (v && v !== "all" && !(k === "sort" && v === "last_order") && !(k === "page" && v === "1")) p.set(k, v);
    const s = p.toString();
    return `/admin/customers${s ? `?${s}` : ""}`;
  };
  const exportQuery = new URLSearchParams(Object.entries({ q, segment, source }).filter(([, v]) => v && v !== "all")).toString();

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <CustomersHeader
        title="Customers"
        subtitle={`${active.length} customer${active.length === 1 ? "" : "s"} · ${activeRecent} active in the last 120 days`}
        active="list"
        counts={counts}
        actions={
          <>
            <a href={`/admin/customers/export${exportQuery ? `?${exportQuery}` : ""}`} download className={buttonVariants({ variant: "secondary", size: "small" })}>
              Export CSV
            </a>
            <LinkButton href="/admin/customers/new" size="small">
              Add customer
            </LinkButton>
          </>
        }
      />

      {!error && active.length > 0 ? (
        <div className="grid grid-cols-2 gap-[var(--spacing-md)] lg:grid-cols-4">
          <StatCard icon={Profile2User} label="Total customers" value={active.length} caption={`+${thisMonth} this month`} />
          <StatCard icon={Calendar} label="Active · 120 days" value={activeRecent} caption={`${pct(activeRecent, active.length)}% of customers`} />
          <StatCard icon={Wallet} label="Customer revenue (net)" value={bdt(revenue)} caption="Delivered, after refunds" />
          <StatCard icon={Chart} label="Avg. lifetime value" value={bdt(buyers.length ? revenue / buyers.length : 0)} caption="Per customer who bought" />
        </div>
      ) : null}

      <section className="flex flex-col overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
        <ListToolbar
          key={JSON.stringify(params)}
          basePath="/admin/customers"
          params={params}
          searchPlaceholder="Name, phone (01…), email or CUS number"
          statusKey="segment"
          statusOptions={[
            { value: "all", label: `All segments (${base.length})` },
            ...(Object.keys(SEGMENT_LABEL) as Segment[]).map((s) => ({ value: s, label: `${SEGMENT_LABEL[s]} (${base.filter((r) => r.segment === s).length})` })),
          ]}
          filters={[
            { key: "from", label: "Joined from", type: "date" },
            { key: "to", label: "Joined to", type: "date" },
            { key: "source", label: "Channel", type: "select", defaultValue: "all", options: [{ value: "all", label: "All channels" }, ...(Object.keys(SOURCE_LABEL) as CustomerSource[]).map((s) => ({ value: s, label: SOURCE_LABEL[s] }))] },
            { key: "sort", label: "Sort by", type: "select", defaultValue: "last_order", options: SORTS.map((s) => ({ value: s.value, label: s.label })) },
          ]}
        />
        <ListBody empty={Boolean(error) || shown.length === 0}>
          {error ? (
            <EmptyState icon={Profile2User} title="Couldn't load customers" description={error} />
          ) : shown.length === 0 ? (
            <EmptyState
              icon={Profile2User}
              title={hasFilters ? "No customers match" : "No customers yet"}
              description={hasFilters ? "Try the full phone number, another spelling, segment or filter." : "Website customers appear after checkout. Add phone or social customers yourself."}
              actionLabel={hasFilters ? undefined : "Add customer"}
              actionHref={hasFilters ? undefined : "/admin/customers/new"}
            />
          ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left">
                  <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
                    <tr>
                      <th className="px-[var(--spacing-xl)] py-3 font-medium">Customer</th>
                      <th className="px-3 py-3 font-medium">Phone</th>
                      <th className="px-3 py-3 font-medium">Email</th>
                      <th className="px-3 py-3 text-right font-medium">Orders</th>
                      <th className="px-3 py-3 text-right font-medium">Net spent</th>
                      <th className="px-3 py-3 font-medium">Last order</th>
                      <th className="px-3 py-3 font-medium">Segment</th>
                      <th className="px-[var(--spacing-xl)] py-3 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody className="text-[length:var(--text-sm)] text-[var(--color-text-primary)]">
                    {shown.map((r) => (
                      <tr key={r.id} className={cn("relative border-t border-[var(--color-border-default)] hover:bg-[var(--color-bg-secondary)]", sp.customer === r.id && "bg-[var(--color-brand-50)]/60")}>
                        <td className="px-[var(--spacing-xl)] py-3">
                          <Link href={href({ customer: r.id })} scroll={false} className="flex items-center gap-3 after:absolute after:inset-0 after:content-['']">
                            <Initials name={r.name} />
                            <span className="font-medium hover:text-[var(--color-brand-text)]">{r.name}</span>
                          </Link>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-[var(--color-text-secondary)]">{r.phone ?? "—"}</td>
                        <td className="max-w-[220px] truncate px-3 py-3 text-[var(--color-text-secondary)]">{r.email ?? "—"}</td>
                        <td className="px-3 py-3 text-right">{r.orderCount}</td>
                        <td className="px-3 py-3 text-right font-medium">{bdt(r.netSpent)}</td>
                        <td className="px-3 py-3 text-[var(--color-text-secondary)]">{shortDate(r.lastOrderAt)}</td>
                        <td className="px-3 py-3">
                          <SegmentBadge segment={r.segment} />
                        </td>
                        <td className="px-[var(--spacing-xl)] py-3">
                          {r.possibleDuplicate ? (
                            <Link
                              href="/admin/customers/duplicates"
                              className="relative z-10 rounded-full bg-[var(--color-warning-100)] px-2 py-0.5 text-[length:var(--text-xs)] font-medium text-[var(--color-warning-800)]"
                            >
                              Duplicate?
                            </Link>
                          ) : (
                            <span className="rounded-full bg-[var(--color-success-100)] px-2 py-0.5 text-[length:var(--text-xs)] font-medium text-[var(--color-success-900)]">
                              Active
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
          )}
        </ListBody>
        <ListPagination
          page={page}
          pages={pages}
          total={filtered.length}
          noun="customer"
          hrefFor={(n) => href({ page: String(n) })}
          extra={filtered.length ? " · Net spent = delivered orders minus refunds." : null}
        />
      </section>

      {detail ? (
        <RouteDrawer
          title={detail.row.name}
          description={`${detail.row.code} · customer since ${shortDate(detail.row.createdAt)}`}
          closeHref={href({})}
        >
          <CustomerDetail
            key={`${detail.row.id}|${sp.ctab ?? ""}`}
            c={detail}
            tabParam={sp.ctab}
            notice={sp.notice === "created" || sp.notice === "saved" ? sp.notice : undefined}
            baseHref={href({ customer: detail.row.id })}
          />
        </RouteDrawer>
      ) : null}
    </div>
  );
}

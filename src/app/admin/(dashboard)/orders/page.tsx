import Link from "next/link";
import { Add, ReceiptText } from "@/lib/iconsax";
import { ListBody, ListPagination, paginate } from "@/components/admin/list-frame";
import { OrdersToolbar } from "@/components/admin/orders/orders-toolbar";
import { listOrders } from "@/lib/orders/queries";
import { CHANNEL_LABEL, ORDER_STATUS, PAYMENT_STATUS, type OrderChannel, type OrderStatus, type PaymentStatus } from "@/lib/orders/types";
import { buttonVariants } from "@/components/ui/button";
import { EmptyState } from "@/components/admin/empty-state";
import { OrdersTable } from "@/components/admin/orders/orders-table";

const TABS: (OrderStatus | "all")[] = ["all", "pending", "confirmed", "processing", "shipped", "delivered", "cancelled", "returned"];
type Sp = { tab?: string; q?: string; payment?: string; channel?: string; from?: string; to?: string; sort?: string; page?: string };

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<Sp> }) {
  const sp = await searchParams;
  const tab = (TABS.includes(sp.tab as OrderStatus) ? sp.tab : "all") as OrderStatus | "all";
  const payment = (sp.payment && sp.payment in PAYMENT_STATUS ? sp.payment : "all") as PaymentStatus | "all";
  const channel = (sp.channel && sp.channel in CHANNEL_LABEL ? sp.channel : "all") as OrderChannel | "all";
  const sort = (["newest", "oldest", "total_high", "total_low"].includes(sp.sort ?? "") ? sp.sort : "newest") as "newest";
  const from = sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from) ? sp.from : "";
  const to = sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to) ? sp.to : "";

  const { rows, counts, error } = await listOrders({
    tab,
    payment,
    channel,
    sort,
    search: sp.q,
    from: from ? `${from}T00:00:00+06:00` : undefined,
    to: to ? `${to}T23:59:59+06:00` : undefined,
  });
  const { page, pages, rows: shown } = paginate(rows, sp.page);
  const filtered = Boolean(sp.q || from || to || payment !== "all" || channel !== "all");

  const href = (patch: Partial<Sp>) => {
    const p = new URLSearchParams();
    const merged = { ...sp, ...patch } as Record<string, string | undefined>;
    for (const [k, v] of Object.entries(merged)) if (v && v !== "all" && !(k === "page" && v === "1") && !(k === "sort" && v === "newest")) p.set(k, v);
    const s = p.toString();
    return `/admin/orders${s ? `?${s}` : ""}`;
  };
  const exportHref = `/admin/orders/export?${new URLSearchParams(Object.entries({ tab, payment, channel, q: sp.q ?? "", from, to }).filter(([, v]) => v && v !== "all") as [string, string][])}`;

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)]">Orders</h1>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            {counts.all ?? 0} order{counts.all === 1 ? "" : "s"}{filtered ? " match" : ""} · {counts.pending ?? 0} waiting for confirmation
          </p>
        </div>
        <div className="flex gap-[var(--spacing-md)]">
          <a href={exportHref} download className={buttonVariants({ variant: "secondary" })}>Export</a>
          <Link href="/admin/orders/new" className={buttonVariants({})}>
            <Add size={18} color="currentColor" /> Create order
          </Link>
        </div>
      </div>

      <section className="flex flex-col rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
        <OrdersToolbar
          key={JSON.stringify(sp)}
          current={{ tab, q: sp.q ?? "", from, to, payment, channel, sort }}
          statusOptions={TABS.map((t) => ({
            value: t,
            label: `${t === "all" ? "All statuses" : ORDER_STATUS[t].label}${counts[t] ? ` (${counts[t]})` : ""}`,
          }))}
          paymentOptions={[{ value: "all", label: "All payments" }, ...(Object.keys(PAYMENT_STATUS) as PaymentStatus[]).map((p) => ({ value: p, label: PAYMENT_STATUS[p].label }))]}
          channelOptions={[{ value: "all", label: "All channels" }, ...(Object.keys(CHANNEL_LABEL) as OrderChannel[]).map((c) => ({ value: c, label: CHANNEL_LABEL[c] }))]}
          sortOptions={[
            { value: "newest", label: "Newest first" },
            { value: "oldest", label: "Oldest first" },
            { value: "total_high", label: "Total: high to low" },
            { value: "total_low", label: "Total: low to high" },
          ]}
        />
        {filtered && (
          <div className="-mt-[var(--spacing-md)] flex flex-wrap items-center gap-2 px-[var(--spacing-xl)] pb-[var(--spacing-lg)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
            {[
              sp.q && `“${sp.q}”`,
              from && `From ${from}`,
              to && `To ${to}`,
              payment !== "all" && PAYMENT_STATUS[payment].label,
              channel !== "all" && CHANNEL_LABEL[channel],
            ]
              .filter(Boolean)
              .map((t) => (
                <span key={String(t)} className="rounded-full bg-[var(--color-bg-tertiary)] px-2.5 py-1">{t}</span>
              ))}
            <Link href={tab === "all" ? "/admin/orders" : `/admin/orders?tab=${tab}`} className="font-medium text-[var(--color-brand-text)] hover:underline">Clear all</Link>
          </div>
        )}

        <ListBody empty={Boolean(error) || shown.length === 0}>
          {error ? (
            <EmptyState icon={ReceiptText} title="Couldn't load orders" description={error} />
          ) : shown.length === 0 ? (
            <EmptyState
              icon={ReceiptText}
              title={filtered || tab !== "all" ? "No orders match" : "No orders yet"}
              description={filtered || tab !== "all" ? "Try another search, status or filter." : "Website orders appear here. Take phone or social orders with Create order."}
              actionLabel={filtered || tab !== "all" ? undefined : "Create order"}
              actionHref={filtered || tab !== "all" ? undefined : "/admin/orders/new"}
            />
          ) : (
            <OrdersTable rows={shown} />
          )}
        </ListBody>
        <ListPagination page={page} pages={pages} total={rows.length} noun="order" hrefFor={(n) => href({ page: String(n) })} />
      </section>
    </div>
  );
}

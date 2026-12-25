import Link from "next/link";
import { Add, ReceiptText } from "@/lib/iconsax";
import { ListBody, ListPagination } from "@/components/admin/list-frame";
import { ListToolbar } from "@/components/admin/list-toolbar";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/admin/empty-state";
import { TD, TH, TR } from "@/components/admin/finance/ui";
import { ENTRY_PAGE_SIZE, getAccounts, listEntries, type EntryListFilters } from "@/lib/finance/queries";
import { KIND_LABEL, formatTaka, type EntryKind } from "@/lib/finance/types";
import { fmtDate } from "@/lib/finance/period";

type SP = { q?: string; kind?: string; account?: string; status?: string; from?: string; to?: string; sort?: string; page?: string };

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const p = await searchParams;
  const date = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined);
  const filters: EntryListFilters = {
    q: p.q,
    kind: p.kind ?? "all",
    accountId: p.account ?? "all",
    status: (["draft", "posted", "reversed"].includes(p.status ?? "") ? p.status : "all") as EntryListFilters["status"],
    from: date(p.from),
    to: date(p.to),
    sort: (["date_desc", "date_asc", "amount_desc", "amount_asc"].includes(p.sort ?? "") ? p.sort : "date_desc") as EntryListFilters["sort"],
    page: Math.max(1, Number(p.page) || 1),
  };
  const [{ rows, total, error }, accounts] = await Promise.all([listEntries(filters), getAccounts()]);
  const hasFilters = Boolean(p.q || (p.kind && p.kind !== "all") || (p.account && p.account !== "all") || (p.status && p.status !== "all") || p.from || p.to);
  const pages = Math.max(1, Math.ceil(total / ENTRY_PAGE_SIZE));
  const pageHref = (n: number) => {
    const q = new URLSearchParams(Object.entries(p).filter(([, v]) => v) as [string, string][]);
    q.set("page", String(n));
    return `/admin/finance/transactions?${q.toString()}`;
  };

  const params: Record<string, string> = {
    q: p.q ?? "",
    status: filters.status ?? "all",
    kind: filters.kind ?? "all",
    account: filters.accountId ?? "all",
    from: filters.from ?? "",
    to: filters.to ?? "",
    sort: filters.sort ?? "date_desc",
  };
  const chips = [
    p.q && `“${p.q}”`,
    filters.kind !== "all" && KIND_LABEL[filters.kind as EntryKind],
    filters.accountId !== "all" && accounts.find((a) => a.id === filters.accountId)?.name,
    filters.from && `From ${filters.from}`,
    filters.to && `To ${filters.to}`,
  ].filter(Boolean) as string[];

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <div className="flex flex-wrap items-start justify-between gap-[var(--spacing-lg)]">
        <div>
          <h1 className="text-[length:var(--text-display-xs)] font-medium leading-[var(--leading-display-xs)] text-[var(--color-text-primary)]">Transactions</h1>
          <p className="mt-1 text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
            {total} transaction{total === 1 ? "" : "s"}
            {hasFilters ? " match" : ""} · every money movement
          </p>
        </div>
        <LinkButton href="/admin/finance/transactions/new" size="small">
          <Add size={18} color="currentColor" />
          Record transaction
        </LinkButton>
      </div>

      <section className="flex flex-col overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
        <ListToolbar
          key={JSON.stringify(params)}
          basePath="/admin/finance/transactions"
          params={params}
          searchPlaceholder="Title, reference or TXN number"
          statusKey="status"
          statusOptions={[
            { value: "all", label: "All statuses" },
            { value: "posted", label: "Posted" },
            { value: "draft", label: "Draft" },
            { value: "reversed", label: "Reversed" },
          ]}
          filters={[
            { key: "from", label: "From", type: "date" },
            { key: "to", label: "To", type: "date" },
            { key: "kind", label: "Type", type: "select", defaultValue: "all", options: [{ value: "all", label: "All types" }, ...Object.entries(KIND_LABEL).map(([value, label]) => ({ value, label }))] },
            { key: "account", label: "Account", type: "select", defaultValue: "all", options: [{ value: "all", label: "All accounts" }, ...accounts.map((a) => ({ value: a.id, label: a.name }))] },
            {
              key: "sort",
              label: "Sort by",
              type: "select",
              defaultValue: "date_desc",
              options: [
                { value: "date_desc", label: "Newest first" },
                { value: "date_asc", label: "Oldest first" },
                { value: "amount_desc", label: "Largest amount" },
                { value: "amount_asc", label: "Smallest amount" },
              ],
            },
          ]}
        />
        {chips.length ? (
          <div className="-mt-[var(--spacing-md)] flex flex-wrap items-center gap-2 px-[var(--spacing-xl)] pb-[var(--spacing-lg)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
            {chips.map((t) => (
              <span key={t} className="rounded-full bg-[var(--color-bg-tertiary)] px-2.5 py-1">
                {t}
              </span>
            ))}
            <Link href={filters.status === "all" ? "/admin/finance/transactions" : `/admin/finance/transactions?status=${filters.status}`} className="font-medium text-[var(--color-brand-text)] hover:underline">
              Clear all
            </Link>
          </div>
        ) : null}
        <ListBody empty={Boolean(error) || rows.length === 0}>
        {error ? (
          <EmptyState icon={ReceiptText} title="Couldn't load transactions" description={error} />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={ReceiptText}
            title={hasFilters ? "No transactions match these filters" : "No transactions yet"}
            description={hasFilters ? "Try a different search or clear the filters." : "Orders and stock post here automatically."}
            actionLabel={hasFilters ? undefined : "Record transaction"}
            actionHref={hasFilters ? undefined : "/admin/finance/transactions/new"}
          />
        ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-[var(--color-border-default)]">
                  <th className={TH}>Transaction</th>
                  <th className={TH}>Date</th>
                  <th className={TH}>Type</th>
                  <th className={TH}>Accounts</th>
                  <th className={`${TH} text-right`}>Amount</th>
                  <th className={TH}>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className={TR}>
                    <td className={TD}>
                      <Link href={`/admin/finance/transactions/${r.id}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                        {r.title}
                      </Link>
                    </td>
                    <td className={`${TD} whitespace-nowrap`}>{fmtDate(r.date)}</td>
                    <td className={TD}>
                      {r.source ? (
                        <Link href={r.source.href} className="hover:text-[var(--color-brand-text)]">
                          {KIND_LABEL[r.kind as EntryKind]}
                        </Link>
                      ) : (
                        KIND_LABEL[r.kind as EntryKind]
                      )}
                    </td>
                    <td className={`${TD} max-w-[240px] truncate`} title={r.accounts.join(", ")}>
                      {r.accounts.join(", ")}
                    </td>
                    <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(r.amount)}</td>
                    <td className={TD}>
                      {r.status === "draft" ? (
                        <Badge tone="neutral">Draft</Badge>
                      ) : r.reversed ? (
                        <Badge tone="warning">Reversed</Badge>
                      ) : r.isReversal ? (
                        <Badge tone="neutral">Reversal</Badge>
                      ) : (
                        <Badge tone="success">Posted</Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          )}
        </ListBody>
        <ListPagination page={filters.page!} pages={pages} total={total} size={ENTRY_PAGE_SIZE} noun="transaction" hrefFor={pageHref} />
      </section>
    </div>
  );
}

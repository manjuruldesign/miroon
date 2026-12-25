import Link from "next/link";
import { Add, MoneySend } from "@/lib/iconsax";
import { ListBody, ListPagination } from "@/components/admin/list-frame";
import { LinkButton } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/admin/empty-state";
import { PeriodFilter } from "@/components/admin/finance/period-filter";
import { ShareBars } from "@/components/admin/finance/charts";
import { CardTitle, FCARD, MetricTile, PageHeader, TD, TH, TR } from "@/components/admin/finance/ui";
import { ENTRY_PAGE_SIZE, getAccounts, getExpenseBreakdown, getFinanceSettings, listEntries } from "@/lib/finance/queries";
import { EXPENSE_CATEGORIES, categoryOf, codesFor } from "@/lib/finance/expense-categories";
import { EXPENSE_GROUP_LABEL, formatTaka, type FinGroup } from "@/lib/finance/types";
import { fmtDate, resolvePeriod } from "@/lib/finance/period";

const GROUP_OPTIONS = [
  { value: "all", label: "All categories" },
  { value: "operating", label: EXPENSE_GROUP_LABEL.operating },
  { value: "financial", label: EXPENSE_GROUP_LABEL.financial },
  { value: "government", label: EXPENSE_GROUP_LABEL.government },
  { value: "cogs", label: EXPENSE_GROUP_LABEL.cogs },
  { value: "other", label: EXPENSE_GROUP_LABEL.other },
  { value: "tax", label: EXPENSE_GROUP_LABEL.tax },
];

export default async function ExpensesPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string; from?: string; to?: string; group?: string; category?: string; page?: string }>;
}) {
  const params = await searchParams;
  const settings = await getFinanceSettings();
  const period = resolvePeriod(params, settings.fiscalYearStartMonth);
  const group = GROUP_OPTIONS.some((g) => g.value === params.group) ? params.group! : "all";
  const category = EXPENSE_CATEGORIES.find((c) => c.key === params.category) ?? null;
  const accounts = category ? await getAccounts() : [];
  const codes = category ? codesFor(category.key, accounts) : [];
  const [breakdown, list] = await Promise.all([
    getExpenseBreakdown(period.from, period.to),
    category
      ? listEntries({ accountCodes: codes, from: period.from, to: period.to, page: Math.max(1, Number(params.page) || 1) })
      : listEntries({ expensesOnly: true, group: group === "all" ? undefined : group, from: period.from, to: period.to, page: Math.max(1, Number(params.page) || 1) }),
  ]);
  const page = Math.max(1, Number(params.page) || 1);
  const pages = Math.max(1, Math.ceil(list.total / ENTRY_PAGE_SIZE));
  const pageHref = (n: number) => {
    const q = new URLSearchParams(Object.entries(params).filter(([k, v]) => v && k !== "page") as [string, string][]);
    if (n > 1) q.set("page", String(n));
    const str = q.toString();
    return `/admin/finance/expenses${str ? `?${str}` : ""}`;
  };
  const shown = category
    ? breakdown.filter((b) => categoryOf(b.code, b.group) === category.key)
    : group === "all"
      ? breakdown
      : breakdown.filter((b) => b.group === group);
  const clearCategory = `/admin/finance/expenses?${new URLSearchParams({ period: period.key, from: period.from, to: period.to })}`;
  const byGroup = (["cogs", "operating", "financial", "government", "other", "tax"] as Exclude<FinGroup, "sales">[]).map((g) => ({
    g,
    total: breakdown.filter((b) => b.group === g).reduce((s, b) => s + b.amount, 0),
  }));

  return (
    <div className="flex flex-col gap-[var(--spacing-2xl)]">
      <PageHeader
        title="Expenses"
        description={period.label}
        actions={
          <LinkButton href="/admin/finance/transactions/new?kind=expense&back=/admin/finance/expenses" size="small">
            <Add size={18} color="currentColor" />
            Add expense
          </LinkButton>
        }
      />
      <PeriodFilter period={period.key} from={period.from} to={period.to} extra={{ name: "group", value: group, label: "Category", options: GROUP_OPTIONS }} />

      <div className="grid grid-cols-2 gap-[var(--spacing-md)] md:grid-cols-3 xl:grid-cols-6">
        {byGroup.map(({ g, total }) => (
          <Link key={g} href={`/admin/finance/expenses?${new URLSearchParams({ period: period.key, from: period.from, to: period.to, group: g })}`} className="rounded-[var(--radius-2xl)] bg-[var(--color-bg-primary)] hover:shadow-[var(--shadow-sm)]">
            <MetricTile label={EXPENSE_GROUP_LABEL[g]} value={formatTaka(total)} />
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-[var(--spacing-lg)] xl:grid-cols-3">
        <section className={FCARD}>
          <CardTitle>By category</CardTitle>
          <ShareBars emptyText="No expenses in this period." rows={shown.map((b) => ({ label: b.name, amount: b.amount }))} />
        </section>

        <section className="flex flex-col gap-[var(--spacing-md)] xl:col-span-2">
          <CardTitle action={category ? <Link href={clearCategory} className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline">Show all expenses</Link> : undefined}>
            {category ? category.label : "Recorded expenses"}
          </CardTitle>
          <div className="overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
            <ListBody empty={list.rows.length === 0}>
              {list.rows.length === 0 ? (
                <EmptyState
                  icon={MoneySend}
                  title="No expenses recorded in this period"
                  description="Record running costs to keep profit accurate."
                  actionLabel="Add expense"
                  actionHref="/admin/finance/transactions/new?kind=expense&back=/admin/finance/expenses"
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left">
                  <thead>
                    <tr className="border-b border-[var(--color-border-default)]">
                      <th className={TH}>Expense</th>
                      <th className={TH}>Date</th>
                      <th className={TH}>Category</th>
                      <th className={`${TH} text-right`}>Amount</th>
                      <th className={TH}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.rows.map((r) => (
                      <tr key={r.id} className={TR}>
                        <td className={TD}>
                          <Link href={`/admin/finance/transactions/${r.id}`} className="font-medium text-[var(--color-text-primary)] hover:text-[var(--color-brand-text)]">
                            {r.title}
                          </Link>
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>{fmtDate(r.date)}</td>
                        <td className={`${TD} max-w-[220px] truncate`}>{r.accounts.join(", ")}</td>
                        <td className={`${TD} text-right tabular-nums text-[var(--color-text-primary)]`}>{formatTaka(r.amount)}</td>
                        <td className={TD}>
                          {r.status === "draft" ? <Badge tone="neutral">Draft</Badge> : r.reversed ? <Badge tone="warning">Reversed</Badge> : <Badge tone="success">Posted</Badge>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  </table>
                </div>
              )}
            </ListBody>
            <ListPagination page={page} pages={pages} total={list.total} size={ENTRY_PAGE_SIZE} noun="expense" hrefFor={pageHref} />
          </div>
        </section>
      </div>
    </div>
  );
}

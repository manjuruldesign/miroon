import Link from "next/link";
import { Archive } from "@/lib/iconsax";
import { loadCustomerBook } from "@/lib/customers/queries";
import { EmptyState } from "@/components/admin/empty-state";
import { CustomersHeader, Initials, bdt, shortDate } from "@/components/admin/customers/ui";
import { ListBody, ListPagination, paginate } from "@/components/admin/list-frame";

export default async function ArchivedCustomersPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const sp = await searchParams;
  const { rows, duplicatePairs } = await loadCustomerBook();
  const archived = rows.filter((r) => r.status === "archived").sort((a, b) => (b.archivedAt ?? "").localeCompare(a.archivedAt ?? ""));
  const list = paginate(archived, sp.page);
  const counts = { customers: rows.filter((r) => r.status === "active").length, duplicates: duplicatePairs.length, archived: archived.length };

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <CustomersHeader
        title="Archived customers"
        subtitle="Hidden from lists and reports. Orders are kept. Open a customer to restore them."
        active="archived"
        counts={counts}
      />
      <section className="overflow-hidden rounded-[var(--radius-3xl)] bg-[var(--color-bg-primary)]">
        <ListBody empty={archived.length === 0}>
          {archived.length === 0 ? (
            <EmptyState icon={Archive} title="No archived customers" description="Customers you archive from their profile's Activity tab appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left">
                <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-[var(--spacing-xl)] py-3 font-medium">Customer</th>
                    <th className="px-3 py-3 text-right font-medium">Orders</th>
                    <th className="px-3 py-3 text-right font-medium">Net spent</th>
                    <th className="px-[var(--spacing-xl)] py-3 font-medium">Archived</th>
                  </tr>
                </thead>
                <tbody className="text-[length:var(--text-sm)]">
                  {list.rows.map((r) => (
                    <tr key={r.id} className="border-t border-[var(--color-border-default)] hover:bg-[var(--color-bg-secondary)]">
                      <td className="px-[var(--spacing-xl)] py-3">
                        <Link href={`/admin/customers/${r.id}?tab=activity`} className="flex items-center gap-3">
                          <Initials name={r.name} />
                          <span className="font-medium hover:text-[var(--color-brand-text)]">{r.name}</span>
                        </Link>
                      </td>
                      <td className="px-3 py-3 text-right">{r.orderCount}</td>
                      <td className="px-3 py-3 text-right">{bdt(r.netSpent)}</td>
                      <td className="px-[var(--spacing-xl)] py-3 text-[var(--color-text-secondary)]">{shortDate(r.archivedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </ListBody>
        <ListPagination
          page={list.page}
          pages={list.pages}
          total={list.total}
          noun="archived customer"
          hrefFor={(n) => (n > 1 ? `/admin/customers/archived?page=${n}` : "/admin/customers/archived")}
        />
      </section>
    </div>
  );
}

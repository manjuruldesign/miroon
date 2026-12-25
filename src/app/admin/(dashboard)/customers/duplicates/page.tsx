import Link from "next/link";
import { Profile2User } from "@/lib/iconsax";
import { loadCustomerBook } from "@/lib/customers/queries";
import { SOURCE_LABEL } from "@/lib/customers/types";
import { EmptyState } from "@/components/admin/empty-state";
import { CARD, CustomersHeader, bdt, shortDate } from "@/components/admin/customers/ui";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";

export default async function DuplicatesPage() {
  const { rows, duplicatePairs } = await loadCustomerBook();
  const active = rows.filter((r) => r.status === "active");
  const byId = new Map(rows.map((r) => [r.id, r]));
  const counts = { customers: active.length, duplicates: duplicatePairs.length, archived: rows.filter((r) => r.status === "archived").length };

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <CustomersHeader
        title="Possible duplicates"
        subtitle="Customers sharing a phone number or email. Nothing is merged unless you choose to."
        active="duplicates"
        counts={counts}
      />
      {duplicatePairs.length === 0 ? (
        <EmptyState icon={Profile2User} title="No possible duplicates" description="When two customers share a phone number or email, they'll show up here for review." />
      ) : (
        <ul className="flex flex-col gap-[var(--spacing-md)]">
          {duplicatePairs.map((p) => {
            const a = byId.get(p.a)!;
            const b = byId.get(p.b)!;
            return (
              <li key={`${p.a}-${p.b}`} className={cn(CARD, "flex flex-col gap-[var(--spacing-lg)] p-[var(--spacing-xl)] md:flex-row md:items-center")}>
                <span className="w-fit rounded-full bg-[var(--color-warning-100)] px-2 py-0.5 text-[length:var(--text-xs)] font-medium text-[var(--color-warning-800)]">
                  {p.reason}
                </span>
                <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2">
                  {[a, b].map((c) => (
                    <Link key={c.id} href={`/admin/customers/${c.id}`} className="flex flex-col rounded-[var(--radius-2xl)] border border-[var(--color-border-default)] p-3 hover:bg-[var(--color-bg-secondary)]">
                      <span className="text-[length:var(--text-sm)] font-medium">{c.code} · {c.name}</span>
                      <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                        {[c.phone, c.email].filter(Boolean).join(" · ") || "No contact details"}
                      </span>
                      <span className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">
                        {SOURCE_LABEL[c.source]} · since {shortDate(c.createdAt)} · {c.orderCount} order{c.orderCount === 1 ? "" : "s"} · {bdt(c.netSpent)}
                      </span>
                    </Link>
                  ))}
                </div>
                <Link href={`/admin/customers/duplicates/${p.a}/${p.b}`} className={buttonVariants({ variant: "secondary", size: "small" })}>
                  Compare
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

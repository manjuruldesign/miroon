import Link from "next/link";
import { CardHeading, PageTitle } from "@/components/admin/settings/settings-form";
import { SCARD } from "@/components/admin/settings/settings-styles";

const ROWS: { area: string; admin: string; staff: string }[] = [
  { area: "Overview dashboard", admin: "Full", staff: "Full" },
  { area: "Orders · view, confirm, ship, cancel", admin: "Full", staff: "Full" },
  { area: "Products, photos, SEO and reviews", admin: "Full", staff: "Full" },
  { area: "Inventory · receive and adjust stock", admin: "Full", staff: "Full" },
  { area: "Customers · notes, addresses, merge", admin: "Full", staff: "Full" },
  { area: "Content · homepage and pages", admin: "Full", staff: "Full" },
  { area: "Settings · business, delivery, payments", admin: "Full", staff: "View only" },
  { area: "Staff · add, change role, remove", admin: "Full", staff: "View only" },
];

export default function RolesPage() {
  return (
    <>
      <PageTitle title="Roles & permissions" subtitle="What each role can see and do. Enforced by the database, not just hidden in the interface." />
      <section className={SCARD}>
        <CardHeading title="Roles" hint="Assign roles from Staff." action={<Link href="/admin/settings/staff" className="text-[length:var(--text-sm)] font-medium text-[var(--color-brand-text)] hover:underline">Staff</Link>} />
        <div className="-mx-[var(--spacing-xl)] overflow-x-auto">
          <table className="w-full min-w-[560px] text-left">
            <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="px-[var(--spacing-xl)] py-2.5 font-medium">Area</th>
                <th className="px-3 py-2.5 font-medium">Admin</th>
                <th className="px-[var(--spacing-xl)] py-2.5 font-medium">Staff</th>
              </tr>
            </thead>
            <tbody className="text-[length:var(--text-sm)]">
              {ROWS.map((r) => (
                <tr key={r.area} className="border-t border-[var(--color-border-default)]">
                  <td className="px-[var(--spacing-xl)] py-3">{r.area}</td>
                  <td className="px-3 py-3 text-[var(--color-success-800)]">{r.admin}</td>
                  <td className={`px-[var(--spacing-xl)] py-3 ${r.staff === "Full" ? "text-[var(--color-success-800)]" : "text-[var(--color-text-secondary)]"}`}>{r.staff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className={SCARD}>
        <CardHeading
          title="More roles"
          hint="The Figma design includes Order manager, Packing and Ops roles with narrower access. They're worth adding once you have more than a couple of people in the admin — each needs its own database rules, so they're not switched on yet."
        />
      </section>
    </>
  );
}

import Link from "next/link";
import { Crown1, InfoCircle, Refresh2, User } from "@/lib/iconsax";
import { loadCustomerBook } from "@/lib/customers/queries";
import { type Segment } from "@/lib/customers/types";
import { CARD, CustomersHeader, SectionCard, SegmentBadge, StatCard, bdt } from "@/components/admin/customers/ui";
import { SegmentRulesEditor } from "@/components/admin/customers/segment-rules-editor";
import { cn } from "@/lib/cn";

export default async function SegmentsPage() {
  const { rows, rules, duplicatePairs } = await loadCustomerBook();
  const active = rows.filter((r) => r.status === "active");
  const counts = { customers: active.length, duplicates: duplicatePairs.length, archived: rows.filter((r) => r.status === "archived").length };
  const revenue = active.reduce((s, r) => s + r.netSpent, 0);
  const seg = (s: Segment) => active.filter((r) => r.segment === s);
  const sum = (s: Segment) => seg(s).reduce((t, r) => t + r.netSpent, 0);
  const share = (s: Segment) => (revenue ? `${Math.round((sum(s) / revenue) * 100)}%` : "—");

  const ruleRows: { s: Segment; rule: string; note: string }[] = [
    {
      s: "vip",
      rule: `Net spent ≥ ${bdt(rules.vip_min_spent)} or ${rules.vip_min_orders}+ completed orders in the last ${rules.vip_window_months} months`,
      note: "Priority 1",
    },
    { s: "inactive", rule: `Has completed orders, but none in the last ${rules.inactive_days} days`, note: "Priority 2 · wins over Returning and New" },
    { s: "returning", rule: `${rules.returning_min_orders} or more completed orders`, note: "Priority 3" },
    { s: "new", rule: `1 completed order, placed in the last ${rules.new_days} days`, note: `Priority 4 · moves on after ${rules.new_days} days or a 2nd order` },
    { s: "one_order", rule: `1 completed order, older than ${rules.new_days} days`, note: "Priority 5" },
    { s: "no_orders", rule: "Profile without a completed order (not a segment)", note: "Shown for completeness" },
  ];

  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <CustomersHeader
        title="Segments"
        subtitle="Rules assign one segment per customer, recalculated from live orders whenever a page loads"
        active="segments"
        counts={counts}
        actions={<SegmentRulesEditor rules={rules} />}
      />

      <div className="grid grid-cols-2 gap-[var(--spacing-md)] lg:grid-cols-4">
        <StatCard icon={Crown1} label="VIP" value={seg("vip").length} caption={`${share("vip")} of revenue`} />
        <StatCard icon={Refresh2} label="Returning" value={seg("returning").length} caption={`${share("returning")} of revenue`} />
        <StatCard icon={User} label="New" value={seg("new").length} caption={`Last ${rules.new_days} days`} />
        <StatCard label="Inactive" value={seg("inactive").length} dot={seg("inactive").length > 0} />
      </div>

      <section className={cn(CARD, "flex flex-col")}>
        <div className="p-[var(--spacing-xl)]">
          <h2 className="text-[length:var(--text-md)] font-medium">Segment rules</h2>
          <p className="mt-0.5 text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">Checked in priority order. A customer gets the first segment they match.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-[var(--color-bg-secondary)] text-[length:var(--text-xs)] text-[var(--color-text-secondary)]">
              <tr>
                <th className="px-[var(--spacing-xl)] py-2.5 font-medium">Segment</th>
                <th className="px-3 py-2.5 font-medium">Rule</th>
                <th className="px-3 py-2.5 text-right font-medium">Customers</th>
                <th className="px-3 py-2.5 text-right font-medium">Net revenue</th>
                <th className="px-[var(--spacing-xl)] py-2.5 text-right font-medium">Share</th>
              </tr>
            </thead>
            <tbody className="text-[length:var(--text-sm)]">
              {ruleRows.map(({ s, rule, note }) => (
                <tr key={s} className="border-t border-[var(--color-border-default)]">
                  <td className="px-[var(--spacing-xl)] py-3"><SegmentBadge segment={s} /></td>
                  <td className="px-3 py-3">
                    <p className="font-medium text-[var(--color-text-primary)]">{rule}</p>
                    <p className="text-[length:var(--text-xs)] text-[var(--color-text-tertiary)]">{note}</p>
                  </td>
                  <td className="px-3 py-3 text-right">
                    <Link href={`/admin/customers?segment=${s}`} className="hover:text-[var(--color-brand-text)]">{seg(s).length}</Link>
                  </td>
                  <td className="px-3 py-3 text-right font-medium">{bdt(sum(s))}</td>
                  <td className="px-[var(--spacing-xl)] py-3 text-right text-[var(--color-text-secondary)]">{s === "no_orders" ? "—" : share(s)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <SectionCard title="How values are counted">
        <ul className="flex flex-col gap-2 rounded-[var(--radius-2xl)] bg-[var(--color-bg-secondary)] p-[var(--spacing-lg)] text-[length:var(--text-sm)] text-[var(--color-text-secondary)]">
          <li className="flex gap-2"><InfoCircle size={16} color="currentColor" className="mt-0.5 shrink-0" />Completed order = delivered and not refunded.</li>
          <li className="flex gap-2"><InfoCircle size={16} color="currentColor" className="mt-0.5 shrink-0" />Cancelled, returned and refunded orders never count toward spending or order counts.</li>
          <li className="flex gap-2"><InfoCircle size={16} color="currentColor" className="mt-0.5 shrink-0" />Segments are worked out from live orders, so they&apos;re always current — there&apos;s no nightly job to wait for.</li>
        </ul>
      </SectionCard>
    </div>
  );
}

import { SectionHeader, type SectionPage } from "@/components/admin/finance/section-header";

const ROOT: SectionPage = { href: "/admin/finance", title: "Overview", subtitle: "" };
const PAGES: SectionPage[] = [
  { href: "/admin/finance/profit-loss", title: "Profit & loss", subtitle: "" },
  { href: "/admin/finance/cash-flow", title: "Cash flow", subtitle: "" },
  { href: "/admin/finance/intelligence", title: "Business intelligence", subtitle: "" },
  { href: "/admin/finance/reports", title: "Reports & statements", subtitle: "" },
  { href: "/admin/finance/accounts", title: "Accounts", subtitle: "" },
  { href: "/admin/finance/inventory", title: "Inventory value", subtitle: "" },
  { href: "/admin/finance/settings", title: "Finance settings", subtitle: "" },
];

/** Finance overview: a card landing page; pages inside it show a link back. */
export default function FinanceOverviewSection({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <SectionHeader root={ROOT} pages={PAGES} backOnly />
      {children}
    </div>
  );
}

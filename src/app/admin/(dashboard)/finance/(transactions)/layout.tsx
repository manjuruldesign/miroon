import { SectionTabs } from "@/components/admin/finance/section-tabs";

/** Transactions section: every ledger entry, the expense view of it, and courier COD settlement. */
const TABS = [
  { href: "/admin/finance/transactions", label: "All transactions", exact: false },
  { href: "/admin/finance/expenses", label: "Expenses" },
  { href: "/admin/finance/cod", label: "COD reconciliation" },
  { href: "/admin/finance/online-payments", label: "Online payments" },
  { href: "/admin/finance/suppliers", label: "Suppliers" },
];

export default function FinanceTransactionsSection({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-[var(--spacing-xl)]">
      <SectionTabs label="Transactions" tabs={TABS} />
      {children}
    </div>
  );
}
